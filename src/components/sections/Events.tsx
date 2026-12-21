import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { EVENT_CARDS } from '../../data/content';
import { useBooking } from '../../context/BookingContext';
import { track } from '../../lib/analytics';
import { Reveal } from '../ui/Reveal';

export function Events() {
  const { openBooking } = useBooking();
  const [hovered, setHovered] = useState<number | null>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.MouseEvent) => {
    const w = 320;
    const h = 400;
    const x = Math.min(e.clientX + 28, window.innerWidth - w - 20);
    const y = Math.max(16, Math.min(e.clientY - h / 2, window.innerHeight - h - 20));
    setPos({ x, y });
  };

  const book = (occasion: string, id: string, guests?: number) => {
    track('event_occasion_book', { occasion });
    openBooking({ format: 'event', zone: 'event', occasion, guests, source: `events_${id}` });
  };

  return (
    <section id="events" className="section events">
      <div className="container">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Мероприятия</span>
            <h2 className="section-title">
              Повод есть. <em>Сцена готова</em>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="section-lead">
            <p>Дни рождения, корпоративы, мальчишники, девичники и VIP-вечера. Под ваш формат — кухня, авторский бар, кабаре-шоу и приватные зоны второго этажа.</p>
          </Reveal>
        </div>

        <Reveal className="events-list" y={36}>
          {EVENT_CARDS.map((ev, i) => (
            <button
              key={ev.id}
              type="button"
              className={`event-row ${hovered === i ? 'is-hovered' : ''}`}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              onMouseMove={handleMove}
              onFocus={() => setHovered(i)}
              onBlur={() => setHovered(null)}
              onClick={() => book(ev.occasion, ev.id, ev.occasion === 'Корпоратив' ? 12 : undefined)}
            >
              <span className="event-row-index">{ev.index}</span>
              <span className="event-row-thumb" aria-hidden="true">
                <img src={ev.image} alt="" loading="lazy" decoding="async" />
              </span>
              <span className="event-row-main">
                <strong>{ev.title}</strong>
                <small>{ev.text}</small>
              </span>
              <span className="event-row-meta">{ev.guests}</span>
              <span className="event-row-arrow" aria-hidden="true">
                <ArrowUpRight size={20} />
              </span>
            </button>
          ))}
        </Reveal>

        <Reveal delay={0.1} className="events-cta">
          <div>
            <h3>
              Не нашли свой повод? <em>Соберём вечер под вас.</em>
            </h3>
            <p>Расскажите о компании и пожеланиях в заявке — администратор предложит формат и ответит на вопросы.</p>
          </div>
          <button type="button" className="btn btn-red btn-lg" onClick={() => book('', 'custom')}>
            Обсудить мероприятие <ArrowUpRight size={17} />
          </button>
        </Reveal>
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {hovered !== null && (
              <motion.div
                className="events-preview"
                style={{ left: pos.x, top: pos.y }}
                initial={{ opacity: 0, scale: 0.94, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                aria-hidden="true"
              >
                <img src={EVENT_CARDS[hovered].image} alt="" />
                <span>{EVENT_CARDS[hovered].title}</span>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </section>
  );
}
