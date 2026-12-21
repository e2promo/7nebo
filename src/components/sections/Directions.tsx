import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { DIRECTIONS } from '../../data/content';
import { useBooking } from '../../context/BookingContext';
import { track } from '../../lib/analytics';
import { Reveal } from '../ui/Reveal';

export function Directions() {
  const { openBooking } = useBooking();
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const viewed = useRef<Set<string>>(new Set());
  const current = DIRECTIONS[active];

  useEffect(() => {
    DIRECTIONS.forEach((d) => {
      const img = new Image();
      img.src = d.image;
    });
  }, []);

  const select = useCallback((index: number, user = true) => {
    const next = (index + DIRECTIONS.length) % DIRECTIONS.length;
    setActive(next);
    if (user) {
      const d = DIRECTIONS[next];
      if (!viewed.current.has(d.id)) {
        viewed.current.add(d.id);
        track('direction_view', { id: d.id, name: d.name });
      }
    }
  }, []);

  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (index + 1) % DIRECTIONS.length;
      select(next);
      buttonsRef.current[next]?.focus();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (index - 1 + DIRECTIONS.length) % DIRECTIONS.length;
      select(prev);
      buttonsRef.current[prev]?.focus();
    }
  };

  return (
    <section id="directions" className="section directions">
      <div className="container">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Семь граней вечера</span>
            <h2 className="section-title">
              Один вечер — <em>семь граней</em>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="section-lead">
            <p>Караоке, шоу-клуб, театр и лаунж-бар — четыре грани одного вечера. Выберите, с какой сцены войти в свой вечер.</p>
          </Reveal>
        </div>

        <Reveal className="directions-shell" y={36}>
          <div className="directions-list" role="tablist" aria-label="Направления клуба" aria-orientation="vertical">
            {DIRECTIONS.map((d, i) => (
              <button
                key={d.id}
                ref={(el) => {
                  buttonsRef.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`dir-tab-${d.id}`}
                aria-selected={i === active}
                aria-controls={`dir-panel-${d.id}`}
                tabIndex={i === active ? 0 : -1}
                className={`direction-tab ${i === active ? 'is-active' : ''}`}
                onClick={() => select(i)}
                onMouseEnter={() => select(i)}
                onFocus={() => select(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
              >
                <span className="direction-tab-index">{d.index}</span>
                <span className="direction-tab-name">{d.name}</span>
                <span className="direction-tab-kicker">{d.kicker}</span>
                <ArrowRight size={16} className="direction-tab-arrow" aria-hidden="true" />
              </button>
            ))}
          </div>

          <div className="directions-stage" role="tabpanel" id={`dir-panel-${current.id}`} aria-labelledby={`dir-tab-${current.id}`}>
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                className="direction-scene"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0.15 : 0.55, ease: 'easeOut' }}
              >
                <motion.img
                  key={`${current.id}-img`}
                  src={current.image}
                  alt={current.alt}
                  className="direction-scene-img"
                  loading="lazy"
                  decoding="async"
                  initial={{ scale: reduced ? 1 : 1.08 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: reduced ? 0.15 : 1.4, ease: [0.22, 1, 0.36, 1] }}
                />
                <div className="direction-scene-shade" aria-hidden="true" />
                <div className="direction-scene-top">
                  <span className="direction-scene-counter">
                    {current.index} <i>/</i> 07
                  </span>
                  <span className="direction-scene-kicker">{current.kicker}</span>
                </div>
                <motion.div
                  className="direction-scene-info"
                  initial={{ opacity: 0, y: reduced ? 0 : 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduced ? 0.15 : 0.6, delay: reduced ? 0 : 0.12, ease: [0.22, 1, 0.36, 1] }}
                >
                  <h3>{current.name}</h3>
                  <p>{current.description}</p>
                  <div className="tag-row">
                    {current.tags.map((t) => (
                      <span className="tag" key={t}>
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="direction-scene-actions">
                    <button
                      type="button"
                      className="btn btn-silver"
                      onClick={() => {
                        track('direction_book', { id: current.id });
                        openBooking({ format: current.format, zone: current.zone, source: `direction_${current.id}` });
                      }}
                    >
                      Забронировать <ArrowUpRight size={16} />
                    </button>
                    {current.cta && (
                      <a href={current.cta.href} className="btn btn-ghost">
                        {current.cta.label}
                      </a>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>
        </Reveal>

        <div className="directions-mobile-arrows" aria-hidden="true">
          <span>Нажимайте на направление, чтобы сменить сцену</span>
        </div>
      </div>
    </section>
  );
}
