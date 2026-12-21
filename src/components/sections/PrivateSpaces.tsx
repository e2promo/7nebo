import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, LockKeyhole } from 'lucide-react';
import { PRIVATE_FEATURES } from '../../data/content';
import { useBooking } from '../../context/BookingContext';
import { track } from '../../lib/analytics';
import { Reveal } from '../ui/Reveal';

const GALLERY = [
  { src: '/images/chillout.webp', alt: 'Приватная зона второго этажа клуба 7 НЕБО', label: 'Приватная зона' },
  { src: '/images/lounge.webp', alt: 'Мягкие зоны и бархат в лаунж-зоне 7 НЕБО', label: 'Бархат и мягкий свет' },
  { src: '/images/duo-doorway.webp', alt: 'Артистки 7 НЕБО в дверном проёме', label: 'Перформансы лично для вас' },
  { src: '/images/chandelier.webp', alt: 'Хрустальная люстра в красном свете', label: 'Детали интерьера' },
];

export function PrivateSpaces() {
  const { openBooking } = useBooking();
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const current = GALLERY[active];

  return (
    <section id="private" className="section private">
      <div className="container">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Приватные пространства</span>
            <h2 className="section-title">
              Второй этаж. <em>Только ваш вечер</em>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="section-lead">
            <p>Приватные караоке-комнаты и приватные зоны второго этажа. Перформансы здесь играют лично для вас — без лишних глаз и в вашем ритме.</p>
          </Reveal>
        </div>

        <div className="private-grid">
          <Reveal className="private-gallery" y={40}>
            <div className="private-media">
              <AnimatePresence mode="wait">
                <motion.img
                  key={current.src}
                  src={current.src}
                  alt={current.alt}
                  loading="lazy"
                  decoding="async"
                  initial={{ opacity: 0, scale: reduced ? 1 : 1.05 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0.15 : 0.6, ease: [0.22, 1, 0.36, 1] }}
                />
              </AnimatePresence>
              <div className="private-media-shade" aria-hidden="true" />
              <div className="private-media-badge">
                <span>5</span>
                <div>
                  <strong>Приватных комнат</strong>
                  <small>второй этаж · приватно</small>
                </div>
              </div>
              <div className="private-media-caption">
                <LockKeyhole size={14} /> {current.label}
              </div>
            </div>
            <div className="private-thumbs" role="tablist" aria-label="Фотографии приватных пространств">
              {GALLERY.map((g, i) => (
                <button
                  key={g.src}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  aria-label={g.label}
                  className={`private-thumb ${i === active ? 'is-active' : ''}`}
                  onClick={() => setActive(i)}
                >
                  <img src={g.src} alt="" loading="lazy" decoding="async" />
                </button>
              ))}
            </div>
          </Reveal>

          <div className="private-copy">
            <div className="private-features">
              {PRIVATE_FEATURES.map((f, i) => (
                <Reveal key={f.title} delay={0.05 * i}>
                  <article className="private-feature">
                    <span className="private-feature-index">0{i + 1}</span>
                    <div>
                      <h3>{f.title}</h3>
                      <p>{f.text}</p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>

            <Reveal delay={0.18}>
              <div className="private-actions">
                <button
                  type="button"
                  className="btn btn-silver btn-lg"
                  onClick={() => {
                    track('cta_click', { place: 'private_chillout' });
                    openBooking({ format: 'private', zone: 'chillout', time: '20:00', source: 'private_chillout' });
                  }}
                >
                  Выбрать приватную зону <ArrowUpRight size={17} />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-lg"
                  onClick={() => {
                    track('cta_click', { place: 'private_karaoke' });
                    openBooking({ format: 'private', zone: 'karaoke', time: '19:00', source: 'private_karaoke' });
                  }}
                >
                  Приватная караоке-комната · 10 000 ₽/час
                </button>
              </div>
              <p className="private-note">
                Количество приватных комнат ограничено — рекомендуем бронировать заранее, особенно в пятницу, субботу и в дни шоу-программ. Приватные танцы и аква-шоу проводятся только в специально оборудованных комнатах, с согласия артистки и в присутствии администратора.
              </p>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
