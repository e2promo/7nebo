import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadDb,
  mutate,
  initRemoteDb,
  refreshRemote,
  remoteStatus,
  UPLOADS_DIR,
  ensureUploadsDir,
  SERVERLESS,
  REMOTE_DB,
  UPLOADS_ENABLED,
  storagePut,
  storageList,
  storageSignedUrl,
  storageDelete,
} from './db.js';
import { notifyBooking, sendTestMessage, resolveTelegramConfig, FORMAT_LABELS, ZONE_LABELS } from './telegram.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DEV = process.argv.includes('--dev');
const PORT = Number(process.env.PORT || (DEV ? 3001 : 3000));
const HOST = process.env.HOST || '127.0.0.1';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '7nebo-admin';
const SESSION_SECRET = process.env.SESSION_SECRET || '7nebo-dev-secret-change-me';
const VERCEL_URL = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';
const SITE_URL = (process.env.SITE_URL || VERCEL_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));

// ---------- basic security headers ----------
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (req.path.startsWith('/api/admin')) res.setHeader('Cache-Control', 'no-store');
  next();
});

// ---------- helpers ----------
const asyncH = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const nowIso = () => new Date().toISOString();
const str = (v, max = 500) => String(v ?? '').trim().slice(0, max);
const uid = (prefix) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
const escapeXml = (s) => String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));

function todayMoscow() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function isIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function rateLimit({ windowMs, max, message }) {
  const hits = new Map();
  return (req, res, next) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.reset < now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    }
    if (entry.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((entry.reset - now) / 1000)));
      return res.status(429).json({ error: message || 'Слишком много запросов. Попробуйте немного позже.' });
    }
    next();
  };
}

const bookingLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 12, message: 'Слишком много заявок подряд. Подождите несколько минут или свяжитесь с администратором.' });
const statusLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 40 });
const loginLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 10, message: 'Слишком много попыток входа. Повторите через 10 минут.' });

// ---------- admin auth (HMAC token, no external deps) ----------
function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (payload.role !== 'admin' || typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!verifyToken(token)) return res.status(401).json({ error: 'Требуется авторизация администратора.' });
  next();
}

// ---------- public API ----------
app.get('/api/health', async (_req, res) => {
  let remote = remoteStatus();
  if (REMOTE_DB && !remote.ready) remote = await refreshRemote();
  res.json({ ok: true, service: '7nebo-api', time: nowIso(), storage: REMOTE_DB ? 'supabase' : (SERVERLESS ? 'memory' : 'disk'), remote });
});

app.get('/api/content', (_req, res) => {
  const db = loadDb();
  const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0) || String(a.createdAt).localeCompare(String(b.createdAt));
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    events: db.events.filter((e) => e.published).sort(byOrder),
    menu: db.menu.filter((m) => m.published).sort(byOrder),
    gallery: db.gallery.filter((g) => g.published).sort(byOrder),
    analytics: {
      yandexMetrikaId: db.settings.analytics.yandexMetrikaId || '',
      googleAnalyticsId: db.settings.analytics.googleAnalyticsId || '',
    },
  });
});

