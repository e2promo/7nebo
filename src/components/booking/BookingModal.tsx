import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CalendarDays, Check, CheckCircle2, Clock, Loader2, Minus, Plus, Send, ShieldCheck, X } from 'lucide-react';
import {
  FORMAT_LABELS,
  FORMAT_SHORT,
  OCCASIONS,
  STATUS_LABELS,
  TIME_SLOTS,
  ZONE_HINTS,
  ZONE_LABELS,
  type BookingFormat,
  type BookingStatus,
  type BookingZone,
} from '../../data/content';
import { api, ApiError, type BookingResult, type StatusResult } from '../../lib/api';
import { formatDateRu, todayIso, useLockBodyScroll } from '../../lib/hooks';
import { track } from '../../lib/analytics';
import type { BookingPrefill } from '../../context/BookingContext';

interface BookingModalProps {
  open: boolean;
  prefill: BookingPrefill;
  instanceKey: number;
  onClose: () => void;
  onOpenRules?: () => void;
}

type View = 'form' | 'success' | 'status';

const FORMAT_OPTIONS: { id: BookingFormat; short: string; note: string }[] = [
  { id: 'lounge', short: 'Ужин и караоке', note: '18:00–22:00 · кухня, кальяны, караоке' },
  { id: 'show', short: 'Кабаре-шоу', note: '22:00+ · театрализованное шоу' },
  { id: 'private', short: 'Приватный вечер', note: 'Приватная зона или караоке-комната' },
  { id: 'event', short: 'Мероприятие', note: 'День рождения, корпоратив, VIP-вечер' },
];

const ZONE_OPTIONS: { id: BookingZone; label: string }[] = [
  { id: 'hall', label: 'Основной зал' },
  { id: 'chillout', label: 'Приватная зона' },
  { id: 'karaoke', label: 'Караоке-комната' },
  { id: 'private', label: 'Приватная зона' },
  { id: 'event', label: 'Мероприятие' },
];

const TIMES_BY_FORMAT: Record<BookingFormat, string[]> = {
  lounge: ['18:00', '19:00', '20:00', '21:00'],
  show: ['22:00', '23:00'],
  private: TIME_SLOTS,
  event: TIME_SLOTS,
};

function defaultZone(format: BookingFormat): BookingZone {
  if (format === 'show') return 'hall';
  if (format === 'private') return 'chillout';
  if (format === 'event') return 'event';
  return 'hall';
}

function defaultTime(format: BookingFormat): string {
  if (format === 'show') return '22:00';
  if (format === 'lounge') return '19:00';
  return '20:00';
}

function contactValid(value: string): boolean {
  const v = value.trim();
  const phoneOk = (v.match(/\d/g) || []).length >= 10 && /^[+\d\s()\-]+$/.test(v);
  const tgOk = /^@[A-Za-z0-9_]{4,32}$/.test(v) || /^https?:\/\/t\.me\/[A-Za-z0-9_]{4,32}\/?$/i.test(v);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  return phoneOk || tgOk || emailOk;
}

function statusClass(status: BookingStatus): string {
  return `status-pill status-pill--${status}`;
}

