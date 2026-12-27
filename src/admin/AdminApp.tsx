import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type Dispatch, type FormEvent, type ReactNode, type SetStateAction } from 'react';
import {
  BarChart3,
  Bot,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Images,
  LayoutDashboard,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Settings,
  ShieldAlert,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  FORMAT_SHORT,
  STATUS_LABELS,
  ZONE_LABELS,
  type BookingFormat,
  type BookingStatus,
  type BookingZone,
  type GalleryItem,
  type MenuItem,
  type ShowEvent,
} from '../data/content';
import {
  api,
  ApiError,
  type AdminBooking,
  type AdminEvent,
  type AdminGalleryItem,
  type AdminMenuItem,
  type AdminOverview,
  type AdminSettings,
  type AdminUpload,
} from '../lib/api';
import '../styles/admin.css';

const TOKEN_KEY = '7nebo_admin_token';
const IMAGE_OPTIONS = [
  '/images/lounge.webp',
  '/images/bar.webp',
  '/images/chillout.webp',
  '/images/chandelier.webp',
  '/images/showgirls-floor.webp',
  '/images/showgirls-chandelier.webp',
  '/images/showgirls-stairs.webp',
  '/images/duo-doorway.webp',
  '/images/gogo-solo.webp',
  '/images/gogo-bar.webp',
  '/images/portrait-cage.webp',
  '/images/security-room.webp',
  '/images/red-silk.webp',
];

type Tab = 'overview' | 'bookings' | 'events' | 'menu' | 'gallery' | 'settings';

const TABS: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Обзор', icon: LayoutDashboard },
  { id: 'bookings', label: 'Заявки', icon: CalendarDays },
  { id: 'events', label: 'Афиша', icon: CalendarDays },
  { id: 'menu', label: 'Меню', icon: UtensilsCrossed },
  { id: 'gallery', label: 'Галерея', icon: Images },
  { id: 'settings', label: 'Настройки', icon: Settings },
];

const CATEGORY_LABELS: Record<string, string> = { lounge: 'Лаунж', show: 'Шоу', weekend: 'Выходные', private: 'Приватно', event: 'Событие' };
const MENU_CAT_LABELS: Record<string, string> = { kitchen: 'Кухня', bar: 'Бар', crazy: 'Крейзи-меню', hookah: 'Кальянное меню' };
const GALLERY_CAT_LABELS: Record<string, string> = { interior: 'Интерьер', show: 'Шоу', artists: 'Артисты', bar: 'Бар' };
const STATUS_FLOW: BookingStatus[] = ['pending', 'confirmed', 'declined', 'cancelled'];

interface MediaTabProps {
  uploads: AdminUpload[];
  onUploaded: () => void;
  showToast: (type: 'ok' | 'err', text: string) => void;
  handleError: (err: unknown) => void;
}

function formatDateTime(iso?: string) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
}

function formatDateRu(iso?: string) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return d && m && y ? `${d}.${m}.${y}` : iso;
}

function isAuthError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 401;
}

function StatusPill({ status }: { status: BookingStatus }) {
  return <span className={`status-pill status-pill--${status}`}>{STATUS_LABELS[status] || status}</span>;
}

function AdminDialog({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="admin-dialog-root" role="dialog" aria-modal="true" aria-label={title}>
      <div className="admin-dialog-backdrop" onClick={onClose} />
      <div className={`admin-dialog ${wide ? 'admin-dialog--wide' : ''}`}>
        <div className="admin-dialog-head">
          <h3>{title}</h3>
          <button type="button" className="admin-icon-btn" onClick={onClose} aria-label="Закрыть">
            <X size={18} />
          </button>
        </div>
        <div className="admin-dialog-body">{children}</div>
      </div>
    </div>
  );
}

/* ------------------------------- media upload ------------------------------- */

interface MediaUploadFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  accept: string;
  placeholder: string;
  hint: string;
  uploads: AdminUpload[];
  onUploaded: () => void;
  showToast: (type: 'ok' | 'err', text: string) => void;
  handleError: (err: unknown) => void;
  required?: boolean;
}

const IMAGE_URL_RE = /\.(jpe?g|png|webp|gif|avif)(\?.*)?$/i;

function MediaUploadField({ id, label, value, onChange, accept, placeholder, hint, uploads, onUploaded, showToast, handleError, required = false }: MediaUploadFieldProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const isVideo = accept.startsWith('video/');
  const options = uploads.filter((upload) => (isVideo ? upload.type === 'video' : upload.type === 'photo'));

  const uploadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const result = await api.adminUploadFile(getToken(), file);
      onChange(result.url);
      onUploaded();
      showToast('ok', `Файл «${file.name}» загружен. Сохраните форму, чтобы применить ссылку.`);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-field">
      <span>{label}</span>
      <div className="admin-upload-row">
        <input list={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required={required} />
        <button type="button" className="admin-btn admin-btn--sm admin-btn--silver" onClick={() => fileInput.current?.click()} disabled={busy}>
          {busy ? <Loader2 size={14} className="spin" /> : <Upload size={14} />} {busy ? 'Загрузка…' : 'Загрузить'}
        </button>
      </div>
      <input ref={fileInput} type="file" accept={accept} onChange={uploadFile} hidden />
      <datalist id={id}>
        {options.map((upload) => (
          <option key={upload.name} value={upload.url} label={`${upload.type === 'video' ? 'Видео' : 'Фото'} · ${Math.round(upload.size / 1024)} КБ`} />
        ))}
        {IMAGE_OPTIONS.map((src) => (
          <option key={src} value={src} />
        ))}
      </datalist>
      <small>{hint}</small>
      {value && IMAGE_URL_RE.test(value) && <img className="admin-upload-preview" src={value} alt="Предпросмотр выбранного файла" />}
    </div>
  );
}

/* ------------------------------- login ------------------------------- */

function LoginScreen({ onLogin, message }: { onLogin: (token: string) => void; message: string }) {
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password || loading) return;
    setError('');
    setLoading(true);
    try {
      const res = await api.adminLogin(password);
      onLogin(res.token);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось войти. Попробуйте ещё раз.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login">
      <div className="admin-login-glow" aria-hidden="true" />
      <form className="admin-login-card" onSubmit={submit}>
        <div className="admin-login-brand">
          <img className="admin-logo-wordmark" src="/images/logo-wordmark-silver.webp" alt="7 НЕБО" />
        </div>
        <span className="admin-login-sub">CMS · Панель управления</span>
        <h1>Вход для администратора</h1>
        <p>Здесь обрабатываются заявки на бронирование, афиша, меню, галерея и интеграции.</p>
        {message && <div className="admin-alert admin-alert--warn">{message}</div>}
        {error && <div className="admin-alert admin-alert--err">{error}</div>}
        <label className="admin-field">
          <span>Пароль</span>
          <div className="admin-pass">
            <input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoFocus autoComplete="current-password" placeholder="Введите пароль администратора" />
            <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Скрыть пароль' : 'Показать пароль'}>
              {show ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </label>
        <button type="submit" className="admin-btn admin-btn--silver admin-btn--block" disabled={loading || !password}>
          {loading ? <Loader2 size={16} className="spin" /> : <ChevronRight size={16} />} Войти в панель
        </button>
        <a href="/" className="admin-login-back">
          ← Вернуться на сайт
        </a>
      </form>
    </div>
  );
}