function validateBooking(body) {
  const errors = {};
  const name = str(body.name, 80);
  const contact = str(body.contact, 120);
  const date = str(body.date, 10);
  const time = str(body.time, 5);
  const format = str(body.format, 20);
  const zone = str(body.zone, 20);
  const occasion = str(body.occasion, 80);
  const wishes = str(body.wishes, 1000);
  const guests = Number(body.guests);
  const honeypot = str(body.company, 100);

  if (honeypot) errors.company = 'Заявка отклонена.';
  if (name.length < 2) errors.name = 'Укажите имя (минимум 2 символа).';
  if (name.length > 80) errors.name = 'Слишком длинное имя.';

  const phoneOk = (contact.match(/\d/g) || []).length >= 10 && /^[+\d\s()\-]+$/.test(contact);
  const tgOk = /^@[A-Za-z0-9_]{4,32}$/.test(contact) || /^https?:\/\/t\.me\/[A-Za-z0-9_]{4,32}\/?$/i.test(contact);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact);
  if (!phoneOk && !tgOk && !emailOk) {
    errors.contact = 'Укажите телефон (не менее 10 цифр), Telegram (@username) или e-mail.';
  }

  if (!isIsoDate(date)) errors.date = 'Выберите корректную дату.';
  else if (date < todayMoscow()) errors.date = 'Дата уже прошла. Выберите будущую дату.';

  const timeSlots = ['18:00', '19:00', '20:00', '21:00', '22:00', '23:00'];
  if (!timeSlots.includes(time)) errors.time = 'Выберите время из списка.';

  const formats = ['lounge', 'show', 'private', 'event'];
  if (!formats.includes(format)) errors.format = 'Выберите формат вечера.';
  if (format === 'lounge' && ['22:00', '23:00'].includes(time)) errors.time = 'Лаунж-караоке работает с 18:00 до 22:00. Для 22:00+ выберите шоу-программу.';
  if (format === 'show' && ['18:00', '19:00', '20:00', '21:00'].includes(time)) errors.time = 'Шоу-программа начинается в 22:00. Для раннего времени выберите лаунж-караоке.';

  const zones = ['hall', 'chillout', 'karaoke', 'private', 'event'];
  if (!zones.includes(zone)) errors.zone = 'Выберите зону.';
  if (!Number.isInteger(guests) || guests < 1) errors.guests = 'Укажите количество гостей.';
  if (guests > 100) errors.guests = 'Основной зал рассчитан на 100 гостей. Для больших групп свяжитесь с администратором.';
  if (zone === 'karaoke' && guests > 8) errors.guests = 'Караоке-комната рассчитана на 8 гостей. Для компании больше 8 человек выберите основной зал или приватную зону.';
  if (wishes.length > 1000) errors.wishes = 'Сократите текст пожеланий до 1000 символов.';
  if (body.consent !== true) errors.consent = 'Необходимо согласие на обработку данных и подтверждение возраста 18+.';

  return { errors, data: { name, contact, date, time, format, zone, guests, occasion, wishes } };
}

app.post('/api/bookings', bookingLimiter, asyncH(async (req, res) => {
  const { errors, data } = validateBooking(req.body || {});
  if (Object.keys(errors).length) {
    return res.status(422).json({ error: 'Проверьте правильность заполнения формы.', fields: errors });
  }

  const db = loadDb();
  const stamp = todayMoscow().replaceAll('-', '').slice(2);
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = '';
  do {
    let tail = '';
    for (let i = 0; i < 4; i += 1) tail += alphabet[crypto.randomInt(0, alphabet.length)];
    id = `NB-${stamp}-${tail}`;
  } while (db.bookings.some((b) => b.id === id));

  const booking = {
    id,
    ...data,
    status: 'pending',
    adminNote: '',
    source: 'website',
    createdAt: nowIso(),
    updatedAt: nowIso(),
    telegram: { status: 'pending', error: '' },
  };

  const tg = await notifyBooking(booking, db.settings);
  booking.telegram = tg;

  await mutate((d) => {
    d.bookings.unshift(booking);
  });

  res.status(201).json({
    ok: true,
    booking: {
      id: booking.id,
      status: booking.status,
      date: booking.date,
      time: booking.time,
      guests: booking.guests,
      format: booking.format,
      zone: booking.zone,
      createdAt: booking.createdAt,
      notification: tg.status,
    },
  });
}));

app.post('/api/bookings/status', statusLimiter, (req, res) => {
  const id = str(req.body?.id, 40).toUpperCase();
  const contact = str(req.body?.contact, 120).toLowerCase().replace(/[\s()\-]/g, '');
  if (!id || !contact) return res.status(422).json({ error: 'Укажите номер заявки и контакт, который вы оставили.' });
  const db = loadDb();
  const booking = db.bookings.find((b) => b.id.toUpperCase() === id);
  const stored = booking ? booking.contact.toLowerCase().replace(/[\s()\-]/g, '') : '';
  if (!booking || stored !== contact) {
    return res.status(404).json({ error: 'Заявка не найдена. Проверьте номер и контакт.' });
  }
  res.json({
    ok: true,
    booking: {
      id: booking.id,
      status: booking.status,
      date: booking.date,
      time: booking.time,
      guests: booking.guests,
      format: booking.format,
      zone: booking.zone,
      adminNote: booking.adminNote || '',
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
    },
  });
});

// ---------- admin API ----------
app.post('/api/admin/login', loginLimiter, (req, res) => {
  const password = String(req.body?.password || '');
  const a = Buffer.from(password);
  const b = Buffer.from(ADMIN_PASSWORD);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!ok) return res.status(401).json({ error: 'Неверный пароль.' });
  const exp = Date.now() + 12 * 60 * 60 * 1000;
  res.json({ ok: true, token: signToken({ role: 'admin', exp }), expiresAt: exp });
});

