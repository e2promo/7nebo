import type { BookingFormat, BookingStatus, BookingZone, GalleryItem, MenuItem, ShowEvent, SiteContent } from '../data/content';

function readableError(value: unknown): string {
  if (typeof value === 'string' && value.trim()) return value;
  if (value && typeof value === 'object') {
    const obj = value as { message?: unknown; error?: unknown };
    if (typeof obj.message === 'string' && obj.message.trim()) return obj.message;
    if (typeof obj.error === 'string' && obj.error.trim()) return obj.error;
  }
  return 'Ошибка запроса. Попробуйте ещё раз.';
}

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;
  constructor(message: unknown, status = 0, fields?: Record<string, string>) {
    super(readableError(message));
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', ...(options.headers as Record<string, string> | undefined) };
  if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(path, { ...options, headers });
  } catch {
    throw new ApiError('Нет связи с сервером. Проверьте подключение к интернету и попробуйте ещё раз.', 0);
  }
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    const payload = (data || {}) as { error?: unknown; fields?: Record<string, string> };
    const message = readableError(payload.error) === 'Ошибка запроса. Попробуйте ещё раз.'
      ? `Ошибка запроса (${res.status})`
      : readableError(payload.error);
    throw new ApiError(message, res.status, payload.fields);
  }
  return data as T;
}

export interface BookingPayload {
  name: string;
  contact: string;
  date: string;
  time: string;
  format: BookingFormat;
  zone: BookingZone;
  guests: number;
  occasion?: string;
  wishes?: string;
  consent: boolean;
  company?: string;
}

export interface BookingResult {
  ok: true;
  booking: {
    id: string;
    status: BookingStatus;
    date: string;
    time: string;
    guests: number;
    format: BookingFormat;
    zone: BookingZone;
    createdAt: string;
    notification: string;
  };
}

export interface StatusResult {
  ok: true;
  booking: {
    id: string;
    status: BookingStatus;
    date: string;
    time: string;
    guests: number;
    format: BookingFormat;
    zone: BookingZone;
    adminNote: string;
    createdAt: string;
    updatedAt: string;
  };
}

export interface AdminBooking {
  id: string;
  name: string;
  contact: string;
  date: string;
  time: string;
  format: BookingFormat;
  zone: BookingZone;
  guests: number;
  occasion: string;
  wishes: string;
  status: BookingStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
  telegram: { status: string; error: string };
}

export interface AdminOverview {
  counts: Record<BookingStatus, number>;
  totalBookings: number;
  events: number;
  publishedEvents: number;
  menu: number;
  gallery: number;
  telegramConfigured: boolean;
  usingDefaultPassword: boolean;
  uploadsEnabled: boolean;
  recentBookings: AdminBooking[];
}

export interface AdminUpload {
  name: string;
  url: string;
  type: 'photo' | 'video';
  size: number;
  createdAt: string;
}

export interface AdminSettings {
  telegram: {
    hasToken: boolean;
    tokenSource: 'cms' | 'env' | 'none';
    tokenMasked: string;
    chatId: string;
    configured: boolean;
  };
  analytics: { yandexMetrikaId: string; googleAnalyticsId: string };
}

export type AdminEvent = ShowEvent & { published: boolean; order: number; createdAt?: string };
export type AdminMenuItem = MenuItem & { published: boolean; order: number };
export type AdminGalleryItem = GalleryItem & { published: boolean; order: number; poster?: string };

