import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Info, Sparkles } from 'lucide-react';
import { FORMAT_LABELS, MOOD_SCENARIOS, ZONE_LABELS } from '../../data/content';
import { useBooking } from '../../context/BookingContext';
import { track } from '../../lib/analytics';
import { Reveal } from '../ui/Reveal';

export function FlirtFactor() {
  const { openBooking } = useBooking();
  const reduced = useReducedMotion();
  const [moodId, setMoodId] = useState(MOOD_SCENARIOS[0].id);
  const index = Math.max(0, MOOD_SCENARIOS.findIndex((m) => m.id === moodId));
  const mood = MOOD_SCENARIOS[index];

  return (
    <section id="flirt" className="section flirt">
      <div className="flirt-bg" aria-hidden="true">
        <img src="/images/portrait-cage.webp" alt="" loading="lazy" decoding="async" />
      </div>
      <div className="flirt-glow" aria-hidden="true" />
      <div className="container">
        <div className="section-head section-head--center">
          <Reveal>
            <span className="eyebrow">
              <Sparkles size={13} /> Флирт-фактор
            </span>
            <h2 className="section-title">
              Вечер начинается <em>с интриги</em>
            </h2>
          </Reveal>
          <Reveal delay={0.08} className="section-lead section-lead--center">
            <p>Интерактивное направление общения, знакомства и вечерних впечатлений. Не сценарий, а приглашение выбрать настроение — а «Компас вечера» подскажет, с какой сцены войти в ночь.</p>
          </Reveal>
        </div>

        <div className="flirt-grid">
          <Reveal className="flirt-controls" delay={0.05}>
            <span className="flirt-kicker">Выберите настроение</span>
            <div className="mood-list" role="tablist" aria-label="Настроение вечера" aria-orientation="vertical">
              {MOOD_SCENARIOS.map((m, i) => (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={m.id === moodId}
                  className={`mood-btn ${m.id === moodId ? 'is-active' : ''}`}
                  onClick={() => {
                    setMoodId(m.id);
                    track('mood_select', { mood: m.id });
                  }}
                >
                  <span className="mood-btn-index">0{i + 1}</span>
                  <span className="mood-btn-text">
                    <strong>{m.label}</strong>
                    <small>{m.hint}</small>
                  </span>
                  <ArrowUpRight size={18} className="mood-btn-arrow" aria-hidden="true" />
                </button>
              ))}
            </div>
            <p className="flirt-disclaimer">
              <Info size={14} />
              <span>
                «Компас вечера» — игровой гид по форматам клуба на сайте. Он не является услугой, публичной офертой или описанием механики «Флирт-фактора». Доступные привилегии «Крейзи-меню», приватные танцы и аква-шоу уточняйте у администратора.
              </span>
            </p>
          </Reveal>

          <Reveal className="compass-wrap" delay={0.12} y={38}>
            <div className="compass-card" role="tabpanel" aria-live="polite">
              <div className="compass-top">
                <span>
                  <Sparkles size={13} /> Компас вечера
                </span>
                <span>
                  0{index + 1} <i>/</i> 04
                </span>
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={mood.id}
                  initial={{ opacity: 0, y: reduced ? 0 : 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: reduced ? 0 : -10 }}
                  transition={{ duration: reduced ? 0.15 : 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  <span className="compass-label">Настроение · {mood.label}</span>
                  <h3>{mood.title}</h3>
                  <p className="compass-summary">{mood.summary}</p>

                  <ol className="compass-steps">
                    {mood.steps.map((s) => (
                      <li key={s.time}>
                        <span className="compass-step-time">{s.time}</span>
                        <p>{s.text}</p>
                      </li>
                    ))}
                  </ol>

                  <div className="compass-meta">
                    <div>
                      <span>Формат</span>
                      <strong>{FORMAT_LABELS[mood.format]}</strong>
                    </div>
                    <div>
                      <span>Зона</span>
                      <strong>{ZONE_LABELS[mood.zone]}</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-silver btn-block btn-lg"
                    onClick={() => {
                      track('compass_book', { mood: mood.id });
                      openBooking({
                        format: mood.format,
                        zone: mood.zone,
                        time: mood.timeSlot,
                        source: `flirt_${mood.id}`,
                      });
                    }}
                  >
                    {mood.cta} <ArrowUpRight size={17} />
                  </button>
                  <p className="compass-note">Заявка предварительная. Бронирование подтверждает администратор после проверки деталей.</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