app.get('/api/admin/me', requireAdmin, (_req, res) => res.json({ ok: true }));

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const db = loadDb();
  const counts = { pending: 0, confirmed: 0, declined: 0, cancelled: 0 };
  for (const b of db.bookings) counts[b.status] = (counts[b.status] || 0) + 1;
  const tg = resolveTelegramConfig(db.settings);
  res.json({
    counts,
    totalBookings: db.bookings.length,
    events: db.events.length,
    publishedEvents: db.events.filter((e) => e.published).length,
    menu: db.menu.length,
    gallery: db.gallery.length,
    telegramConfigured: tg.configured,
    usingDefaultPassword: ADMIN_PASSWORD === '7nebo-admin',
    uploadsEnabled: UPLOADS_ENABLED,
    recentBookings: db.bookings.slice(0, 6),
  });
});

app.get('/api/admin/bookings', requireAdmin, (req, res) => {
  const db = loadDb();
  const status = str(req.query.status, 20);
  const list = status && status !== 'all' ? db.bookings.filter((b) => b.status === status) : db.bookings;
  res.json({ bookings: list });
});

app.patch('/api/admin/bookings/:id', requireAdmin, asyncH(async (req, res) => {
  const status = str(req.body?.status, 20);
  const allowed = ['pending', 'confirmed', 'declined', 'cancelled'];
  if (!allowed.includes(status)) return res.status(422).json({ error: 'Недопустимый статус.' });
  const adminNote = str(req.body?.adminNote, 500);
  let updated = null;
  await mutate((db) => {
    const b = db.bookings.find((x) => x.id === req.params.id);
    if (!b) return;
    b.status = status;
    b.adminNote = adminNote;
    b.updatedAt = nowIso();
    updated = b;
  });
  if (!updated) return res.status(404).json({ error: 'Заявка не найдена.' });
  res.json({ ok: true, booking: updated });
}));

app.delete('/api/admin/bookings/:id', requireAdmin, asyncH(async (req, res) => {
  let removed = false;
  await mutate((db) => {
    const idx = db.bookings.findIndex((x) => x.id === req.params.id);
    if (idx >= 0) {
      db.bookings.splice(idx, 1);
      removed = true;
    }
  });
  if (!removed) return res.status(404).json({ error: 'Заявка не найдена.' });
  res.json({ ok: true });
}));

// ----- events -----
const EVENT_CATEGORIES = ['lounge', 'show', 'weekend', 'private', 'event'];
const EVENT_FORMATS = ['lounge', 'show', 'private', 'event'];

function cleanEvent(body, existing = {}) {
  const title = str(body.title ?? existing.title, 120);
  const date = str(body.date ?? existing.date, 10);
  const dateLabel = str(body.dateLabel ?? existing.dateLabel, 60);
  const time = str(body.time ?? existing.time, 40);
  const category = str(body.category ?? existing.category, 20);
  const format = str(body.format ?? existing.format, 20);
  const description = str(body.description ?? existing.description, 800);
  const image = str(body.image ?? existing.image, 500);
  const video = str(body.video ?? existing.video, 700);
  const published = body.published === undefined ? Boolean(existing.published ?? true) : Boolean(body.published);
  const order = Number.isFinite(Number(body.order ?? existing.order)) ? Number(body.order ?? existing.order) : 10;
  const errors = {};
  if (title.length < 2) errors.title = 'Укажите название (минимум 2 символа).';
  if (!dateLabel && !date) errors.dateLabel = 'Укажите дату или подпись (например, «Ежедневно»).';
  if (!time) errors.time = 'Укажите время.';
  if (!EVENT_CATEGORIES.includes(category)) errors.category = 'Выберите категорию.';
  if (!EVENT_FORMATS.includes(format)) errors.format = 'Выберите формат для бронирования.';
  if (date && !isIsoDate(date)) errors.date = 'Дата должна быть в формате ГГГГ-ММ-ДД.';
  if (image && !/^(\/|https?:\/\/)/.test(image)) errors.image = 'Ссылка на изображение должна начинаться с «/» или «http(s)://».';
  if (video && !/^(\/|https?:\/\/)/.test(video)) errors.video = 'Ссылка на видео должна начинаться с «/» или «http(s)://».';
  if (video && !/\.(mp4|webm|mov)(\?.*)?$/i.test(video)) errors.video = 'Для видео события нужна прямая ссылка на MP4, WebM или MOV.';
  if (description.length > 800) errors.description = 'Описание не длиннее 800 символов.';
  return {
    errors,
    data: { title, date, dateLabel: dateLabel || (date ? '' : 'Ежедневно'), time, category, format, description, image: image || '/images/showgirls-floor.webp', video, published, order },
  };
}