/* ------------------------------- booking card ------------------------------- */

function BookingCard({ booking, onUpdated, onDeleted, run }: { booking: AdminBooking; onUpdated: (b: AdminBooking) => void; onDeleted: (id: string) => void; run: (fn: () => Promise<void>, ok: string) => Promise<void> }) {
  const [note, setNote] = useState(booking.adminNote || '');
  const [busy, setBusy] = useState<string>('');

  useEffect(() => setNote(booking.adminNote || ''), [booking.adminNote]);

  const update = async (status: BookingStatus) => {
    setBusy(status);
    try {
      await run(async () => {
        const res = await api.adminUpdateBooking(getToken(), booking.id, { status, adminNote: note });
        onUpdated(res.booking);
      }, `Заявка ${booking.id}: статус «${STATUS_LABELS[status]}»`);
    } finally {
      setBusy('');
    }
  };

  const remove = async () => {
    if (!window.confirm(`Удалить заявку ${booking.id}? Действие необратимо.`)) return;
    setBusy('delete');
    try {
      await run(async () => {
        await api.adminDeleteBooking(getToken(), booking.id);
        onDeleted(booking.id);
      }, `Заявка ${booking.id} удалена`);
    } finally {
      setBusy('');
    }
  };

  const tgLabel = booking.telegram?.status === 'sent' ? 'Telegram: отправлено' : booking.telegram?.status === 'failed' ? 'Telegram: ошибка' : booking.telegram?.status === 'not_configured' ? 'Telegram: не настроен' : 'Telegram: —';

  return (
    <article className={`admin-booking admin-booking--${booking.status}`}>
      <div className="admin-booking-head">
        <div>
          <span className="admin-booking-id">{booking.id}</span>
          <span className="admin-booking-created">{formatDateTime(booking.createdAt)}</span>
        </div>
        <StatusPill status={booking.status} />
      </div>
      <div className="admin-booking-grid">
        <div>
          <span>Гость</span>
          <strong>{booking.name}</strong>
        </div>
        <div>
          <span>Контакт</span>
          <strong>{booking.contact}</strong>
        </div>
        <div>
          <span>Дата и время</span>
          <strong>
            {formatDateRu(booking.date)} · {booking.time}
          </strong>
        </div>
        <div>
          <span>Формат</span>
          <strong>{FORMAT_SHORT[booking.format] || booking.format}</strong>
        </div>
        <div>
          <span>Зона</span>
          <strong>{ZONE_LABELS[booking.zone] || booking.zone}</strong>
        </div>
        <div>
          <span>Гостей</span>
          <strong>{booking.guests}</strong>
        </div>
        {booking.occasion && (
          <div>
            <span>Повод</span>
            <strong>{booking.occasion}</strong>
          </div>
        )}
        <div>
          <span>Уведомление</span>
          <strong className={booking.telegram?.status === 'failed' ? 'is-bad' : ''}>{tgLabel}</strong>
        </div>
      </div>
      {booking.wishes && (
        <div className="admin-booking-wishes">
          <span>Пожелания гостя</span>
          <p>{booking.wishes}</p>
        </div>
      )}
      <div className="admin-booking-note">
        <label>
          <span>Комментарий администратора (виден гостю при проверке статуса)</span>
          <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Например: «Стол № 4 у сцены, ждём к 21:30» или причина отказа" maxLength={500} />
        </label>
      </div>
      <div className="admin-booking-actions">
        {STATUS_FLOW.filter((s) => s !== booking.status).map((s) => (
          <button key={s} type="button" className={`admin-btn admin-btn--sm ${s === 'confirmed' ? 'admin-btn--green' : s === 'pending' ? 'admin-btn--ghost' : 'admin-btn--ghost'}`} onClick={() => update(s)} disabled={Boolean(busy)}>
            {busy === s ? <Loader2 size={14} className="spin" /> : s === 'confirmed' ? <Check size={14} /> : null}
            {s === 'confirmed' ? 'Подтвердить' : s === 'declined' ? 'Отклонить' : s === 'cancelled' ? 'Отменить' : 'Вернуть в ожидание'}
          </button>
        ))}
        <button type="button" className="admin-btn admin-btn--sm admin-btn--danger-ghost" onClick={remove} disabled={Boolean(busy)}>
          {busy === 'delete' ? <Loader2 size={14} className="spin" /> : <Trash2 size={14} />} Удалить
        </button>
      </div>
    </article>
  );
}

function getToken(): string {
  return sessionStorage.getItem(TOKEN_KEY) || '';
}

/* ------------------------------- main app ------------------------------- */