export const api = {
  getContent: () => request<SiteContent>('/api/content'),
  createBooking: (payload: BookingPayload) => request<BookingResult>('/api/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  checkStatus: (id: string, contact: string) =>
    request<StatusResult>('/api/bookings/status', { method: 'POST', body: JSON.stringify({ id, contact }) }),

  adminLogin: (password: string) => request<{ ok: true; token: string; expiresAt: number }>('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) }),
  adminMe: (token: string) => request<{ ok: true }>('/api/admin/me', {}, token),
  adminOverview: (token: string) => request<AdminOverview>('/api/admin/overview', {}, token),
  adminBookings: (token: string) => request<{ bookings: AdminBooking[] }>('/api/admin/bookings', {}, token),
  adminUpdateBooking: (token: string, id: string, payload: { status: BookingStatus; adminNote: string }) =>
    request<{ ok: true; booking: AdminBooking }>(`/api/admin/bookings/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }, token),
  adminDeleteBooking: (token: string, id: string) =>
    request<{ ok: true }>(`/api/admin/bookings/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),

  adminEvents: (token: string) => request<{ events: AdminEvent[] }>('/api/admin/events', {}, token),
  adminCreateEvent: (token: string, payload: Partial<AdminEvent>) =>
    request<{ ok: true; event: AdminEvent }>('/api/admin/events', { method: 'POST', body: JSON.stringify(payload) }, token),
  adminUpdateEvent: (token: string, id: string, payload: Partial<AdminEvent>) =>
    request<{ ok: true; event: AdminEvent }>(`/api/admin/events/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }, token),
  adminDeleteEvent: (token: string, id: string) =>
    request<{ ok: true }>(`/api/admin/events/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),

  adminMenu: (token: string) => request<{ menu: AdminMenuItem[] }>('/api/admin/menu', {}, token),
  adminCreateMenuItem: (token: string, payload: Partial<AdminMenuItem>) =>
    request<{ ok: true; item: AdminMenuItem }>('/api/admin/menu', { method: 'POST', body: JSON.stringify(payload) }, token),
  adminUpdateMenuItem: (token: string, id: string, payload: Partial<AdminMenuItem>) =>
    request<{ ok: true; item: AdminMenuItem }>(`/api/admin/menu/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }, token),
  adminDeleteMenuItem: (token: string, id: string) =>
    request<{ ok: true }>(`/api/admin/menu/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),

  adminGallery: (token: string) => request<{ gallery: AdminGalleryItem[] }>('/api/admin/gallery', {}, token),
  adminCreateGalleryItem: (token: string, payload: Partial<AdminGalleryItem>) =>
    request<{ ok: true; item: AdminGalleryItem }>('/api/admin/gallery', { method: 'POST', body: JSON.stringify(payload) }, token),
  adminUpdateGalleryItem: (token: string, id: string, payload: Partial<AdminGalleryItem>) =>
    request<{ ok: true; item: AdminGalleryItem }>(`/api/admin/gallery/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }, token),
  adminDeleteGalleryItem: (token: string, id: string) =>
    request<{ ok: true }>(`/api/admin/gallery/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),

  adminSettings: (token: string) => request<AdminSettings>('/api/admin/settings', {}, token),
  adminUpdateSettings: (token: string, payload: { telegram?: { botToken?: string; chatId?: string; clearToken?: boolean }; analytics?: { yandexMetrikaId?: string; googleAnalyticsId?: string } }) =>
    request<{ ok: true }>('/api/admin/settings', { method: 'PATCH', body: JSON.stringify(payload) }, token),
  adminTestTelegram: (token: string) => request<{ ok: true; message: string }>('/api/admin/settings/telegram-test', { method: 'POST' }, token),

  adminUploads: (token: string) =>
    request<{ uploads: AdminUpload[]; storage: 'disk' | 'memory' | 'supabase'; uploadEnabled: boolean }>('/api/admin/uploads', {}, token),
  adminUploadSigned: (token: string, payload: { contentType: string; size: number }) =>
    request<{ ok: true; uploadUrl: string; publicUrl: string; name: string; size: number; type: 'photo' | 'video' }>(
      '/api/admin/upload/sign',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),
  adminUploadFile: async (token: string, file: File) => {
    const contentType = file.type || 'application/octet-stream';
    type UploadResult = { ok: true; url: string; type: 'photo' | 'video'; name: string; size: number };
    const directUpload = () => request<UploadResult>(
      '/api/admin/upload',
      { method: 'POST', body: file, headers: { 'Content-Type': contentType } },
      token,
    );

    let signedError: unknown = null;
    try {
      // Supabase: браузер загружает файл сразу в Storage, без лимита тела Vercel.
      const sign = await api.adminUploadSigned(token, { contentType, size: file.size });
      if (!/^https?:\/\//i.test(sign.uploadUrl)) {
        throw new ApiError('Supabase вернул некорректную ссылку для загрузки.', 0);
      }
      let res: Response;
      try {
        res = await fetch(sign.uploadUrl, { method: 'PUT', headers: { 'Content-Type': contentType }, body: file });
      } catch (err) {
        throw new ApiError(
          `Не удалось загрузить файл в Supabase Storage: ${err instanceof Error ? err.message : String(err)}`,
          0,
        );
      }
      if (!res.ok) {
        const body = (await res.text().catch(() => '')).slice(0, 300);
        throw new ApiError(`Supabase Storage отклонил файл (${res.status})${body ? `: ${body}` : ''}`, res.status);
      }
      return { ok: true as const, url: sign.publicUrl, type: sign.type, name: sign.name, size: file.size };
    } catch (err) {
      signedError = err;
      if (err instanceof ApiError && err.status === 501) return directUpload();
      // Если прямая загрузка недоступна, пробуем старый путь — он сработает для небольших файлов.
      try {
        return await directUpload();
      } catch (directErr) {
        if (directErr instanceof ApiError && directErr.status === 413) {
          throw new ApiError('Файл слишком большой для загрузки через Vercel. Проверьте настройки Supabase Storage.', 413);
        }
        throw signedError;
      }
    }
  },
  adminDeleteUpload: (token: string, name: string) =>
    request<{ ok: true }>(`/api/admin/upload/${encodeURIComponent(name)}`, { method: 'DELETE' }, token),
};