/** Имя файла, загруженного через админку (media-*.ext), или null для статических картинок. */
function uploadNameFromUrl(url) {
  const clean = String(url || '').split('?')[0].split('#')[0];
  const match = clean.match(/(?:^|\/)(media-[a-z0-9.-]+\.(?:jpe?g|png|webp|gif|avif|mp4|webm|mov))$/i);
  return match ? match[1] : null;
}

/** Удаляет старый загруженный файл, если он больше нигде не используется. */
async function deleteUploadIfUnused(url, db) {
  const name = uploadNameFromUrl(url);
  if (!name) return;
  const used = [
    ...db.events.flatMap((event) => [event.image, event.video]),
    ...db.gallery.flatMap((item) => [item.url, item.poster]),
    ...db.menu.map((item) => item.image),
  ].some((value) => uploadNameFromUrl(value) === name);
  if (used) return;
  try {
    if (REMOTE_DB) await storageDelete(name);
    else {
      const file = path.join(UPLOADS_DIR, name);
      if (fs.existsSync(file)) fs.unlinkSync(file);
    }
  } catch (err) {
    console.error('[cleanup] Не удалось удалить старый файл:', err.message);
  }
}

app.get('/api/admin/events', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ events: [...db.events].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) });
});

app.post('/api/admin/events', requireAdmin, asyncH(async (req, res) => {
  const { errors, data } = cleanEvent(req.body || {});
  if (Object.keys(errors).length) return res.status(422).json({ error: 'Проверьте поля события.', fields: errors });
  const event = { id: uid('evt'), ...data, createdAt: nowIso() };
  await mutate((db) => db.events.push(event));
  res.status(201).json({ ok: true, event });
}));

app.patch('/api/admin/events/:id', requireAdmin, asyncH(async (req, res) => {
  let updated = null;
  let errors = null;
  let oldUrls = [];
  await mutate((db) => {
    const e = db.events.find((x) => x.id === req.params.id);
    if (!e) return;
    const result = cleanEvent(req.body || {}, e);
    if (Object.keys(result.errors).length) {
      errors = result.errors;
      return;
    }
    oldUrls = [e.image, e.video];
    Object.assign(e, result.data, { updatedAt: nowIso() });
    updated = e;
  });
  if (errors) return res.status(422).json({ error: 'Проверьте поля события.', fields: errors });
  if (!updated) return res.status(404).json({ error: 'Событие не найдено.' });
  // Заменённые постер/видео удаляем, чтобы прежняя афиша не оставалась в хранилище.
  const fresh = loadDb();
  for (const url of oldUrls) {
    if (url && url !== updated.image && url !== updated.video) await deleteUploadIfUnused(url, fresh);
  }
  res.json({ ok: true, event: updated });
}));

app.delete('/api/admin/events/:id', requireAdmin, asyncH(async (req, res) => {
  let removed = null;
  await mutate((db) => {
    const idx = db.events.findIndex((x) => x.id === req.params.id);
    if (idx >= 0) {
      removed = db.events.splice(idx, 1)[0];
    }
  });
  if (!removed) return res.status(404).json({ error: 'Событие не найдено.' });
  const fresh = loadDb();
  for (const url of [removed.image, removed.video]) await deleteUploadIfUnused(url, fresh);
  res.json({ ok: true });
}));

// ----- menu -----
const MENU_CATEGORIES = ['kitchen', 'bar', 'crazy', 'hookah'];

function cleanMenu(body, existing = {}) {
  const category = str(body.category ?? existing.category, 20);
  const name = str(body.name ?? existing.name, 120);
  const description = str(body.description ?? existing.description, 400);
  const section = str(body.section ?? existing.section, 80);
  const price = str(body.price ?? existing.price, 40);
  const image = str(body.image ?? existing.image, 500);
  const isNew = body.isNew === undefined ? Boolean(existing.isNew ?? false) : Boolean(body.isNew);
  const published = body.published === undefined ? Boolean(existing.published ?? true) : Boolean(body.published);
  const order = Number.isFinite(Number(body.order ?? existing.order)) ? Number(body.order ?? existing.order) : 10;
  const errors = {};
  if (!MENU_CATEGORIES.includes(category)) errors.category = 'Выберите раздел меню.';
  if (name.length < 2) errors.name = 'Укажите название позиции.';
  if (image && !/^(\/|https?:\/\/)/.test(image)) errors.image = 'Ссылка на фото должна начинаться с «/» или «http(s)://».';
  if (image && !/\.(jpe?g|png|webp|gif|avif)(\?.*)?$/i.test(image)) errors.image = 'Для фото нужна ссылка на JPG, PNG, WebP, GIF или AVIF.';
  return { errors, data: { category, name, description, section, price, image, isNew, published, order } };
}

