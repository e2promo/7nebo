import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSeed } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Каталог данных можно вынести на постоянный диск хостинга через DATA_DIR.
// По умолчанию — server/data рядом с сервером: db.json + uploads/.
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
// На Vercel/serverless файловая система доступна только для чтения,
// поэтому данные живут в памяти процесса (для постоянства нужен внешний DB).
const SERVERLESS = Boolean(process.env.VERCEL || process.env.SERVERLESS);

// Supabase: тот же ключ используется и для таблицы CMS, и для Storage.
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const SUPABASE_TABLE = process.env.SUPABASE_CMS_TABLE || 'cms_state';
const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || 'club-media';
const REMOTE_DB = Boolean(SUPABASE_URL && SUPABASE_KEY);
// Загрузка доступна на постоянном диске либо через Supabase Storage.
const UPLOADS_ENABLED = !SERVERLESS || REMOTE_DB;

let cache = null;
let remoteReady = false;
let lastRemoteError = null;

function ensureUploadsDir() {
  if (SERVERLESS) return false;
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  return true;
}

function ensureDir() {
  if (SERVERLESS || fs.existsSync(DATA_DIR)) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function mergeWithSeed(data) {
  const seed = createSeed();
  const storedMeta = data.meta || {};
  const currentMenu = Array.isArray(data.menu) ? data.menu : [];
  const menuById = new Map(currentMenu.map((item) => [item.id, item]));
  const shouldSeedMenu = storedMeta.menuSeedVersion !== seed.meta.menuSeedVersion;
  if (shouldSeedMenu) {
    for (const item of seed.menu) if (!menuById.has(item.id)) menuById.set(item.id, item);
  }
  return {
    ...seed,
    ...data,
    ...(shouldSeedMenu ? { menu: [...menuById.values()] } : {}),
    meta: { ...seed.meta, ...storedMeta, menuSeedVersion: seed.meta.menuSeedVersion },
    settings: {
      telegram: { ...seed.settings.telegram, ...(data.settings?.telegram || {}) },
      analytics: { ...seed.settings.analytics, ...(data.settings?.analytics || {}) },
    },
  };
}

function remoteHeaders(extra = {}) {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

async function remoteFetch(pathname, options = {}) {
  const url = `${SUPABASE_URL}${pathname}`;
  let res;
  try {
    res = await fetch(url, options);
  } catch (err) {
    lastRemoteError = `network: ${err.message}`;
    throw new Error(`Не удалось обратиться к Supabase: ${err.message}`);
  }
  if (!res.ok) {
    const body = (await res.text()).slice(0, 300);
    lastRemoteError = `HTTP ${res.status}: ${body}`;
    throw new Error(`Supabase вернул ${res.status}: ${body}`);
  }
  lastRemoteError = null;
  return res;
}

/** Читает актуальное состояние CMS из Supabase. */
async function readRemote() {
  const res = await remoteFetch(`/rest/v1/${SUPABASE_TABLE}?id=eq.main&select=data`, { headers: remoteHeaders() });
  let rows;
  try {
    rows = await res.json();
  } catch (err) {
    lastRemoteError = `invalid JSON: ${err.message}`;
    throw new Error(`Supabase вернул некорректный JSON: ${err.message}`);
  }
  if (!Array.isArray(rows)) {
    lastRemoteError = `unexpected response: ${JSON.stringify(rows).slice(0, 300)}`;
    throw new Error('Supabase вернул неожиданный формат ответа');
  }
  const stored = rows[0]?.data;
  const previousMenuSeedVersion = stored?.meta?.menuSeedVersion;
  cache = stored ? mergeWithSeed(stored) : createSeed();
  remoteReady = true;
  if (stored && previousMenuSeedVersion !== cache.meta.menuSeedVersion) await pushRemote();
  return { cache, exists: rows.length > 0 };
}

/** Вызывается один раз при старте: загружает CMS и создаёт строку, если её ещё нет. */
export async function initRemoteDb() {
  if (!REMOTE_DB || cache) return;
  try {
    const { exists } = await readRemote();
    if (!exists) await pushRemote();
  } catch (err) {
    if (!lastRemoteError) lastRemoteError = err.message;
    throw err;
  }
}

async function pushRemote() {
  if (!REMOTE_DB || !cache || !remoteReady) return;
  await remoteFetch(`/rest/v1/${SUPABASE_TABLE}?on_conflict=id`, {
    method: 'POST',
    headers: remoteHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify({ id: 'main', data: cache, updated_at: new Date().toISOString() }),
  });
}

export function loadDb() {
  if (cache) return cache;
  if (SERVERLESS || REMOTE_DB) {
    cache = createSeed();
    return cache;
  }
  ensureDir();
  if (!fs.existsSync(DB_FILE)) {
    cache = createSeed();
    persist();
    return cache;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    cache = mergeWithSeed(parsed);
    if (parsed.meta?.menuSeedVersion !== cache.meta.menuSeedVersion) persist();
  } catch (err) {
    console.error('[db] Не удалось прочитать db.json, создаю резервную копию и новый файл:', err.message);
    try {
      fs.copyFileSync(DB_FILE, `${DB_FILE}.corrupt-${Date.now()}`);
    } catch {
      /* ignore */
    }
    cache = createSeed();
    persist();
  }
  return cache;
}

export function persist() {
  if (!cache || SERVERLESS || REMOTE_DB) return;
  ensureDir();
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(cache, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

export async function mutate(fn) {
  // В serverless несколько инстансов могут работать одновременно:
  // перед записью берём свежее состояние, чтобы не перезаписать чужие изменения.
  const db = REMOTE_DB ? (await readRemote()).cache : loadDb();
  const result = fn(db);
  if (REMOTE_DB) await pushRemote();
  else persist();
  return result;
}

// ---------- Supabase Storage ----------
export async function storagePut(name, buffer, contentType) {
  const res = await remoteFetch(`/storage/v1/object/${SUPABASE_BUCKET}/${encodeURIComponent(name)}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': contentType,
      'x-upsert': 'false',
    },
    body: buffer,
  });
  await res.text();
  return `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/${name}`;
}

export async function storageList() {
  const res = await remoteFetch(`/storage/v1/object/list/${SUPABASE_BUCKET}`, {
    method: 'POST',
    headers: remoteHeaders(),
    body: JSON.stringify({ prefix: '', limit: 200, sortBy: { column: 'name', order: 'desc' } }),
  });
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : [])
    .filter((row) => row?.name && /^media-[a-z0-9.-]+$/i.test(row.name))
    .map((row) => ({
      name: row.name,
      url: `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/${row.name}`,
      type: /\.(mp4|webm|mov)$/i.test(row.name) ? 'video' : 'photo',
      size: Number(row.metadata?.size || 0),
      createdAt: row.created_at || row.updated_at || new Date().toISOString(),
    }));
}

/**
 * Готовит одноразовую ссылку для прямой загрузки файла в Supabase Storage.
 * Файл идёт из браузера сразу в Supabase, минуя лимит тела Vercel (4,5 МБ).
 */
export async function storageSignedUrl(name) {
  const res = await remoteFetch(`/storage/v1/object/upload/sign/${SUPABASE_BUCKET}/${encodeURIComponent(name)}`, {
    method: 'POST',
    headers: remoteHeaders(),
    body: JSON.stringify({}),
  });
  const data = await res.json();
  if (!data?.url) throw new Error('Supabase не вернул ссылку для загрузки');
  return {
    uploadUrl: `${SUPABASE_URL}${data.url}`,
    publicUrl: `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/${name}`,
  };
}

export async function storageDelete(name) {
  await remoteFetch(`/storage/v1/object/${SUPABASE_BUCKET}/${encodeURIComponent(name)}`, {
    method: 'DELETE',
    headers: remoteHeaders(),
  });
}

/** Повторная попытка подключения — используется диагностикой /api/health. */
export async function refreshRemote() {
  if (!REMOTE_DB) return remoteStatus();
  try {
    await readRemote();
  } catch (err) {
    if (!lastRemoteError) lastRemoteError = err.message;
  }
  return remoteStatus();
}

/** Диагностика без секретов: можно показывать в /api/health. */
export function remoteStatus() {
  return {
    enabled: REMOTE_DB,
    ready: remoteReady,
    table: SUPABASE_TABLE,
    bucket: SUPABASE_BUCKET,
    error: lastRemoteError,
  };
}

export {
  DB_FILE,
  DATA_DIR,
  UPLOADS_DIR,
  ensureUploadsDir,
  SERVERLESS,
  REMOTE_DB,
  UPLOADS_ENABLED,
  SUPABASE_URL,
  SUPABASE_BUCKET,
};
