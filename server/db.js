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

function ensureUploadsDir() {
  if (SERVERLESS) return false;
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  return true;
}

let cache = null;

function ensureDir() {
  if (SERVERLESS || fs.existsSync(DATA_DIR)) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function mergeWithSeed(data) {
  const seed = createSeed();
  return {
    ...seed,
    ...data,
    meta: { ...seed.meta, ...(data.meta || {}) },
    settings: {
      telegram: { ...seed.settings.telegram, ...(data.settings?.telegram || {}) },
      analytics: { ...seed.settings.analytics, ...(data.settings?.analytics || {}) },
    },
  };
}

export function loadDb() {
  if (cache) return cache;
  if (SERVERLESS) {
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
  if (!cache || SERVERLESS) return;
  ensureDir();
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(cache, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

export function mutate(fn) {
  const db = loadDb();
  const result = fn(db);
  persist();
  return result;
}

export { DB_FILE, DATA_DIR, UPLOADS_DIR, ensureUploadsDir, SERVERLESS };
