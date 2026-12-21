import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Clock, Expand, X } from 'lucide-react';
import { SHOW_CARDS, type BookingZone, type ShowEvent } from '../../data/content';
import { formatDateRu, useLockBodyScroll } from '../../lib/hooks';
import { track } from '../../lib/analytics';
import { useBooking } from '../../context/BookingContext';
import { Reveal } from '../ui/Reveal';

gsap.registerPlugin(ScrollTrigger);

const FILTERS: { id: string; label: string }[] = [
  { id: 'all', label: 'Вся афиша' },
  { id: 'lounge', label: 'Лаунж' },
  { id: 'show', label: 'Шоу' },
  { id: 'weekend', label: 'Выходные' },
  { id: 'private', label: 'Приватно' },
];

const CATEGORY_LABELS: Record<ShowEvent['category'], string> = {
  lounge: 'Лаунж',
  show: 'Шоу',
  weekend: 'Выходные',
  private: 'Приватно',
  event: 'Событие',
};

function zoneForEvent(ev: ShowEvent): BookingZone {
  if (ev.format === 'show' || ev.format === 'lounge') return 'hall';
  if (ev.format === 'private') return 'chillout';
  return 'event';
}

/** Постер события: видео подгружается и играет только когда карточка в зоне видимости. */
function EventMedia({ event }: { event: ShowEvent }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!event.video) return;
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      void node.play().catch(() => undefined);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void node.play().catch(() => undefined);
        else node.pause();
      },
      { rootMargin: '120px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [event.video]);

  if (!event.video) {
    return <img src={event.image} alt={event.title} loading="lazy" decoding="async" />;
  }
  return (
    <video
      ref={ref}
      src={event.video}
      poster={event.image}
      muted
      loop
      playsInline
      preload="none"
      aria-label={event.title}
    />
  );
}