app.get('/api/admin/menu', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ menu: [...db.menu].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) });
});

app.post('/api/admin/menu', requireAdmin, asyncH(async (req, res) => {
  const { errors, data } = cleanMenu(req.body || {});
  if (Object.keys(errors).length) return res.status(422).json({ error: 'Проверьте поля позиции.', fields: errors });
  const item = { id: uid('menu'), ...data, createdAt: nowIso() };
  await mutate((db) => db.menu.push(item));
  res.status(201).json({ ok: true, item });
}));

app.patch('/api/admin/menu/:id', requireAdmin, asyncH(async (req, res) => {
  let updated = null;
  let errors = null;
  await mutate((db) => {
    const item = db.menu.find((x) => x.id === req.params.id);
    if (!item) return;
    const result = cleanMenu(req.body || {}, item);
    if (Object.keys(result.errors).length) {
      errors = result.errors;
      return;
    }
    Object.assign(item, result.data, { updatedAt: nowIso() });
    updated = item;
  });
  if (errors) return res.status(422).json({ error: 'Проверьте поля позиции.', fields: errors });
  if (!updated) return res.status(404).json({ error: 'Позиция не найдена.' });
  res.json({ ok: true, item: updated });
}));

app.delete('/api/admin/menu/:id', requireAdmin, asyncH(async (req, res) => {
  let removed = false;
  await mutate((db) => {
    const idx = db.menu.findIndex((x) => x.id === req.params.id);
    if (idx >= 0) {
      db.menu.splice(idx, 1);
      removed = true;
    }
  });
  if (!removed) return res.status(404).json({ error: 'Позиция не найдена.' });
  res.json({ ok: true });
}));

// ----- gallery -----
const GALLERY_CATEGORIES = ['interior', 'show', 'artists', 'bar'];

function cleanGallery(body, existing = {}) {
  const type = str(body.type ?? existing.type ?? 'photo', 10);
  const url = str(body.url ?? existing.url, 700);
  const poster = str(body.poster ?? existing.poster, 700);
  const caption = str(body.caption ?? existing.caption, 200);
  const category = str(body.category ?? existing.category, 20);
  const published = body.published === undefined ? Boolean(existing.published ?? true) : Boolean(body.published);
  const order = Number.isFinite(Number(body.order ?? existing.order)) ? Number(body.order ?? existing.order) : 10;
  const errors = {};
  if (!['photo', 'video'].includes(type)) errors.type = 'Тип: фото или видео.';
  if (!url || !/^(\/|https?:\/\/)/.test(url)) errors.url = 'Укажите ссылку на файл: «/images/...» или «https://...».';
  if (type === 'video' && !/\.(mp4|webm|mov)(\?.*)?$/i.test(url)) errors.url = 'Для видео нужна прямая ссылка на MP4/WebM/MOV.';
  if (poster && !/^(\/|https?:\/\/)/.test(poster)) errors.poster = 'Ссылка на постер должна начинаться с «/» или «http(s)://».';
  if (!GALLERY_CATEGORIES.includes(category)) errors.category = 'Выберите категорию.';
  return { errors, data: { type, url, poster, caption, category, published, order } };
}

app.get('/api/admin/gallery', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ gallery: [...db.gallery].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) });
});

app.post('/api/admin/gallery', requireAdmin, asyncH(async (req, res) => {
  const { errors, data } = cleanGallery(req.body || {});
  if (Object.keys(errors).length) return res.status(422).json({ error: 'Проверьте поля медиа.', fields: errors });
  const item = { id: uid('gal'), ...data, createdAt: nowIso() };
  await mutate((db) => db.gallery.push(item));
  res.status(201).json({ ok: true, item });
}));

app.patch('/api/admin/gallery/:id', requireAdmin, asyncH(async (req, res) => {
  let updated = null;
  let errors = null;
  await mutate((db) => {
    const item = db.gallery.find((x) => x.id === req.params.id);
    if (!item) return;
    const result = cleanGallery(req.body || {}, item);
    if (Object.keys(result.errors).length) {
      errors = result.errors;
      return;
    }
    Object.assign(item, result.data, { updatedAt: nowIso() });
    updated = item;
  });
  if (errors) return res.status(422).json({ error: 'Проверьте поля медиа.', fields: errors });
  if (!updated) return res.status(404).json({ error: 'Элемент галереи не найден.' });
  res.json({ ok: true, item: updated });
}));

