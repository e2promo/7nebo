/** Telegram Bot API notifications. Failures never block booking creation. */

const FORMAT_LABELS = {
  lounge: 'Лаунж-караоке (18:00–22:00)',
  show: 'Шоу-программа (22:00+)',
  private: 'Приватный вечер / Chill-out',
  event: 'Мероприятие / банкет',
};

const ZONE_LABELS = {
  hall: 'Основной зал (1-й этаж)',
  chillout: 'Chill-out студия (2-й этаж)',
  karaoke: 'Караоке-комната (2-й этаж)',
  private: 'Приватная зона (2-й этаж)',
  event: 'Мероприятие / весь клуб',
};

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export function formatDateRu(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return d && m && y ? `${d}.${m}.${y}` : iso;
}

export function bookingMessage(booking) {
  const lines = [
    '🔥 <b>Новая заявка на бронирование — 7 НЕБО</b>',
    '',
    `<b>№ заявки:</b> ${escapeHtml(booking.id)}`,
    `<b>Гость:</b> ${escapeHtml(booking.name)}`,
    `<b>Контакт:</b> ${escapeHtml(booking.contact)}`,
    `<b>Дата:</b> ${formatDateRu(booking.date)}`,
    `<b>Время:</b> ${escapeHtml(booking.time)}`,
    `<b>Формат:</b> ${escapeHtml(FORMAT_LABELS[booking.format] || booking.format)}`,
    `<b>Зона:</b> ${escapeHtml(ZONE_LABELS[booking.zone] || booking.zone)}`,
    `<b>Гостей:</b> ${escapeHtml(booking.guests)}`,
  ];
  if (booking.occasion) lines.push(`<b>Повод:</b> ${escapeHtml(booking.occasion)}`);
  if (booking.wishes) lines.push(`<b>Пожелания:</b> ${escapeHtml(booking.wishes)}`);
  lines.push('', 'Статус: <b>ожидает подтверждения администратором</b>');
  return lines.join('\n');
}

export function resolveTelegramConfig(settings) {
  const token = settings?.telegram?.botToken || process.env.TELEGRAM_BOT_TOKEN || '';
  const chatId = settings?.telegram?.chatId || process.env.TELEGRAM_CHAT_ID || '';
  return { token: token.trim(), chatId: chatId.trim(), configured: Boolean(token.trim() && chatId.trim()) };
}

async function callTelegram(token, payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      throw new Error(data.description || `Telegram API HTTP ${res.status}`);
    }
    return data.result;
  } finally {
    clearTimeout(timer);
  }
}

export async function notifyBooking(booking, settings) {
  const cfg = resolveTelegramConfig(settings);
  if (!cfg.configured) {
    return { status: 'not_configured', error: '' };
  }
  try {
    await callTelegram(cfg.token, {
      chat_id: cfg.chatId,
      text: bookingMessage(booking),
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    });
    return { status: 'sent', error: '' };
  } catch (err) {
    const message = err?.name === 'AbortError' ? 'Превышено время ожидания Telegram API' : String(err.message || err);
    console.error('[telegram] Ошибка отправки заявки:', message);
    return { status: 'failed', error: message };
  }
}

export async function sendTestMessage(settings) {
  const cfg = resolveTelegramConfig(settings);
  if (!cfg.configured) {
    return { ok: false, error: 'Укажите токен бота и chat_id (или задайте TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID в .env).' };
  }
  try {
    await callTelegram(cfg.token, {
      chat_id: cfg.chatId,
      text: '✅ <b>7 НЕБО</b> — тестовое уведомление. Интеграция с CMS работает: заявки на бронирование будут приходить в этот чат.',
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.name === 'AbortError' ? 'Превышено время ожидания Telegram API' : String(err.message || err) };
  }
}

export { FORMAT_LABELS, ZONE_LABELS };