/** Модальное окно афиши: по клику на постер показывает фото или видео события. */
function EventLightbox({ event, onClose }: { event: ShowEvent | null; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useLockBodyScroll(Boolean(event));

  useEffect(() => {
    if (!event) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const t = window.setTimeout(() => closeRef.current?.focus(), 80);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      prevFocus?.focus?.();
    };
  }, [event, onClose]);

  if (typeof document === 'undefined') return null;
  const when = event ? (event.date ? formatDateRu(event.date) : event.dateLabel) : '';

  return createPortal(
    <AnimatePresence>
      {event && (
        <motion.div
          className="lightbox event-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-label={event.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <div className="lightbox-top">
            <span className="event-lightbox-meta">
              {when} <i>·</i> {event.time}
            </span>
            <button ref={closeRef} type="button" className="lightbox-close" onClick={onClose} aria-label="Закрыть окно">
              <X size={22} />
            </button>
          </div>

          <div className="lightbox-stage">
            <motion.figure
              key={event.id}
              className="lightbox-figure event-lightbox-figure"
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
            >
              {event.video ? (
                <video
                  key={event.id}
                  className="lightbox-media event-lightbox-media"
                  src={event.video}
                  poster={event.image}
                  controls
                  autoPlay
                  playsInline
                />
              ) : (
                <img className="lightbox-media event-lightbox-media" src={event.image} alt={event.title} />
              )}
              <figcaption>
                <span>{CATEGORY_LABELS[event.category] || 'Событие'}</span>
                <p>{event.title}</p>
              </figcaption>
            </motion.figure>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function ShowProgram({ events }: { events: ShowEvent[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { openBooking } = useBooking();
  const [filter, setFilter] = useState('all');
  const [preview, setPreview] = useState<ShowEvent | null>(null);
  const closePreview = useCallback(() => setPreview(null), []);

  const list = useMemo(() => (events && events.length ? events : []), [events]);
  const filtered = useMemo(() => (filter === 'all' ? list : list.filter((e) => e.category === filter)), [list, filter]);
  const availableFilters = useMemo(() => FILTERS.filter((f) => f.id === 'all' || list.some((e) => e.category === f.id)), [list]);

  useEffect(() => {
    if (reduced || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('.show-card');
      cards.forEach((card, i) => {
        const img = card.querySelector<HTMLElement>('.show-card-img');
        if (img) {
          gsap.fromTo(
            img,
            { yPercent: i % 2 === 0 ? -6 : -10, scale: 1.14 },
            {
              yPercent: i % 2 === 0 ? 6 : 10,
              scale: 1.06,
              ease: 'none',
              scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: 0.7 },
            },
          );
        }
        gsap.fromTo(
          card,
          { y: i % 2 === 0 ? 34 : 70 },
          {
            y: i % 2 === 0 ? -18 : -40,
            ease: 'none',
            scrollTrigger: { trigger: sectionRef.current, start: 'top bottom', end: 'bottom top', scrub: 1 },
          },
        );
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <section id="show" className="section show-program" ref={sectionRef}>
      <div className="container">
        <div className="playbill" id="playbill">
          <div className="playbill-head">
            <Reveal>
              <span className="eyebrow">Афиша</span>
              <h3 className="playbill-title">
                Ближайшие <em>премьеры</em>
              </h3>
            </Reveal>
            <Reveal delay={0.08} className="playbill-note">
              <p>Форматы вечера подтверждены правилами клуба. Специальные события и точные даты публикует администратор — следите за афишей.</p>
            </Reveal>
          </div>

          {availableFilters.length > 1 && (
            <div className="playbill-filters" role="tablist" aria-label="Фильтр афиши">
              {availableFilters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.id}
                  className={`filter-chip ${filter === f.id ? 'is-active' : ''}`}
                  onClick={() => {
                    setFilter(f.id);
                    track('playbill_filter', { filter: f.id });
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="playbill-empty">
              <p>События в этой категории скоро появятся. Полная афиша — у администратора при бронировании.</p>
            </div>
          ) : (
            <motion.div className="playbill-grid" layout>
              <AnimatePresence mode="popLayout">
                {filtered.map((ev) => {
                  const when = ev.date ? formatDateRu(ev.date) : ev.dateLabel;
                  return (
                    <motion.article
                      key={ev.id}
                      layout
                      className="event-poster"
                      initial={{ opacity: 0, y: reduced ? 0 : 24, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: reduced ? 0.15 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <button
                        type="button"
                        className="event-poster-frame"
                        onClick={() => {
                          track('event_preview_open', { id: ev.id, title: ev.title });
                          setPreview(ev);
                        }}
                        aria-label={`Открыть ${ev.video ? 'видео' : 'фото'}: ${ev.title}`}
                      >
                        <div className="event-poster-media">
                          <EventMedia event={ev} />
                        </div>
                        <div className="event-poster-shade" aria-hidden="true" />
                        <div className="event-poster-top">
                          <span className="event-poster-date">{when}</span>
                          <span className="event-poster-cat">{CATEGORY_LABELS[ev.category] || 'Событие'}</span>
                        </div>
                        <div className="event-poster-body">
                          <span className="event-poster-time-bar">
                            <Clock size={13} /> {ev.time}
                          </span>
                          <h4>{ev.title}</h4>
                        </div>
                        <span className="event-poster-expand" aria-hidden="true">
                          <Expand size={16} />
                        </span>
                      </button>
                      <div className="event-poster-info">
                        <p>{ev.description}</p>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm event-poster-btn"
                          onClick={() => {
                            track('event_book', { id: ev.id, title: ev.title });
                            openBooking({
                              format: ev.format,
                              zone: zoneForEvent(ev),
                              time: ev.time.startsWith('22') ? '22:00' : ev.format === 'lounge' ? '19:00' : '20:00',
                              source: `playbill_${ev.id}`,
                            });
                          }}
                        >
                          Забронировать <ArrowUpRight size={15} />
                        </button>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
          <p className="playbill-legal">Заявка с сайта носит предварительный характер. Бронирование считается подтверждённым только после проверки администратором.</p>
        </div>

        <div className="show-club">
          <div className="section-head">
            <Reveal>
              <span className="eyebrow">Шоу-клуб</span>
              <h2 className="section-title">
                Каждый вечер — <em>новая премьера</em>
              </h2>
            </Reveal>
            <Reveal delay={0.1} className="section-lead">
              <p>Кабаре-шоу: профессиональные артисты, костюмированные номера, хореография и живой вокал. С 22:00 основной зал превращается в сцену, а каждый гость становится главным героем.</p>
            </Reveal>
          </div>

          <div className="show-grid">
          {SHOW_CARDS.map((card, i) => (
            <article className={`show-card show-card--${i + 1}`} key={card.title}>
              <div className="show-card-media">
                <img className="show-card-img" src={card.image} alt={card.alt} loading="lazy" decoding="async" />
                <div className="show-card-shade" aria-hidden="true" />
                <span className="show-card-index">0{i + 1}</span>
              </div>
              <div className="show-card-body">
                <h3>{card.title}</h3>
                <p>{card.text}</p>
              </div>
            </article>
          ))}
          </div>
        </div>
      </div>

      <EventLightbox event={preview} onClose={closePreview} />
    </section>
  );
}