app.delete('/api/admin/gallery/:id', requireAdmin, asyncH(async (req, res) => {
  let removed = false;
  await mutate((db) => {
    const idx = db.gallery.findIndex((x) => x.id === req.params.id);
    if (idx >= 0) {
      db.gallery.splice(idx, 1);
      removed = true;
    }
  });
  if (!removed) return res.status(404).json({ error: 'Элемент галереи не найден.' });
  res.json({ ok: true });
}));

// ----- settings -----
function maskToken(token) {
  if (!token) return '';
  return token.length <= 12 ? '••••••' : `${token.slice(0, 6)}…${token.slice(-4)}`;
}

app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  const db = loadDb();
  const cfg = resolveTelegramConfig(db.settings);
  res.json({
    telegram: {
      hasToken: Boolean(db.settings.telegram.botToken || process.env.TELEGRAM_BOT_TOKEN),
      tokenSource: db.settings.telegram.botToken ? 'cms' : process.env.TELEGRAM_BOT_TOKEN ? 'env' : 'none',
      tokenMasked: maskToken(db.settings.telegram.botToken || process.env.TELEGRAM_BOT_TOKEN || ''),
      chatId: db.settings.telegram.chatId || process.env.TELEGRAM_CHAT_ID || '',
      configured: cfg.configured,
    },
    analytics: db.settings.analytics,
  });
});

app.patch('/api/admin/settings', requireAdmin, asyncH(async (req, res) => {
  const body = req.body || {};
  let updated = null;
  await mutate((db) => {
    if (body.telegram && typeof body.telegram === 'object') {
      if (body.telegram.clearToken === true) db.settings.telegram.botToken = '';
      else if (typeof body.telegram.botToken === 'string' && body.telegram.botToken.trim()) {
        db.settings.telegram.botToken = body.telegram.botToken.trim().slice(0, 200);
      }
      if (typeof body.telegram.chatId === 'string') db.settings.telegram.chatId = body.telegram.chatId.trim().slice(0, 80);
    }
    if (body.analytics && typeof body.analytics === 'object') {
      if (typeof body.analytics.yandexMetrikaId === 'string') db.settings.analytics.yandexMetrikaId = body.analytics.yandexMetrikaId.trim().replace(/[^\d]/g, '').slice(0, 12);
      if (typeof body.analytics.googleAnalyticsId === 'string') db.settings.analytics.googleAnalyticsId = body.analytics.googleAnalyticsId.trim().replace(/[^A-Za-z0-9\-]/g, '').slice(0, 30);
    }
    updated = db.settings;
  });
  res.json({ ok: true, settings: { analytics: updated.analytics, telegramConfigured: resolveTelegramConfig(updated).configured } });
}));

app.post('/api/admin/settings/telegram-test', requireAdmin, asyncH(async (_req, res) => {
  const db = loadDb();
  const result = await sendTestMessage(db.settings);
  if (!result.ok) return res.status(400).json({ error: result.error });
  res.json({ ok: true, message: 'Тестовое сообщение отправлено. Проверьте Telegram.' });
}));

// ----- media upload (фото и видео для галереи и афиши) -----
// Локально файлы пишутся в DATA_DIR/uploads, на serverless — в Supabase Storage.
// В обоих случаях в CMS сохраняется полная ссылка, работающая на любом домене.
const UPLOAD_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};
const UPLOAD_IMAGE_MAX = 15 * 1024 * 1024;
const UPLOAD_VIDEO_MAX = 200 * 1024 * 1024;

// Проверка сигнатуры: MIME-заголовок клиента не является доказательством типа файла.
function hasSignature(buf, offset, bytes) {
  return bytes.every((byte, i) => buf[offset + i] === byte);
}