export function BookingModal({ open, prefill, instanceKey, onClose, onOpenRules }: BookingModalProps) {
  const [view, setView] = useState<View>('form');
  const [step, setStep] = useState<1 | 2>(1);
  const [format, setFormat] = useState<BookingFormat>('lounge');
  const [zone, setZone] = useState<BookingZone>('hall');
  const [date, setDate] = useState(todayIso());
  const [time, setTime] = useState('19:00');
  const [guests, setGuests] = useState(2);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [occasion, setOccasion] = useState('');
  const [wishes, setWishes] = useState('');
  const [consent, setConsent] = useState(false);
  const [company, setCompany] = useState(''); // honeypot
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<BookingResult['booking'] | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const [statusId, setStatusId] = useState('');
  const [statusContact, setStatusContact] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [statusData, setStatusData] = useState<StatusResult['booking'] | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const minDate = useMemo(() => todayIso(), [open]);
  const times = TIMES_BY_FORMAT[format];
  const maxGuests = zone === 'karaoke' ? 8 : 60;

  useLockBodyScroll(open);

  // reset on each opening / new prefill
  useEffect(() => {
    if (!open) return;
    const f = prefill.format ?? 'lounge';
    let z = prefill.zone ?? defaultZone(f);
    let t = prefill.time ?? defaultTime(f);
    if (!TIMES_BY_FORMAT[f].includes(t)) t = defaultTime(f);
    if (z === 'karaoke' && (prefill.guests ?? 2) > 8) z = 'chillout';
    setView('form');
    setStep(1);
    setFormat(f);
    setZone(z);
    setDate(prefill.date && prefill.date >= todayIso() ? prefill.date : todayIso());
    setTime(t);
    setGuests(prefill.guests ?? (prefill.occasion === 'Корпоратив' ? 10 : 2));
    setName('');
    setContact('');
    setOccasion(prefill.occasion ?? '');
    setWishes(prefill.wishes ?? '');
    setConsent(false);
    setCompany('');
    setErrors({});
    setGeneralError('');
    setSubmitting(false);
    setResult(null);
    setPrivacyOpen(false);
    setStatusError('');
    setStatusData(null);
    setStatusId('');
    setStatusContact('');
  }, [open, instanceKey, prefill]);

  // focus + escape + focus trap
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => dialogRef.current?.focus(), 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (!submitting) onClose();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const nodes = dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      );
      const list = Array.from(nodes).filter((el) => el.offsetParent !== null);
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, submitting, onClose]);

  const clearError = (key: string) => setErrors((prev) => (prev[key] ? { ...prev, [key]: '' } : prev));

  const changeFormat = (f: BookingFormat) => {
    setFormat(f);
    setErrors({});
    setTime((prev) => (TIMES_BY_FORMAT[f].includes(prev) ? prev : defaultTime(f)));
    setZone((prev) => {
      if (f === 'lounge' || f === 'show') return 'hall';
      if (f === 'event') return 'event';
      if (prev === 'hall' || prev === 'event') return 'chillout';
      return prev;
    });
    track('booking_format_select', { format: f });
  };

  const changeZone = (z: BookingZone) => {
    setZone(z);
    clearError('zone');
    clearError('guests');
    if (z === 'karaoke' && guests > 8) setGuests(8);
  };

  const changeGuests = (next: number) => {
    const clamped = Math.max(1, Math.min(next, zone === 'karaoke' ? 8 : 100));
    setGuests(clamped);
    clearError('guests');
  };

  const validateStep1 = (): boolean => {
    const e: Record<string, string> = {};
    if (!date) e.date = 'Выберите дату визита.';
    else if (date < minDate) e.date = 'Дата уже прошла. Выберите будущую дату.';
    if (!times.includes(time)) e.time = 'Выберите время из доступных для формата.';
    if (format === 'lounge' && ['22:00', '23:00'].includes(time)) e.time = '«Ужин и караоке» работает до 22:00. Для 22:00+ выберите «Кабаре-шоу».';
    if (format === 'show' && !['22:00', '23:00'].includes(time)) e.time = '«Кабаре-шоу» начинается в 22:00.';
    if (zone === 'karaoke' && guests > 8) e.guests = 'Караоке-комната рассчитана на 8 гостей.';
    if (guests > 60) e.guests = 'Клуб рассчитан на 60 гостей.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep2 = (): boolean => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = 'Укажите имя (минимум 2 символа).';
    if (!contactValid(contact)) e.contact = 'Укажите телефон (не менее 10 цифр), Telegram (@username) или e-mail.';
    if (!consent) e.consent = 'Подтвердите возраст 18+ и согласие на обработку данных.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const goNext = () => {
    setGeneralError('');
    if (!validateStep1()) return;
    setStep(2);
    track('booking_step_contacts', { format, zone, guests });
    window.setTimeout(() => dialogRef.current?.querySelector<HTMLInputElement>('#bk-name')?.focus(), 80);
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (submitting) return;
    setGeneralError('');
    if (!validateStep2()) return;
    setSubmitting(true);
    try {
      const res = await api.createBooking({
        name: name.trim(),
        contact: contact.trim(),
        date,
        time,
        format,
        zone,
        guests,
        occasion: occasion.trim(),
        wishes: wishes.trim(),
        consent: true,
        company,
      });
      setResult(res.booking);
      setView('success');
      setStatusId(res.booking.id);
      setStatusContact(contact.trim());
      track('booking_submit', { id: res.booking.id, format, zone, guests, date });
      window.setTimeout(() => dialogRef.current?.focus(), 60);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields && Object.keys(err.fields).length) {
          setErrors(err.fields);
          const contactFields = ['name', 'contact', 'consent', 'company'];
          if (Object.keys(err.fields).some((k) => contactFields.includes(k))) setStep(2);
          else setStep(1);
          setGeneralError('Проверьте выделенные поля и попробуйте снова.');
        } else {
          setGeneralError(err.message);
        }
      } else {
        setGeneralError('Не удалось отправить заявку. Попробуйте ещё раз или повторите позже.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const checkStatus = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (statusLoading) return;
    setStatusError('');
    setStatusData(null);
    if (!statusId.trim() || !statusContact.trim()) {
      setStatusError('Укажите номер заявки и контакт, который вы оставляли.');
      return;
    }
    setStatusLoading(true);
    try {
      const res = await api.checkStatus(statusId.trim(), statusContact.trim());
      setStatusData(res.booking);
      track('booking_status_check', { id: res.booking.id, status: res.booking.status });
    } catch (err) {
      setStatusError(err instanceof ApiError ? err.message : 'Не удалось проверить статус. Попробуйте позже.');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleBackdrop = useCallback(() => {
    if (!submitting) onClose();
  }, [onClose, submitting]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="modal-root" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className="modal-backdrop" onClick={handleBackdrop} />
          <motion.div
            ref={dialogRef}
            className="booking-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-title"
            tabIndex={-1}
            initial={{ opacity: 0, y: 34, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.985 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <button type="button" className="modal-close" onClick={onClose} aria-label="Закрыть окно бронирования" disabled={submitting}>
              <X size={20} />
            </button>

            {view === 'form' && (
              <div className="booking-body">
                <div className="booking-head">
                  <span className="eyebrow">Бронирование · 18+</span>
                  <h2 id="booking-title">
                    Забронировать <em>вечер</em>
                  </h2>
                  <p>Оставьте заявку — администратор проверит детали и свяжется с вами. Бронь подтверждается только после проверки администратором.</p>
                </div>

                <div className="booking-steps" aria-label="Шаги оформления">
                  <button type="button" className={`booking-step ${step === 1 ? 'is-active' : 'is-done'}`} onClick={() => !submitting && setStep(1)}>
                    <span>01</span> Детали вечера
                  </button>
                  <i className={step === 2 ? 'is-filled' : ''} />
                  <button type="button" className={`booking-step ${step === 2 ? 'is-active' : ''}`} onClick={() => !submitting && validateStep1() && setStep(2)}>
                    <span>02</span> Контакты
                  </button>
                </div>

                {step === 1 ? (
                  <div className="booking-pane">
                    <fieldset className="field-group">
                      <legend>Формат вечера</legend>
                      <div className="option-grid option-grid--format" role="radiogroup" aria-label="Формат вечера">
                        {FORMAT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={format === opt.id}
                            className={`option-card ${format === opt.id ? 'is-selected' : ''}`}
                            onClick={() => changeFormat(opt.id)}
                          >
                            <strong>{opt.short}</strong>
                            <span>{opt.note}</span>
                          </button>
                        ))}
                      </div>
                    </fieldset>

                    <div className="field-row">
                      <div className="field">
                        <label htmlFor="bk-date">
                          <CalendarDays size={14} /> Дата визита
                        </label>
                        <input
                          id="bk-date"
                          type="date"
                          className={`field-input ${errors.date ? 'has-error' : ''}`}
                          value={date}
                          min={minDate}
                          onChange={(e) => {
                            setDate(e.target.value);
                            clearError('date');
                          }}
                          aria-invalid={Boolean(errors.date)}
                        />
                        {date && !errors.date && <small className="field-hint">{formatDateRu(date)}</small>}
                        {errors.date && <small className="field-error">{errors.date}</small>}
                      </div>
                      <div className="field">
                        <label htmlFor="bk-time">
                          <Clock size={14} /> Время
                        </label>
                        <select
                          id="bk-time"
                          className={`field-input ${errors.time ? 'has-error' : ''}`}
                          value={time}
                          onChange={(e) => {
                            setTime(e.target.value);
                            clearError('time');
                          }}
                          aria-invalid={Boolean(errors.time)}
                        >
                          {times.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                        {!errors.time && <small className="field-hint">{format === 'show' ? 'Сбор гостей к началу шоу' : format === 'lounge' ? 'До 22:00 — лаунж-режим' : 'Время можно уточнить с администратором'}</small>}
                        {errors.time && <small className="field-error">{errors.time}</small>}
                      </div>
                    </div>

                    <div className="field-row field-row--guests">
                      <div className="field">
                        <label>Количество гостей</label>
                        <div className="guest-stepper">
                          <button type="button" onClick={() => changeGuests(guests - 1)} disabled={guests <= 1} aria-label="Уменьшить количество гостей">
                            <Minus size={16} />
                          </button>
                          <output aria-live="polite">
                            {guests} <span>{guests === 1 ? 'гость' : guests < 5 ? 'гостя' : 'гостей'}</span>
                          </output>
                          <button type="button" onClick={() => changeGuests(guests + 1)} disabled={guests >= maxGuests} aria-label="Увеличить количество гостей">
                            <Plus size={16} />
                          </button>
                        </div>
                        {!errors.guests && <small className="field-hint">{zone === 'karaoke' ? 'Караоке-комната — до 8 гостей' : 'Клуб — до 60 гостей'}</small>}
                        {errors.guests && <small className="field-error">{errors.guests}</small>}
                      </div>
                      <div className="field field--note">
                        <label>Зона</label>
                        <div className="zone-chips" role="radiogroup" aria-label="Зона">
                          {ZONE_OPTIONS.map((z) => (
                            <button
                              key={z.id}
                              type="button"
                              role="radio"
                              aria-checked={zone === z.id}
                              className={`zone-chip ${zone === z.id ? 'is-selected' : ''}`}
                              onClick={() => changeZone(z.id)}
                            >
                              {z.label}
                            </button>
                          ))}
                        </div>
                        <small className="field-hint">{ZONE_HINTS[zone]}</small>
                      </div>
                    </div>

                    {Object.values(errors).some(Boolean) && <div className="form-alert" role="alert">Проверьте параметры вечера: {Object.values(errors).find(Boolean)}</div>}

                    <div className="booking-actions">
                      <button type="button" className="btn btn-silver btn-block" onClick={goNext}>
                        Далее: контакты <ArrowRight size={16} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <form className="booking-pane" onSubmit={submit} noValidate>
                    <button type="button" className="booking-back" onClick={() => setStep(1)} disabled={submitting}>
                      <ArrowLeft size={14} /> Изменить детали вечера
                    </button>

                    <div className="booking-summary">
                      <div>
                        <span>Дата и время</span>
                        <strong>
                          {formatDateRu(date)} · {time}
                        </strong>
                      </div>
                      <div>
                        <span>Формат</span>
                        <strong>{FORMAT_SHORT[format]}</strong>
                      </div>
                      <div>
                        <span>Зона</span>
                        <strong>{ZONE_LABELS[zone].split(' · ')[0]}</strong>
                      </div>
                      <div>
                        <span>Гостей</span>
                        <strong>{guests}</strong>
                      </div>
                    </div>

                    <div className="field-row">
                      <div className="field">
                        <label htmlFor="bk-name">Ваше имя *</label>
                        <input
                          id="bk-name"
                          type="text"
                          autoComplete="name"
                          className={`field-input ${errors.name ? 'has-error' : ''}`}
                          placeholder="Как к вам обращаться"
                          value={name}
                          maxLength={80}
                          onChange={(e) => {
                            setName(e.target.value);
                            clearError('name');
                          }}
                          aria-invalid={Boolean(errors.name)}
                          required
                        />
                        {errors.name && <small className="field-error">{errors.name}</small>}
                      </div>
                      <div className="field">
                        <label htmlFor="bk-contact">Телефон, Telegram или e-mail *</label>
                        <input
                          id="bk-contact"
                          type="text"
                          autoComplete="tel"
                          className={`field-input ${errors.contact ? 'has-error' : ''}`}
                          placeholder="+7 ··· ··· ·· ·· или @username"
                          value={contact}
                          maxLength={120}
                          onChange={(e) => {
                            setContact(e.target.value);
                            clearError('contact');
                          }}
                          aria-invalid={Boolean(errors.contact)}
                          required
                        />
                        {errors.contact ? <small className="field-error">{errors.contact}</small> : <small className="field-hint">Администратор свяжется с вами для подтверждения</small>}
                      </div>
                    </div>

                    <div className="field-row">
                      <div className="field">
                        <label htmlFor="bk-occasion">Повод</label>
                        <select
                          id="bk-occasion"
                          className="field-input"
                          value={occasion}
                          onChange={(e) => setOccasion(e.target.value)}
                        >
                          <option value="">Просто красивый вечер</option>
                          {OCCASIONS.map((o) => (
                            <option key={o} value={o}>
                              {o}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="field field--note">
                        <label>Формат</label>
                        <div className="booking-format-note">
                          <span>{FORMAT_LABELS[format]}</span>
                          <small>{ZONE_LABELS[zone]}</small>
                        </div>
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="bk-wishes">Пожелания</label>
                      <textarea
                        id="bk-wishes"
                        className={`field-input field-textarea ${errors.wishes ? 'has-error' : ''}`}
                        rows={3}
                        maxLength={1000}
                        placeholder="Стол у сцены, тихий вечер, день рождения, особые просьбы…"
                        value={wishes}
                        onChange={(e) => {
                          setWishes(e.target.value);
                          clearError('wishes');
                        }}
                      />
                      <small className="field-hint field-hint--right">{wishes.length} / 1000</small>
                      {errors.wishes && <small className="field-error">{errors.wishes}</small>}
                    </div>

                    {/* honeypot */}
                    <div className="hp-field" aria-hidden="true">
                      <label htmlFor="bk-company">Компания</label>
                      <input id="bk-company" type="text" tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
                    </div>

                    <label className={`consent ${errors.consent ? 'has-error' : ''}`}>
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => {
                          setConsent(e.target.checked);
                          clearError('consent');
                        }}
                      />
                      <span className="consent-box" aria-hidden="true">
                        <Check size={13} />
                      </span>
                      <span>
                        Мне исполнилось 18 лет. Я согласен(на) с{' '}
                        <button
                          type="button"
                          className="inline-link"
                          onClick={(e) => {
                            e.preventDefault();
                            onOpenRules?.();
                          }}
                        >
                          правилами клуба
                        </button>{' '}
                        и{' '}
                        <button
                          type="button"
                          className="inline-link"
                          onClick={(e) => {
                            e.preventDefault();
                            setPrivacyOpen((v) => !v);
                          }}
                        >
                          обработкой персональных данных
                        </button>
                        .
                      </span>
                    </label>
                    {errors.consent && <small className="field-error">{errors.consent}</small>}
                    {privacyOpen && (
                      <p className="privacy-note">
                        Имя, контакт и пожелания используются только для обработки этой заявки и связи с вами. Заявка сохраняется в CRM клуба; уведомление с её текстом может направляться администратору в Telegram. Данные не передаются третьим лицам для рекламы.
                      </p>
                    )}

                    {generalError && (
                      <div className="form-alert" role="alert">
                        {generalError}
                      </div>
                    )}

                    <div className="booking-actions booking-actions--split">
                      <button type="button" className="btn btn-ghost" onClick={() => setStep(1)} disabled={submitting}>
                        Назад
                      </button>
                      <button type="submit" className="btn btn-red btn-submit" disabled={submitting}>
                        {submitting ? (
                          <>
                            <Loader2 size={16} className="spin" /> Отправляем…
                          </>
                        ) : (
                          <>
                            <Send size={15} /> Отправить заявку
                          </>
                        )}
                      </button>
                    </div>
                    <p className="booking-legal">
                      <ShieldCheck size={13} /> Бронирование считается подтверждённым только после проверки администратором.
                    </p>
                    <button
                      type="button"
                      className="booking-status-link"
                      onClick={() => {
                        setView('status');
                        setStatusError('');
                        setStatusData(null);
                      }}
                    >
                      Уже отправили заявку? Проверить статус
                    </button>
                  </form>
                )}
              </div>
            )}

            {view === 'success' && result && (
              <motion.div className="booking-success" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                <div className="success-icon">
                  <CheckCircle2 size={38} />
                </div>
                <span className="eyebrow">Заявка {result.id}</span>
                <h2 id="booking-title">
                  Заявка <em>принята</em>
                </h2>
                <div className={statusClass(result.status)}>{STATUS_LABELS[result.status]}</div>
                <p className="success-lead">
                  Это ещё не подтверждение брони. Администратор проверит детали и свяжется с вами по контакту <strong>{contact}</strong>. Бронирование считается подтверждённым только после проверки администратором.
                </p>
                <div className="booking-summary booking-summary--success">
                  <div>
                    <span>Дата и время</span>
                    <strong>
                      {formatDateRu(result.date)} · {result.time}
                    </strong>
                  </div>
                  <div>
                    <span>Формат</span>
                    <strong>{FORMAT_SHORT[result.format]}</strong>
                  </div>
                  <div>
                    <span>Зона</span>
                    <strong>{ZONE_LABELS[result.zone].split(' · ')[0]}</strong>
                  </div>
                  <div>
                    <span>Гостей</span>
                    <strong>{result.guests}</strong>
                  </div>
                </div>
                <div className="success-actions">
                  <button type="button" className="btn btn-silver" onClick={onClose}>
                    Понятно
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      setView('status');
                      setStatusId(result.id);
                      setStatusContact(contact);
                      setStatusData(null);
                      setStatusError('');
                    }}
                  >
                    Проверить статус
                  </button>
                </div>
                <p className="success-note">Сохраните номер заявки — по нему и вашему контакту можно проверить статус бронирования.</p>
              </motion.div>
            )}

            {view === 'status' && (
              <div className="booking-status">
                <span className="eyebrow">Проверка брони</span>
                <h2 id="booking-title">
                  Статус <em>заявки</em>
                </h2>
                <p className="booking-status-lead">Введите номер заявки и контакт, который указывали при отправке. Номер начинается с NB-.</p>
                <form onSubmit={checkStatus} noValidate>
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor="st-id">Номер заявки</label>
                      <input
                        id="st-id"
                        type="text"
                        className="field-input"
                        placeholder="NB-261216-AB12"
                        value={statusId}
                        onChange={(e) => setStatusId(e.target.value.toUpperCase())}
                        autoCapitalize="characters"
                        maxLength={40}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="st-contact">Контакт</label>
                      <input
                        id="st-contact"
                        type="text"
                        className="field-input"
                        placeholder="Телефон, @username или e-mail"
                        value={statusContact}
                        onChange={(e) => setStatusContact(e.target.value)}
                        maxLength={120}
                      />
                    </div>
                  </div>
                  {statusError && (
                    <div className="form-alert" role="alert">
                      {statusError}
                    </div>
                  )}
                  <div className="booking-actions booking-actions--split">
                    <button type="button" className="btn btn-ghost" onClick={() => setView('form')}>
                      <ArrowLeft size={15} /> Назад
                    </button>
                    <button type="submit" className="btn btn-silver" disabled={statusLoading}>
                      {statusLoading ? <Loader2 size={16} className="spin" /> : <ShieldCheck size={15} />} Проверить
                    </button>
                  </div>
                </form>

                {statusData && (
                  <motion.div className="status-result" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                    <div className="status-result-head">
                      <div>
                        <span>Заявка</span>
                        <strong>{statusData.id}</strong>
                      </div>
                      <div className={statusClass(statusData.status)}>{STATUS_LABELS[statusData.status]}</div>
                    </div>
                    <div className="booking-summary">
                      <div>
                        <span>Дата и время</span>
                        <strong>
                          {formatDateRu(statusData.date)} · {statusData.time}
                        </strong>
                      </div>
                      <div>
                        <span>Формат</span>
                        <strong>{FORMAT_SHORT[statusData.format]}</strong>
                      </div>
                      <div>
                        <span>Зона</span>
                        <strong>{ZONE_LABELS[statusData.zone].split(' · ')[0]}</strong>
                      </div>
                      <div>
                        <span>Гостей</span>
                        <strong>{statusData.guests}</strong>
                      </div>
                    </div>
                    {statusData.status === 'pending' && (
                      <p className="status-explain">Заявка получена и ожидает проверки администратором. Это ещё не подтверждённая бронь.</p>
                    )}
                    {statusData.status === 'confirmed' && (
                      <p className="status-explain status-explain--ok">Бронирование подтверждено администратором. Ждём вас в 7 НЕБО!</p>
                    )}
                    {statusData.status === 'declined' && (
                      <p className="status-explain status-explain--bad">К сожалению, администратор не смог подтвердить эту заявку. Свяжитесь с клубом, чтобы подобрать другой вариант.</p>
                    )}
                    {statusData.status === 'cancelled' && <p className="status-explain status-explain--bad">Заявка отменена.</p>}
                    {statusData.adminNote && (
                      <div className="status-admin-note">
                        <span>Комментарий администратора</span>
                        <p>{statusData.adminNote}</p>
                      </div>
                    )}
                  </motion.div>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