export default function AdminApp() {
  const [token, setToken] = useState<string | null>(() => (typeof window !== 'undefined' ? sessionStorage.getItem(TOKEN_KEY) : null));
  const [checking, setChecking] = useState(Boolean(token));
  const [authMessage, setAuthMessage] = useState('');
  const [tab, setTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(false);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [bookingFilter, setBookingFilter] = useState<'all' | BookingStatus>('all');
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [menu, setMenu] = useState<AdminMenuItem[]>([]);
  const [gallery, setGallery] = useState<AdminGalleryItem[]>([]);
  const [uploads, setUploads] = useState<AdminUpload[]>([]);
  const [settings, setSettings] = useState<AdminSettings | null>(null);

  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showToast = useCallback((type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast((t) => (t && t.text === text ? null : t)), 4200);
  }, []);

  const logout = useCallback((message = '') => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setAuthMessage(message);
    setOverview(null);
    setBookings([]);
  }, []);

  const handleError = useCallback(
    (err: unknown) => {
      if (isAuthError(err)) {
        logout('Сессия истекла. Войдите снова.');
        return;
      }
      showToast('err', err instanceof ApiError ? err.message : 'Произошла ошибка. Попробуйте ещё раз.');
    },
    [logout, showToast],
  );

  const run = useCallback(
    async (fn: () => Promise<void>, okMessage: string) => {
      try {
        await fn();
        showToast('ok', okMessage);
      } catch (err) {
        handleError(err);
        throw err;
      }
    },
    [handleError, showToast],
  );

  const loadAll = useCallback(
    async (t: string) => {
      setLoading(true);
      try {
        const [ov, bk, ev, mn, gl, st, up] = await Promise.all([api.adminOverview(t), api.adminBookings(t), api.adminEvents(t), api.adminMenu(t), api.adminGallery(t), api.adminSettings(t), api.adminUploads(t)]);
        setOverview(ov);
        setBookings(bk.bookings);
        setEvents(ev.events);
        setMenu(mn.menu);
        setGallery(gl.gallery);
        setSettings(st);
        setUploads(up.uploads);
      } catch (err) {
        handleError(err);
      } finally {
        setLoading(false);
      }
    },
    [handleError],
  );

  useEffect(() => {
    if (!token) {
      setChecking(false);
      return;
    }
    let alive = true;
    (async () => {
      try {
        await api.adminMe(token);
        if (alive) await loadAll(token);
      } catch (err) {
        if (alive) {
          if (isAuthError(err)) logout('Сессия истекла. Войдите снова.');
          else showToast('err', 'Не удалось загрузить данные панели.');
        }
      } finally {
        if (alive) setChecking(false);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const onLogin = async (newToken: string) => {
    sessionStorage.setItem(TOKEN_KEY, newToken);
    setAuthMessage('');
    setChecking(true);
    setToken(newToken);
  };

  const refreshOverview = useCallback(async () => {
    if (!token) return;
    try {
      const ov = await api.adminOverview(token);
      setOverview(ov);
    } catch {
      /* тихо игнорируем — данные обновятся при следующем действии */
    }
  }, [token]);

  const refreshUploads = useCallback(async () => {
    if (!token) return;
    try {
      const result = await api.adminUploads(token);
      setUploads(result.uploads);
    } catch {
      /* тихо игнорируем — список обновится при следующем действии */
    }
  }, [token]);

  const filteredBookings = useMemo(() => (bookingFilter === 'all' ? bookings : bookings.filter((b) => b.status === bookingFilter)), [bookings, bookingFilter]);

  const pendingCount = overview?.counts?.pending ?? bookings.filter((b) => b.status === 'pending').length;

  if (checking) {
    return (
      <div className="admin-boot">
        <span className="admin-boot-brand"><img className="admin-logo-wordmark" src="/images/logo-wordmark-silver.webp" alt="7 НЕБО" /></span>
        <p>
          <Loader2 size={16} className="spin" /> Проверяем доступ…
        </p>
      </div>
    );
  }

  if (!token) return <LoginScreen onLogin={onLogin} message={authMessage} />;

  const currentTab = TABS.find((t) => t.id === tab);

  return (
    <div className="admin">
      <aside className="admin-side">
        <a href="/" className="admin-brand" target="_blank" rel="noreferrer">
          <img className="admin-logo-wordmark" src="/images/logo-wordmark-silver.webp" alt="7 НЕБО" /> <small>CMS</small>
        </a>
        <nav className="admin-nav" aria-label="Разделы панели управления">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.id} type="button" className={`admin-nav-btn ${tab === t.id ? 'is-active' : ''}`} onClick={() => setTab(t.id)}>
                <Icon size={18} />
                <span>{t.label}</span>
                {t.id === 'bookings' && pendingCount > 0 && <em>{pendingCount}</em>}
              </button>
            );
          })}
        </nav>
        <div className="admin-side-foot">
          <a href="/" target="_blank" rel="noreferrer" className="admin-side-link">
            <ExternalLink size={15} /> Открыть сайт
          </a>
          <button type="button" className="admin-side-link" onClick={() => logout()}>
            <LogOut size={15} /> Выйти
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-top">
          <div>
            <span className="admin-top-label">Панель управления</span>
            <h1>{currentTab?.label}</h1>
          </div>
          <div className="admin-top-actions">
            <button type="button" className="admin-btn admin-btn--ghost admin-btn--sm" onClick={() => loadAll(token)} disabled={loading}>
              <RefreshCw size={15} className={loading ? 'spin' : ''} /> Обновить
            </button>
            <a href="/" className="admin-btn admin-btn--ghost admin-btn--sm" target="_blank" rel="noreferrer">
              <ExternalLink size={15} /> Сайт
            </a>
          </div>
        </header>

        <div className="admin-content">
          {loading && !overview && (
            <div className="admin-loading">
              <Loader2 size={22} className="spin" /> Загружаем данные…
            </div>
          )}

          {tab === 'overview' && overview && (
            <OverviewTab
              overview={overview}
              onGoBookings={() => setTab('bookings')}
              onGoEvents={() => setTab('events')}
              onGoMenu={() => setTab('menu')}
              onGoSettings={() => setTab('settings')}
            />
          )}

          {tab === 'bookings' && (
            <div className="admin-section">
              <div className="admin-toolbar">
                <div className="admin-filters">
                  {(['all', ...STATUS_FLOW] as const).map((s) => {
                    const count = s === 'all' ? bookings.length : bookings.filter((b) => b.status === s).length;
                    return (
                      <button key={s} type="button" className={`admin-chip ${bookingFilter === s ? 'is-active' : ''}`} onClick={() => setBookingFilter(s)}>
                        {s === 'all' ? 'Все' : STATUS_LABELS[s]} <span>{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {filteredBookings.length === 0 ? (
                <div className="admin-empty">
                  <CalendarDays size={26} />
                  <h3>Заявок пока нет</h3>
                  <p>Когда гость отправит форму на сайте, заявка появится здесь со статусом «Ожидает подтверждения» и придёт уведомление в Telegram (если интеграция настроена).</p>
                </div>
              ) : (
                <div className="admin-bookings">
                  {filteredBookings.map((b) => (
                    <BookingCard
                      key={b.id}
                      booking={b}
                      run={run}
                      onUpdated={(nb) => {
                        setBookings((prev) => prev.map((x) => (x.id === nb.id ? nb : x)));
                        refreshOverview();
                      }}
                      onDeleted={(id) => {
                        setBookings((prev) => prev.filter((x) => x.id !== id));
                        refreshOverview();
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'events' && (
            <EventsTab
              events={events}
              setEvents={setEvents}
              run={run}
              refreshOverview={refreshOverview}
              uploads={uploads}
              onUploaded={refreshUploads}
              showToast={showToast}
              handleError={handleError}
            />
          )}

          {tab === 'menu' && (
            <MenuTab
              menu={menu}
              setMenu={setMenu}
              run={run}
              refreshOverview={refreshOverview}
              uploads={uploads}
              onUploaded={refreshUploads}
              showToast={showToast}
              handleError={handleError}
            />
          )}

          {tab === 'gallery' && (
            <GalleryTab
              gallery={gallery}
              setGallery={setGallery}
              run={run}
              refreshOverview={refreshOverview}
              uploads={uploads}
              onUploaded={refreshUploads}
              showToast={showToast}
              handleError={handleError}
              uploadsEnabled={overview?.uploadsEnabled ?? true}
            />
          )}

          {tab === 'settings' && settings && (
            <SettingsTab
              settings={settings}
              setSettings={setSettings}
              run={run}
              showToast={showToast}
              handleError={handleError}
              refreshOverview={refreshOverview}
            />
          )}
        </div>
      </div>

      {toast && (
        <div className={`admin-toast admin-toast--${toast.type}`} role="status">
          {toast.type === 'ok' ? <Check size={16} /> : <ShieldAlert size={16} />}
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Скрыть уведомление">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------- overview ------------------------------- */

function OverviewTab({ overview, onGoBookings, onGoEvents, onGoMenu, onGoSettings }: { overview: AdminOverview; onGoBookings: () => void; onGoEvents: () => void; onGoMenu: () => void; onGoSettings: () => void }) {
  const c = overview.counts;
  return (
    <div className="admin-section">
      {overview.usingDefaultPassword && (
        <div className="admin-alert admin-alert--warn">
          <ShieldAlert size={17} /> Используется пароль администратора по умолчанию. Задайте переменную <code>ADMIN_PASSWORD</code> в файле <code>.env</code> и перезапустите сервер.
        </div>
      )}
      {!overview.telegramConfigured && (
        <div className="admin-alert admin-alert--info">
          <Bot size={17} /> Telegram-уведомления не настроены: заявки сохраняются в панели, но не приходят в мессенджер.{' '}
          <button type="button" className="admin-inline-link" onClick={onGoSettings}>
            Настроить →
          </button>
        </div>
      )}

      <div className="admin-stats">
        <button type="button" className="admin-stat admin-stat--accent" onClick={onGoBookings}>
          <span>Ожидают подтверждения</span>
          <strong>{c.pending || 0}</strong>
          <small>Проверьте детали и подтвердите бронь</small>
        </button>
        <button type="button" className="admin-stat" onClick={onGoBookings}>
          <span>Подтверждено</span>
          <strong>{c.confirmed || 0}</strong>
          <small>Из {overview.totalBookings} заявок всего</small>
        </button>
        <button type="button" className="admin-stat" onClick={onGoEvents}>
          <span>События в афише</span>
          <strong>{overview.publishedEvents}</strong>
          <small>Опубликовано из {overview.events}</small>
        </button>
        <button type="button" className="admin-stat" onClick={onGoMenu}>
          <span>Позиции меню</span>
          <strong>{overview.menu}</strong>
          <small>Кухня, бар, кальяны</small>
        </button>
        <button type="button" className="admin-stat" onClick={onGoSettings}>
          <span>Telegram</span>
          <strong className={overview.telegramConfigured ? 'is-ok' : 'is-warn'}>{overview.telegramConfigured ? 'Активен' : 'Выкл.'}</strong>
          <small>{overview.gallery} медиа в галерее</small>
        </button>
      </div>

      <div className="admin-panel">
        <div className="admin-panel-head">
          <h2>Последние заявки</h2>
          <button type="button" className="admin-inline-link" onClick={onGoBookings}>
            Все заявки →
          </button>
        </div>
        {overview.recentBookings.length === 0 ? (
          <div className="admin-empty admin-empty--sm">
            <CalendarDays size={24} />
            <h3>Заявок пока нет</h3>
            <p>Первая заявка с сайта появится здесь. Проверьте форму бронирования на сайте: она сохраняет заявки со статусом «Ожидает подтверждения».</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Заявка</th>
                  <th>Гость</th>
                  <th>Дата и время</th>
                  <th>Формат / зона</th>
                  <th>Гостей</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                {overview.recentBookings.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <strong>{b.id}</strong>
                      <small>{formatDateTime(b.createdAt)}</small>
                    </td>
                    <td>
                      <strong>{b.name}</strong>
                      <small>{b.contact}</small>
                    </td>
                    <td>
                      {formatDateRu(b.date)} · {b.time}
                    </td>
                    <td>
                      {FORMAT_SHORT[b.format]}
                      <small>{ZONE_LABELS[b.zone]}</small>
                    </td>
                    <td>{b.guests}</td>
                    <td>
                      <StatusPill status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="admin-quick">
        <button type="button" className="admin-quick-card" onClick={onGoEvents}>
          <CalendarDays size={20} />
          <div>
            <strong>Добавить событие в афишу</strong>
            <span>Премьера, специальный вечер, шоу-событие с датой и постером</span>
          </div>
          <ChevronRight size={18} />
        </button>
        <button type="button" className="admin-quick-card" onClick={onGoMenu}>
          <UtensilsCrossed size={20} />
          <div>
            <strong>Заполнить меню</strong>
            <span>Позиции кухни, бара и кальянного меню появятся на сайте автоматически</span>
          </div>
          <ChevronRight size={18} />
        </button>
        <button type="button" className="admin-quick-card" onClick={onGoSettings}>
          <BarChart3 size={20} />
          <div>
            <strong>Аналитика и Telegram</strong>
            <span>Подключите уведомления и счётчики Яндекс.Метрики / GA4</span>
          </div>
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------- events tab ------------------------------- */

interface EventFormState {
  title: string;
  date: string;
  dateLabel: string;
  time: string;
  category: AdminEvent['category'];
  format: BookingFormat;
  description: string;
  image: string;
  video: string;
  order: number;
  published: boolean;
}

const EMPTY_EVENT: EventFormState = {
  title: '',
  date: '',
  dateLabel: '',
  time: '22:00+',
  category: 'show',
  format: 'show',
  description: '',
  image: '/images/showgirls-floor.webp',
  video: '',
  order: 10,
  published: true,
};

function EventsTab({ events, setEvents, run, refreshOverview, uploads, onUploaded, showToast, handleError }: { events: AdminEvent[]; setEvents: Dispatch<SetStateAction<AdminEvent[]>>; run: (fn: () => Promise<void>, ok: string) => Promise<void>; refreshOverview: () => void } & MediaTabProps) {
  const [editing, setEditing] = useState<AdminEvent | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<EventFormState>(EMPTY_EVENT);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setForm({ ...EMPTY_EVENT, order: (events.reduce((m, e) => Math.max(m, e.order || 0), 0) || 0) + 1 });
    setEditing(null);
    setCreating(true);
  };
  const openEdit = (ev: AdminEvent) => {
    setForm({ title: ev.title, date: ev.date || '', dateLabel: ev.dateLabel || '', time: ev.time, category: ev.category, format: ev.format, description: ev.description || '', image: ev.image || '/images/showgirls-floor.webp', video: ev.video || '', order: ev.order ?? 10, published: Boolean(ev.published) });
    setEditing(ev);
    setCreating(true);
  };
  const close = () => {
    setCreating(false);
    setEditing(null);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      date: form.date,
      dateLabel: form.date.trim() ? form.dateLabel.trim() || '' : form.dateLabel.trim(),
      time: form.time.trim(),
      category: form.category,
      format: form.format,
      description: form.description.trim(),
      image: form.image.trim(),
      video: form.video.trim(),
      order: Number(form.order) || 0,
      published: form.published,
    };
    try {
      await run(async () => {
        if (editing) {
          const res = await api.adminUpdateEvent(getToken(), editing.id, payload);
          setEvents((prev) => prev.map((x) => (x.id === res.event.id ? res.event : x)));
        } else {
          const res = await api.adminCreateEvent(getToken(), payload);
          setEvents((prev) => [...prev, res.event].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
        }
        refreshOverview();
        close();
      }, editing ? 'Событие обновлено' : 'Событие добавлено в афишу');
    } catch {
      /* ошибка уже показана */
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (ev: AdminEvent) => {
    try {
      await run(async () => {
        const res = await api.adminUpdateEvent(getToken(), ev.id, { published: !ev.published });
        setEvents((prev) => prev.map((x) => (x.id === ev.id ? res.event : x)));
        refreshOverview();
      }, ev.published ? 'Событие скрыто с сайта' : 'Событие опубликовано');
    } catch {
      /* noop */
    }
  };

  const remove = async (ev: AdminEvent) => {
    if (!window.confirm(`Удалить событие «${ev.title}»?`)) return;
    try {
      await run(async () => {
        await api.adminDeleteEvent(getToken(), ev.id);
        setEvents((prev) => prev.filter((x) => x.id !== ev.id));
        refreshOverview();
      }, 'Событие удалено');
    } catch {
      /* noop */
    }
  };

  return (
    <div className="admin-section">
      <div className="admin-toolbar">
        <p className="admin-toolbar-text">Афиша на сайте: форматы вечера и специальные события. Для события можно загрузить постер и видео MP4 — оно воспроизведётся в карточке афиши вместо статичной картинки.</p>
        <button type="button" className="admin-btn admin-btn--silver" onClick={openCreate}>
          <Plus size={16} /> Добавить событие
        </button>
      </div>

      <div className="admin-cards">
        {events.map((ev) => (
          <article className={`admin-card ${!ev.published ? 'is-hidden' : ''}`} key={ev.id}>
            <div className="admin-card-media">
              {ev.video ? (
                <video
                  src={ev.video}
                  poster={ev.image}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  onMouseEnter={(e) => void e.currentTarget.play().catch(() => undefined)}
                  onMouseLeave={(e) => {
                    e.currentTarget.pause();
                    e.currentTarget.currentTime = 0;
                  }}
                />
              ) : (
                <img src={ev.image} alt="" loading="lazy" />
              )}
              {ev.video && <span className="admin-media-type">Видео</span>}
              {!ev.published && <span className="admin-card-draft">Черновик</span>}
            </div>
            <div className="admin-card-body">
              <div className="admin-card-tags">
                <span className="admin-tag">{CATEGORY_LABELS[ev.category] || ev.category}</span>
                <span className="admin-tag admin-tag--ghost">{FORMAT_SHORT[ev.format] || ev.format}</span>
                <span className="admin-tag admin-tag--ghost">#{ev.order}</span>
              </div>
              <h3>{ev.title}</h3>
              <p className="admin-card-when">
                <Clock size={14} /> {ev.date ? formatDateRu(ev.date) : ev.dateLabel} · {ev.time}
              </p>
              <p className="admin-card-desc">{ev.description}</p>
              <div className="admin-card-actions">
                <button type="button" className="admin-btn admin-btn--sm admin-btn--ghost" onClick={() => togglePublished(ev)}>
                  <Eye size={14} /> {ev.published ? 'Скрыть' : 'Опубликовать'}
                </button>
                <button type="button" className="admin-btn admin-btn--sm admin-btn--ghost" onClick={() => openEdit(ev)}>
                  <Pencil size={14} /> Изменить
                </button>
                <button type="button" className="admin-btn admin-btn--sm admin-btn--danger-ghost" onClick={() => remove(ev)}>
                  <Trash2 size={14} /> Удалить
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {creating && (
        <AdminDialog title={editing ? 'Редактировать событие' : 'Новое событие в афише'} onClose={close} wide>
          <form className="admin-form" onSubmit={save}>
            <div className="admin-form-row">
              <label className="admin-field admin-field--full">
                <span>Название *</span>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Например: Премьера кабаре-шоу «Новая ночь»" required maxLength={120} />
              </label>
            </div>
            <div className="admin-form-row">
              <label className="admin-field">
                <span>Дата события (необязательно)</span>
                <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                <small>Если дата не указана, на посте показывается подпись ниже (например, «Ежедневно»).</small>
              </label>
              <label className="admin-field">
                <span>Подпись даты *</span>
                <input value={form.dateLabel} onChange={(e) => setForm({ ...form, dateLabel: e.target.value })} placeholder="Ежедневно / Каждый выходной / 20 декабря" maxLength={60} />
              </label>
            </div>
            <div className="admin-form-row">
              <label className="admin-field">
                <span>Время *</span>
                <input value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} placeholder="22:00+" maxLength={40} required />
              </label>
              <label className="admin-field">
                <span>Категория *</span>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as AdminEvent['category'] })}>
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                <span>Формат для брони *</span>
                <select value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value as BookingFormat })}>
                  {Object.entries(FORMAT_SHORT).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="admin-form-row">
              <label className="admin-field admin-field--full">
                <span>Описание *</span>
                <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Что ждёт гостей: программа, артисты, атмосфера. Без неподтверждённых фактов и цен." maxLength={800} />
                <small>{form.description.length} / 800</small>
              </label>
            </div>
            <div className="admin-form-row">
              <MediaUploadField
                id="admin-images"
                label="Постер события *"
                value={form.image}
                onChange={(image) => setForm({ ...form, image })}
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                placeholder="/images/showgirls-floor.webp"
                hint="Загрузите файл (JPG, PNG, WebP, GIF, AVIF — до 15 МБ) или выберите готовый из списка."
                uploads={uploads}
                onUploaded={onUploaded}
                showToast={showToast}
                handleError={handleError}
                required
              />
              <label className="admin-field admin-field--narrow">
                <span>Порядок</span>
                <input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} min={0} max={999} />
              </label>
            </div>
            <div className="admin-form-row">
              <MediaUploadField
                id="admin-event-videos"
                label="Видео события (необязательно)"
                value={form.video}
                onChange={(video) => setForm({ ...form, video })}
                accept="video/mp4,video/webm,video/quicktime"
                placeholder="/uploads/media-....mp4 или https://..."
                hint="MP4, WebM или MOV до 200 МБ. Видео заменит постер в афише; без видео остаётся изображение."
                uploads={uploads}
                onUploaded={onUploaded}
                showToast={showToast}
                handleError={handleError}
              />
            </div>
            <label className="admin-check">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
              <span>Опубликовать на сайте</span>
            </label>
            <div className="admin-form-actions">
              <button type="button" className="admin-btn admin-btn--ghost" onClick={close} disabled={saving}>
                Отмена
              </button>
              <button type="submit" className="admin-btn admin-btn--silver" disabled={saving}>
                {saving ? <Loader2 size={15} className="spin" /> : <Check size={15} />} {editing ? 'Сохранить изменения' : 'Добавить событие'}
              </button>
            </div>
          </form>
        </AdminDialog>
      )}
    </div>
  );
}

/* ------------------------------- menu tab ------------------------------- */

interface MenuFormState {
  category: MenuItem['category'];
  section: string;
  name: string;
  description: string;
  price: string;
  image: string;
  isNew: boolean;
  order: number;
  published: boolean;
}

const EMPTY_MENU: MenuFormState = { category: 'kitchen', section: '', name: '', description: '', price: '', image: '', isNew: false, order: 10, published: true };

function MenuTab({
  menu,
  setMenu,
  run,
  refreshOverview,
  uploads,
  onUploaded,
  showToast,
  handleError,
}: {
  menu: AdminMenuItem[];
  setMenu: Dispatch<SetStateAction<AdminMenuItem[]>>;
  run: (fn: () => Promise<void>, ok: string) => Promise<void>;
  refreshOverview: () => void;
  uploads: AdminUpload[];
  onUploaded: () => void;
  showToast: (type: 'ok' | 'err', text: string) => void;
  handleError: (err: unknown) => void;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminMenuItem | null>(null);
  const [form, setForm] = useState<MenuFormState>(EMPTY_MENU);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setForm({ ...EMPTY_MENU, order: (menu.reduce((m, e) => Math.max(m, e.order || 0), 0) || 0) + 1 });
    setEditing(null);
    setOpen(true);
  };
  const openEdit = (item: AdminMenuItem) => {
    setForm({ category: item.category, section: item.section || '', name: item.name, description: item.description || '', price: item.price || '', image: item.image || '', isNew: Boolean(item.isNew), order: item.order ?? 10, published: Boolean(item.published) });
    setEditing(item);
    setOpen(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const payload = { category: form.category, section: form.section.trim(), name: form.name.trim(), description: form.description.trim(), price: form.price.trim(), image: form.image.trim(), isNew: form.isNew, order: Number(form.order) || 0, published: form.published };
    try {
      await run(async () => {
        if (editing) {
          const res = await api.adminUpdateMenuItem(getToken(), editing.id, payload);
          setMenu((prev) => prev.map((x) => (x.id === res.item.id ? res.item : x)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
        } else {
          const res = await api.adminCreateMenuItem(getToken(), payload);
          setMenu((prev) => [...prev, res.item].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
        }
        refreshOverview();
        setOpen(false);
      }, editing ? 'Позиция обновлена' : 'Позиция добавлена в меню');
    } catch {
      /* noop */
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: AdminMenuItem) => {
    if (!window.confirm(`Удалить позицию «${item.name}»?`)) return;
    try {
      await run(async () => {
        await api.adminDeleteMenuItem(getToken(), item.id);
        setMenu((prev) => prev.filter((x) => x.id !== item.id));
        refreshOverview();
      }, 'Позиция удалена');
    } catch {
      /* noop */
    }
  };

  const toggle = async (item: AdminMenuItem) => {
    try {
      await run(async () => {
        const res = await api.adminUpdateMenuItem(getToken(), item.id, { published: !item.published });
        setMenu((prev) => prev.map((x) => (x.id === item.id ? res.item : x)));
        refreshOverview();
      }, item.published ? 'Позиция скрыта' : 'Позиция опубликована');
    } catch {
      /* noop */
    }
  };

  return (
    <div className="admin-section">
      <div className="admin-toolbar">
        <p className="admin-toolbar-text">
          Меню на сайте изначально не заполнено — мы не публикуем неподтверждённые блюда и цены. Добавьте реальные позиции: они появятся на странице «Меню» (/menu). Отметьте позицию галочкой «Новинка» — она попадёт в блок «Новинки меню» на главной. Пока новинок нет, на сайте показывается аккуратная заглушка.
        </p>
        <button type="button" className="admin-btn admin-btn--silver" onClick={openCreate}>
          <Plus size={16} /> Добавить позицию
        </button>
      </div>

      {menu.length === 0 ? (
        <div className="admin-empty">
          <UtensilsCrossed size={26} />
          <h3>Меню пока не заполнено</h3>
          <p>Добавьте позиции кухни, авторского бара и кальянного меню. Названия, описания и цены — только подтверждённые клубом.</p>
          <button type="button" className="admin-btn admin-btn--silver" onClick={openCreate}>
            <Plus size={16} /> Добавить первую позицию
          </button>
        </div>
      ) : (
        <div className="admin-table-wrap admin-panel">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Фото</th>
                <th>Раздел</th>
                <th>Название</th>
                <th>Описание</th>
                <th>Цена</th>
                <th>Порядок</th>
                <th>Статус</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {menu.map((item) => (
                <tr key={item.id}>
                  <td>
                    {item.image ? (
                      <img className="admin-thumb" src={item.image} alt="" loading="lazy" />
                    ) : (
                      <span className="admin-thumb admin-thumb--empty" aria-hidden="true" />
                    )}
                  </td>
                  <td>
                    <span className="admin-tag">{MENU_CAT_LABELS[item.category]}</span>
                  </td>
                  <td>
                    <strong>{item.name}</strong>
                    {item.isNew && <span className="admin-flag admin-flag--new">Новинка</span>}
                  </td>
                  <td className="admin-td-desc">{item.description || '—'}</td>
                  <td>{item.price || '—'}</td>
                  <td>{item.order}</td>
                  <td>{item.published ? <span className="admin-flag admin-flag--ok">На сайте</span> : <span className="admin-flag">Скрыто</span>}</td>
                  <td>
                    <div className="admin-row-actions">
                      <button type="button" className="admin-icon-btn" title="Изменить" onClick={() => openEdit(item)}>
                        <Pencil size={15} />
                      </button>
                      <button type="button" className="admin-icon-btn" title={item.published ? 'Скрыть' : 'Опубликовать'} onClick={() => toggle(item)}>
                        <Eye size={15} />
                      </button>
                      <button type="button" className="admin-icon-btn admin-icon-btn--danger" title="Удалить" onClick={() => remove(item)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {open && (
        <AdminDialog title={editing ? 'Редактировать позицию' : 'Новая позиция меню'} onClose={() => setOpen(false)}>
          <form className="admin-form" onSubmit={save}>
            <div className="admin-form-row">
              <label className="admin-field">
                <span>Раздел *</span>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as MenuItem['category'] })}>
                  {Object.entries(MENU_CAT_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                <span>Цена</span>
                <input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="Например: 690 ₽" maxLength={40} />
              </label>
            </div>
            <label className="admin-field">
              <span>Подраздел</span>
              <input value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} placeholder="Например: Брускетты, Салаты, Супы" maxLength={80} />
            </label>
            <label className="admin-field">
              <span>Название *</span>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Название позиции" required maxLength={120} />
            </label>
            <label className="admin-field">
              <span>Описание</span>
              <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Состав, подача, особенности" maxLength={400} />
            </label>
            <MediaUploadField
              id="admin-menu-images"
              label="Фото блюда или напитка (необязательно)"
              value={form.image}
              onChange={(image) => setForm({ ...form, image })}
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              placeholder="/images/lounge.webp или https://..."
              hint="JPG, PNG, WebP, GIF или AVIF до 15 МБ. Фото появится в карточке позиции на странице «Меню» и рядом с позицией в блоке на главной. Без фото позиция показывается текстом."
              uploads={uploads}
              onUploaded={onUploaded}
              showToast={showToast}
              handleError={handleError}
            />
            <div className="admin-form-row">
              <label className="admin-field admin-field--narrow">
                <span>Порядок</span>
                <input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} min={0} max={999} />
              </label>
              <label className="admin-check admin-check--inline">
                <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
                <span>Показывать на сайте</span>
              </label>
            </div>
            <label className="admin-check">
              <input type="checkbox" checked={form.isNew} onChange={(e) => setForm({ ...form, isNew: e.target.checked })} />
              <span>Новинка — показывать в блоке «Новинки меню» на главной</span>
            </label>
            <div className="admin-form-actions">
              <button type="button" className="admin-btn admin-btn--ghost" onClick={() => setOpen(false)} disabled={saving}>
                Отмена
              </button>
              <button type="submit" className="admin-btn admin-btn--silver" disabled={saving}>
                {saving ? <Loader2 size={15} className="spin" /> : <Check size={15} />} Сохранить
              </button>
            </div>
          </form>
        </AdminDialog>
      )}
    </div>
  );
}

/* ------------------------------- gallery tab ------------------------------- */

interface GalleryFormState {
  type: GalleryItem['type'];
  url: string;
  poster: string;
  caption: string;
  category: GalleryItem['category'];
  order: number;
  published: boolean;
}

const EMPTY_GALLERY: GalleryFormState = { type: 'photo', url: '', poster: '', caption: '', category: 'interior', order: 10, published: true };

function GalleryTab({ gallery, setGallery, run, refreshOverview, uploads, onUploaded, showToast, handleError, uploadsEnabled }: { gallery: AdminGalleryItem[]; setGallery: Dispatch<SetStateAction<AdminGalleryItem[]>>; run: (fn: () => Promise<void>, ok: string) => Promise<void>; refreshOverview: () => void; uploadsEnabled: boolean } & MediaTabProps) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminGalleryItem | null>(null);
  const [form, setForm] = useState<GalleryFormState>(EMPTY_GALLERY);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setForm({ ...EMPTY_GALLERY, order: (gallery.reduce((m, e) => Math.max(m, e.order || 0), 0) || 0) + 1 });
    setEditing(null);
    setOpen(true);
  };
  const openEdit = (item: AdminGalleryItem) => {
    setForm({ type: item.type, url: item.url, poster: item.poster || '', caption: item.caption || '', category: item.category, order: item.order ?? 10, published: Boolean(item.published) });
    setEditing(item);
    setOpen(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const payload = { type: form.type, url: form.url.trim(), poster: form.type === 'video' ? form.poster.trim() : '', caption: form.caption.trim(), category: form.category, order: Number(form.order) || 0, published: form.published };
    try {
      await run(async () => {
        if (editing) {
          const res = await api.adminUpdateGalleryItem(getToken(), editing.id, payload);
          setGallery((prev) => prev.map((x) => (x.id === res.item.id ? res.item : x)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
        } else {
          const res = await api.adminCreateGalleryItem(getToken(), payload);
          setGallery((prev) => [...prev, res.item].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
        }
        refreshOverview();
        setOpen(false);
      }, editing ? 'Медиа обновлено' : 'Медиа добавлено в галерею');
    } catch {
      /* noop */
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: AdminGalleryItem) => {
    if (!window.confirm('Удалить этот элемент галереи?')) return;
    try {
      await run(async () => {
        await api.adminDeleteGalleryItem(getToken(), item.id);
        setGallery((prev) => prev.filter((x) => x.id !== item.id));
        refreshOverview();
      }, 'Элемент галереи удалён');
    } catch {
      /* noop */
    }
  };

  const toggle = async (item: AdminGalleryItem) => {
    try {
      await run(async () => {
        const res = await api.adminUpdateGalleryItem(getToken(), item.id, { published: !item.published });
        setGallery((prev) => prev.map((x) => (x.id === item.id ? res.item : x)));
        refreshOverview();
      }, item.published ? 'Медиа скрыто' : 'Медиа опубликовано');
    } catch {
      /* noop */
    }
  };

  return (
    <div className="admin-section">
      <div className="admin-toolbar">
        <p className="admin-toolbar-text">
          Загружайте фото и видео прямо в форме: файлы сохраняются на сервере и получают постоянную ссылку, которая работает на любом домене. Также можно указать внешнюю ссылку на MP4 / WebM / MOV и постер.
        </p>
        <button type="button" className="admin-btn admin-btn--silver" onClick={openCreate}>
          <Plus size={16} /> Добавить медиа
        </button>
      </div>

      {!uploadsEnabled && (
        <div className="admin-alert admin-alert--warn">
          <ShieldAlert size={17} /> Загрузка файлов недоступна: на serverless-хостинге нужна внешняя файловая система. Добавьте переменные SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY в окружение Vercel либо разместите API на Node/VPS с постоянным диском.
        </div>
      )}

      <div className="admin-gallery-grid">
        {gallery.map((item) => (
          <article className={`admin-media ${!item.published ? 'is-hidden' : ''}`} key={item.id}>
            <div className="admin-media-preview">
              {item.type === 'video' ? (
                item.poster ? (
                  <img src={item.poster} alt="" loading="lazy" />
                ) : (
                  <div className="admin-media-video">Видео</div>
                )
              ) : (
                <img src={item.url} alt="" loading="lazy" />
              )}
              <span className="admin-media-type">{item.type === 'video' ? 'Видео' : 'Фото'}</span>
              {!item.published && <span className="admin-card-draft">Скрыто</span>}
            </div>
            <div className="admin-media-body">
              <div className="admin-card-tags">
                <span className="admin-tag">{GALLERY_CAT_LABELS[item.category] || item.category}</span>
                <span className="admin-tag admin-tag--ghost">#{item.order}</span>
              </div>
              <p>{item.caption || 'Без подписи'}</p>
              <div className="admin-card-actions">
                <button type="button" className="admin-icon-btn" title={item.published ? 'Скрыть' : 'Опубликовать'} onClick={() => toggle(item)}>
                  <Eye size={15} />
                </button>
                <button type="button" className="admin-icon-btn" title="Изменить" onClick={() => openEdit(item)}>
                  <Pencil size={15} />
                </button>
                <button type="button" className="admin-icon-btn admin-icon-btn--danger" title="Удалить" onClick={() => remove(item)}>
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {open && (
        <AdminDialog title={editing ? 'Редактировать медиа' : 'Новое медиа в галерее'} onClose={() => setOpen(false)}>
          <form className="admin-form" onSubmit={save}>
            <div className="admin-form-row">
              <label className="admin-field">
                <span>Тип *</span>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as GalleryItem['type'] })}>
                  <option value="photo">Фото</option>
                  <option value="video">Видео</option>
                </select>
              </label>
              <label className="admin-field">
                <span>Категория *</span>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as GalleryItem['category'] })}>
                  {Object.entries(GALLERY_CAT_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <MediaUploadField
              id={form.type === 'video' ? 'admin-gallery-videos' : 'admin-gallery-images'}
              label={form.type === 'video' ? 'Видео (MP4 / WebM / MOV) *' : 'Фото *'}
              value={form.url}
              onChange={(url) => setForm({ ...form, url })}
              accept={form.type === 'video' ? 'video/mp4,video/webm,video/quicktime' : 'image/jpeg,image/png,image/webp,image/gif,image/avif'}
              placeholder={form.type === 'video' ? 'https://cdn.example.com/show.mp4' : '/images/lounge.webp'}
              hint={form.type === 'video' ? 'Загрузите видео до 200 МБ или укажите прямую ссылку на MP4/WebM/MOV.' : 'Загрузите фото до 15 МБ или выберите готовое из списка.'}
              uploads={uploads}
              onUploaded={onUploaded}
              showToast={showToast}
              handleError={handleError}
              required
            />
            {form.type === 'video' && (
              <MediaUploadField
                id="admin-gallery-posters"
                label="Постер видео (необязательно)"
                value={form.poster}
                onChange={(poster) => setForm({ ...form, poster })}
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                placeholder="/images/showgirls-floor.webp"
                hint="Первый кадр видео. Если не задан, галерея покажет заглушку."
                uploads={uploads}
                onUploaded={onUploaded}
                showToast={showToast}
                handleError={handleError}
              />
            )}
            <label className="admin-field">
              <span>Подпись</span>
              <input value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} placeholder="Например: Лаунж-зона: бархат и мягкий свет" maxLength={200} />
            </label>
            <div className="admin-form-row">
              <label className="admin-field admin-field--narrow">
                <span>Порядок</span>
                <input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} min={0} max={999} />
              </label>
              <label className="admin-check admin-check--inline">
                <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
                <span>Показывать на сайте</span>
              </label>
            </div>
            <div className="admin-form-actions">
              <button type="button" className="admin-btn admin-btn--ghost" onClick={() => setOpen(false)} disabled={saving}>
                Отмена
              </button>
              <button type="submit" className="admin-btn admin-btn--silver" disabled={saving}>
                {saving ? <Loader2 size={15} className="spin" /> : <Check size={15} />} Сохранить
              </button>
            </div>
          </form>
        </AdminDialog>
      )}
    </div>
  );
}

/* ------------------------------- settings tab ------------------------------- */

function SettingsTab({ settings, setSettings, run, showToast, handleError, refreshOverview }: { settings: AdminSettings; setSettings: Dispatch<SetStateAction<AdminSettings | null>>; run: (fn: () => Promise<void>, ok: string) => Promise<void>; showToast: (type: 'ok' | 'err', text: string) => void; handleError: (err: unknown) => void; refreshOverview: () => void }) {
  const [tokenInput, setTokenInput] = useState('');
  const [chatId, setChatId] = useState(settings.telegram.chatId || '');
  const [ym, setYm] = useState(settings.analytics.yandexMetrikaId || '');
  const [ga, setGa] = useState(settings.analytics.googleAnalyticsId || '');
  const [savingTg, setSavingTg] = useState(false);
  const [testing, setTesting] = useState(false);
  const [savingAnalytics, setSavingAnalytics] = useState(false);

  const saveTelegram = async (e: FormEvent) => {
    e.preventDefault();
    if (savingTg) return;
    setSavingTg(true);
    try {
      await run(async () => {
        await api.adminUpdateSettings(getToken(), { telegram: { ...(tokenInput.trim() ? { botToken: tokenInput.trim() } : {}), chatId: chatId.trim() } });
        const fresh = await api.adminSettings(getToken());
        setSettings(fresh);
        setTokenInput('');
        refreshOverview();
      }, 'Настройки Telegram сохранены');
    } catch {
      /* noop */
    } finally {
      setSavingTg(false);
    }
  };

  const clearToken = async () => {
    if (!window.confirm('Очистить токен бота, сохранённый в CMS? Если задан TELEGRAM_BOT_TOKEN в .env, он продолжит использоваться.')) return;
    setSavingTg(true);
    try {
      await run(async () => {
        await api.adminUpdateSettings(getToken(), { telegram: { clearToken: true } });
        const fresh = await api.adminSettings(getToken());
        setSettings(fresh);
        refreshOverview();
      }, 'Токен бота очищен');
    } catch {
      /* noop */
    } finally {
      setSavingTg(false);
    }
  };

  const testTelegram = async () => {
    if (testing) return;
    setTesting(true);
    try {
      const res = await api.adminTestTelegram(getToken());
      showToast('ok', res.message);
    } catch (err) {
      handleError(err);
    } finally {
      setTesting(false);
    }
  };

  const saveAnalytics = async (e: FormEvent) => {
    e.preventDefault();
    if (savingAnalytics) return;
    setSavingAnalytics(true);
    try {
      await run(async () => {
        await api.adminUpdateSettings(getToken(), { analytics: { yandexMetrikaId: ym.trim(), googleAnalyticsId: ga.trim() } });
        const fresh = await api.adminSettings(getToken());
        setSettings(fresh);
      }, 'Настройки аналитики сохранены');
    } catch {
      /* noop */
    } finally {
      setSavingAnalytics(false);
    }
  };

  return (
    <div className="admin-section admin-settings">
      <div className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <h2>
              <Bot size={19} /> Telegram-уведомления
            </h2>
            <p>Каждая новая заявка с сайта отправляется в Telegram-бот. Если бот не настроен, заявка всё равно сохраняется в панели.</p>
          </div>
          <span className={`admin-flag ${settings.telegram.configured ? 'admin-flag--ok' : 'admin-flag--warn'}`}>{settings.telegram.configured ? 'Подключено' : 'Не настроено'}</span>
        </div>

        <form className="admin-form" onSubmit={saveTelegram}>
          <div className="admin-form-row">
            <label className="admin-field">
              <span>Токен бота</span>
              <input type="password" value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder={settings.telegram.hasToken ? `Сохранён: ${settings.telegram.tokenMasked} (${settings.telegram.tokenSource === 'env' ? 'из .env' : 'в CMS'}). Новый токен заменит его` : '123456789:AA…'} autoComplete="off" />
              <small>
                Получите у <strong>@BotFather</strong> командой <code>/newbot</code>. Токен хранится на сервере и не передаётся на фронтенд.
              </small>
            </label>
            <label className="admin-field">
              <span>Chat ID получателя</span>
              <input value={chatId} onChange={(e) => setChatId(e.target.value)} placeholder="Например: -1001234567890 или 123456789" />
              <small>
                Напишите боту любое сообщение и узнайте ID через <strong>@userinfobot</strong>, либо добавьте бота в группу администраторов и укажите ID группы.
              </small>
            </label>
          </div>
          <div className="admin-form-actions admin-form-actions--between">
            <div className="admin-form-actions">
              {settings.telegram.tokenSource === 'cms' && (
                <button type="button" className="admin-btn admin-btn--danger-ghost" onClick={clearToken} disabled={savingTg}>
                  Очистить токен в CMS
                </button>
              )}
              <button type="button" className="admin-btn admin-btn--ghost" onClick={testTelegram} disabled={testing || !settings.telegram.configured}>
                {testing ? <Loader2 size={15} className="spin" /> : <Send size={15} />} Отправить тест
              </button>
            </div>
            <button type="submit" className="admin-btn admin-btn--silver" disabled={savingTg}>
              {savingTg ? <Loader2 size={15} className="spin" /> : <Check size={15} />} Сохранить Telegram
            </button>
          </div>
          {!settings.telegram.configured && <p className="admin-hint">Кнопка «Отправить тест» станет активной после сохранения токена и chat_id. Также можно задать переменные TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID в файле .env.</p>}
        </form>
      </div>

      <div className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <h2>
              <BarChart3 size={19} /> Аналитика
            </h2>
            <p>Счётчики подключаются только при заполненных ID. События: открытие формы, выбор формата, отправка заявки, открытие галереи, клики по CTA.</p>
          </div>
        </div>
        <form className="admin-form" onSubmit={saveAnalytics}>
          <div className="admin-form-row">
            <label className="admin-field">
              <span>Яндекс.Метрика — номер счётчика</span>
              <input value={ym} onChange={(e) => setYm(e.target.value.replace(/\D/g, ''))} placeholder="Например: 12345678" inputMode="numeric" maxLength={12} />
              <small>Только цифры. После сохранения на сайте подключится tag.js и цели reachGoal.</small>
            </label>
            <label className="admin-field">
              <span>Google Analytics 4 — Measurement ID</span>
              <input value={ga} onChange={(e) => setGa(e.target.value)} placeholder="G-XXXXXXXXXX" maxLength={30} />
              <small>Формат G-XXXXXXXXXX. События отправляются через gtag('event').</small>
            </label>
          </div>
          <div className="admin-form-actions">
            <button type="submit" className="admin-btn admin-btn--silver" disabled={savingAnalytics}>
              {savingAnalytics ? <Loader2 size={15} className="spin" /> : <Check size={15} />} Сохранить аналитику
            </button>
          </div>
        </form>
      </div>

      <div className="admin-panel admin-panel--muted">
        <h2>
          <Settings size={19} /> Как это работает
        </h2>
        <ul className="admin-help-list">
          <li>Заявка с сайта сохраняется со статусом «Ожидает подтверждения». Бронирование считается подтверждённым только после того, как администратор нажмёт «Подтвердить».</li>
          <li>Гость может проверить статус по номеру заявки и контакту в форме бронирования — комментарий администратора тоже отображается.</li>
          <li>Афиша, меню и галерея обновляются на сайте сразу после сохранения. Черновики скрыты от посетителей.</li>
          <li>Фото и видео загружаются прямо из форм афиши и галереи. На Node/VPS файлы хранятся в <code>DATA_DIR/uploads</code> и отдаются по адресу <code>/uploads/…</code>; на Vercel с настроенным Supabase — в bucket Storage по публичной ссылке.</li>
          <li>Пароль администратора и секрет сессий задаются в <code>.env</code> (<code>ADMIN_PASSWORD</code>, <code>SESSION_SECRET</code>). После изменения перезапустите сервер.</li>
        </ul>
      </div>
    </div>
  );
}