function matchesUploadSignature(type, buf) {
  if (buf.length < 12) return false;
  const ftyp = hasSignature(buf, 4, [0x66, 0x74, 0x79, 0x70]); // 'ftyp'
  switch (type) {
    case 'image/jpeg': return hasSignature(buf, 0, [0xff, 0xd8, 0xff]);
    case 'image/png': return hasSignature(buf, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/webp': return hasSignature(buf, 0, [0x52, 0x49, 0x46, 0x46]) && hasSignature(buf, 8, [0x57, 0x45, 0x42, 0x50]); // RIFF....WEBP
    case 'image/gif': return hasSignature(buf, 0, [0x47, 0x49, 0x46, 0x38]); // GIF8
    case 'image/avif': return ftyp && (hasSignature(buf, 8, [0x61, 0x76, 0x69, 0x66]) || hasSignature(buf, 8, [0x61, 0x76, 0x69, 0x73]));
    case 'video/mp4': return ftyp;
    case 'video/webm': return hasSignature(buf, 0, [0x1a, 0x45, 0xdf, 0xa3]);
    case 'video/quicktime': return ftyp;
    default: return false;
  }
}

// Список уже загруженных файлов — используется в выпадающих списках CMS.
app.get('/api/admin/uploads', requireAdmin, asyncH(async (_req, res) => {
  if (REMOTE_DB) {
    const uploads = await storageList();
    return res.json({ uploads, storage: 'supabase', uploadEnabled: true });
  }
  if (!UPLOADS_ENABLED) return res.json({ uploads: [], storage: 'memory', uploadEnabled: false });
  ensureUploadsDir();
  const uploads = fs.readdirSync(UPLOADS_DIR)
    .filter((name) => /^media-[a-z0-9.-]+$/i.test(name))
    .map((name) => {
      try {
        const stat = fs.statSync(path.join(UPLOADS_DIR, name));
        const ext = path.extname(name).toLowerCase().slice(1);
        return {
          name,
          url: `/uploads/${name}`,
          type: ['mp4', 'webm', 'mov'].includes(ext) ? 'video' : 'photo',
          size: stat.size,
          createdAt: stat.mtime.toISOString(),
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ uploads, storage: 'disk', uploadEnabled: true });
}));

// Прямая загрузка в Supabase Storage: файл идёт из браузера, минуя лимит запроса Vercel.
app.post('/api/admin/upload/sign', requireAdmin, asyncH(async (req, res) => {
  if (!REMOTE_DB) return res.status(501).json({ error: 'Прямая загрузка доступна только при настроенном Supabase Storage.' });
  const type = String(req.body?.contentType || '').split(';')[0].trim().toLowerCase();
  const ext = UPLOAD_EXT[type];
  if (!ext) {
    return res.status(415).json({ error: 'Неподдерживаемый тип файла. Разрешены JPG, PNG, WebP, GIF, AVIF, MP4, WebM, MOV.' });
  }
  const size = Number(req.body?.size || 0);
  if (!Number.isFinite(size) || size <= 0) return res.status(422).json({ error: 'Не указан размер файла.' });
  const isVideo = type.startsWith('video/');
  const max = isVideo ? UPLOAD_VIDEO_MAX : UPLOAD_IMAGE_MAX;
  if (size > max) return res.status(413).json({ error: `Файл слишком большой. Максимум: ${Math.round(max / 1024 / 1024)} МБ.` });

  const name = `media-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const { uploadUrl, publicUrl } = await storageSignedUrl(name);
  res.json({ ok: true, uploadUrl, publicUrl, name, size, type: isVideo ? 'video' : 'photo' });
}));

app.post('/api/admin/upload', requireAdmin, asyncH(async (req, res) => {
  if (!UPLOADS_ENABLED) {
    return res.status(503).json({ error: 'Загрузка файлов недоступна: нужен постоянный диск или настроенный Supabase Storage.' });
  }
  const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  const ext = UPLOAD_EXT[type];
  if (!ext) {
    return res.status(415).json({ error: 'Неподдерживаемый тип файла. Разрешены JPG, PNG, WebP, GIF, AVIF, MP4, WebM, MOV.' });
  }
  const isVideo = type.startsWith('video/');
  const max = isVideo ? UPLOAD_VIDEO_MAX : UPLOAD_IMAGE_MAX;

  const chunks = [];
  let size = 0;
  let tooBig = false;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > max) {
      tooBig = true;
      break;
    }
    chunks.push(chunk);
  }
  if (tooBig) {
    return res.status(413).json({ error: `Файл слишком большой. Максимум: ${Math.round(max / 1024 / 1024)} МБ.` });
  }
  if (!size) return res.status(422).json({ error: 'Пустой файл.' });

  const buffer = Buffer.concat(chunks);
  if (!matchesUploadSignature(type, buffer)) {
    return res.status(415).json({ error: 'Содержимое файла не соответствует объявленному типу. Поддерживаются JPG, PNG, WebP, GIF, AVIF, MP4, WebM и MOV.' });
  }

  const name = `media-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  let url;
  if (REMOTE_DB) {
    url = await storagePut(name, buffer, type);
  } else {
    ensureUploadsDir();
    fs.writeFileSync(path.join(UPLOADS_DIR, name), buffer);
    url = `/uploads/${name}`;
  }
  res.status(201).json({ ok: true, url, type: isVideo ? 'video' : 'photo', name, size });
}));

app.delete('/api/admin/upload/:name', requireAdmin, asyncH(async (req, res) => {
  if (!UPLOADS_ENABLED) return res.status(503).json({ error: 'Удаление файлов недоступно без постоянного диска или Supabase Storage.' });
  const name = String(req.params.name || '');
  if (!/^media-[a-z0-9.-]+$/i.test(name)) return res.status(422).json({ error: 'Некорректное имя файла.' });
  if (REMOTE_DB) {
    await storageDelete(name);
  } else {
    const file = path.join(UPLOADS_DIR, name);
    if (!file.startsWith(UPLOADS_DIR + path.sep)) return res.status(422).json({ error: 'Некорректное имя файла.' });
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
  res.json({ ok: true });
}));

// раздача загруженных файлов (работает и в dev, и в prod)
app.use('/uploads', express.static(UPLOADS_DIR, {
  fallthrough: false,
  setHeaders(res) {
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.setHeader('Accept-Ranges', 'bytes');
  },
}));

// unknown API routes
app.use('/api', (_req, res) => res.status(404).json({ error: 'Метод API не найден.' }));

// ---------- SEO files + static (production) ----------
function robotsTxt() {
  // Clean-param — корректная директива Яндекса (у Google она игнорируется).
  // Фрагменты URL с # не индексируются: в карте только канонический корень.
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Clean-param: utm_source&utm_medium&utm_campaign&utm_term&utm_content&fbclid&yclid',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ].join('\n');
}

function sitemapXml() {
  // Это одностраничный сайт: фрагменты (#section) не отправляются на сервер
  // и поисковики считают их тем же URL, что и "/". В карте один канонический адрес.
  const today = todayMoscow();
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${escapeXml(SITE_URL + '/')}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n`;
}

app.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send(robotsTxt());
});
app.get('/sitemap.xml', (_req, res) => {
  res.type('application/xml').send(sitemapXml());
});

if (!DEV) {
  const DIST = path.join(ROOT, 'dist');
  const INDEX = path.join(DIST, 'index.html');
  if (fs.existsSync(INDEX)) {
    app.use(
      express.static(DIST, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          else if (/\.(webp|jpg|jpeg|png|svg|woff2?|ttf)$/i.test(filePath)) res.setHeader('Cache-Control', 'public, max-age=604800');
        },
      }),
    );
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      let initialEvents = [];
      try {
        const db = loadDb();
        initialEvents = db.events
          .filter((e) => e.published)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || String(a.createdAt).localeCompare(String(b.createdAt)));
      } catch {
        /* если БД временно недоступна, клиент загрузит афишу через /api/content */
      }
      const eventsJson = JSON.stringify(initialEvents).replace(/</g, '\\u003c');
      let html = fs
        .readFileSync(INDEX, 'utf8')
        .replaceAll('__SITE_URL__', SITE_URL)
        .replace('/*__INITIAL_EVENTS__*/[]', eventsJson);
      res.setHeader('Cache-Control', 'no-cache');
      res.type('html').send(html);
    });
  } else {
    app.get('*', (_req, res) => {
      res.status(503).type('html').send('<h1>7 НЕБО</h1><p>Сборка ещё не готова. Выполните <code>npm run build</code> и перезапустите сервер.</p>');
    });
  }
}

// ---------- error handler ----------
app.use((err, _req, res, _next) => {
  console.error('[server] Ошибка:', err);
  if (res.headersSent) return;
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Слишком большой запрос.' });
  if (err instanceof SyntaxError && 'body' in err) return res.status(400).json({ error: 'Некорректный JSON в запросе.' });
  res.status(500).json({ error: 'Внутренняя ошибка сервера. Попробуйте ещё раз.' });
});

// Supabase может быть временно недоступен или не настроен: сайт должен подняться
// даже в этом случае, чтобы ошибка конфигурации не превращалась в полный outage.
try {
  await initRemoteDb();
} catch (err) {
  console.error('[supabase] Не удалось загрузить CMS, работаем в памяти:', err.message);
}
loadDb();

export { app };
export default app;

// При импорте из Vercel/serverless слушатель не нужен — платформа передаёт запросы в handler.
const isMain = Boolean(process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url));
if (isMain && !process.env.VERCEL) {
  app.listen(PORT, HOST, () => {
    console.log(`\n  7 НЕБО API → http://${HOST}:${PORT} ${DEV ? '(dev)' : '(production)'}`);
    if (!DEV) console.log(`  Сайт: ${SITE_URL}`);
    if (ADMIN_PASSWORD === '7nebo-admin') console.log('  ⚠ Используется пароль администратора по умолчанию. Задайте ADMIN_PASSWORD в .env.');
  });
}
