import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { useBooking } from '../../context/BookingContext';
import { track } from '../../lib/analytics';
import { HeroVideo } from '../ui/HeroVideo';

const EASE = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const { openBooking } = useBooking();
  const reduced = useReducedMotion();
  const anim = (delay: number) => ({
    initial: { opacity: 0, y: reduced ? 0 : 34 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduced ? 0.2 : 0.95, delay: reduced ? 0 : delay, ease: EASE },
  });

  return (
    <section id="top" className="hero" aria-labelledby="hero-title">
      <div className="hero-bg">
        <HeroVideo />
      </div>
      <div className="hero-overlay" aria-hidden="true" />
      <div className="hero-vignette" aria-hidden="true" />

      <div className="container hero-content">
        <div className="hero-copy">
          <motion.span className="eyebrow hero-eyebrow" {...anim(0.15)}>
            Караоке · Шоу-клуб · Театр · Лаунж-бар
          </motion.span>

          <h1 id="hero-title" className="hero-title" aria-label="Твой вечер на седьмом небе">
            <span className="hero-title-line">
              <motion.span className="hero-title-inner" {...anim(0.28)}>
                Твой вечер
              </motion.span>
            </span>
            <span className="hero-title-line">
              <motion.span className="hero-title-inner" {...anim(0.4)}>
                на седьмом
              </motion.span>
            </span>
            <span className="hero-title-line">
              <motion.span className="hero-title-inner hero-title-accent" {...anim(0.52)}>
                небе
              </motion.span>
            </span>
          </h1>

          <motion.p className="hero-sub" {...anim(0.66)}>
            Караоке. Шоу-клуб. Театр. Лаунж-бар. <em>Твой вечер становится историей.</em>
          </motion.p>

          <motion.div className="hero-ctas" {...anim(0.78)}>
            <button
              type="button"
              className="btn btn-red btn-lg"
              onClick={() => {
                track('cta_click', { place: 'hero_primary' });
                openBooking({ source: 'hero_primary' });
              }}
            >
              Забронировать стол <ArrowUpRight size={17} />
            </button>
            <a href="#philosophy" className="btn btn-ghost btn-lg" onClick={() => track('cta_click', { place: 'hero_secondary' })}>
              Погрузиться в атмосферу <ArrowDown size={16} />
            </a>
          </motion.div>

          <motion.div className="hero-meta" {...anim(0.9)}>
            <div>
              <strong>18:00–22:00</strong>
              <span>ужин и караоке</span>
            </div>
            <i aria-hidden="true" />
            <div>
              <strong>22:00+</strong>
              <span>кабаре-шоу</span>
            </div>
            <i aria-hidden="true" />
            <div>
              <strong>400 м²</strong>
              <span>два этажа</span>
            </div>
          </motion.div>
        </div>

        <motion.a
          href="#philosophy"
          className="hero-scroll"
          aria-label="Прокрутить к разделу «Философия»"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 0.8 }}
        >
          <span>Листайте</span>
          <i aria-hidden="true" />
        </motion.a>
      </div>
    </section>
  );
}
