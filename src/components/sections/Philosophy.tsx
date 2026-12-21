import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'framer-motion';
import { PHILOSOPHY_STATS } from '../../data/content';
import { Reveal } from '../ui/Reveal';

gsap.registerPlugin(ScrollTrigger);

export function Philosophy() {
  const sectionRef = useRef<HTMLElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !sectionRef.current || !imgRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        imgRef.current,
        { yPercent: -7, scale: 1.08 },
        {
          yPercent: 7,
          scale: 1.02,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
        },
      );
    }, sectionRef);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <section id="philosophy" className="section philosophy" ref={sectionRef}>
      <div className="container philosophy-grid">
        <Reveal className="philosophy-visual" y={40}>
          <div className="philosophy-frame">
            <img
              ref={imgRef}
              src="/images/showgirls-stairs.webp"
              alt="Артистки шоу-клуба 7 НЕБО на парадной лестнице"
              loading="lazy"
              decoding="async"
              width={1100}
              height={1971}
            />
            <div className="philosophy-frame-shade" aria-hidden="true" />
            <span className="philosophy-frame-caption">7 НЕБО · Донецк</span>
          </div>
          <div className="philosophy-seal" aria-hidden="true">
            <svg viewBox="0 0 140 140">
              <defs>
                <path id="seal-circle" d="M70,70 m-52,0 a52,52 0 1,1 104,0 a52,52 0 1,1 -104,0" />
              </defs>
              <text>
                <textPath href="#seal-circle" startOffset="0%">
                  ВЫШЕ ПРИВЫЧНОГО · БЛИЖЕ К ЖЕЛАНИЯМ ·
                </textPath>
              </text>
            </svg>
            <img className="philosophy-seal-mark" src="/images/logo-wing-silver.webp" alt="" aria-hidden="true" />
          </div>
        </Reveal>

        <div className="philosophy-copy">
          <Reveal>
            <span className="eyebrow">Миссия и ценности</span>
            <h2 className="section-title">
              Не просто клуб.
              <br />
              <em>Место</em>, где вечер становится историей.
            </h2>
          </Reveal>

          <Reveal delay={0.08}>
            <blockquote className="philosophy-quote">
              «7 НЕБО» — не просто клуб. Это место, где вечер превращается в историю. Мы создаём пространство, в котором гость может выдохнуть, почувствовать себя особенным и прожить вечер в два акта: уютный ужин, караоке и кальяны — а после 22:00 кабаре-шоу, флирт и приватный второй этаж с караоке.
            </blockquote>
          </Reveal>

          <Reveal delay={0.14}>
            <p className="philosophy-text">
              Наша миссия — дарить гостям вечер, который они запомнят, через кухню, бар, шоу и сервис уровня, к которому хочется возвращаться. Мы возвращаем Донецку эпоху больших вечеров: красиво, статусно, с уважением к людям и к деталям.
            </p>
          </Reveal>

          <Reveal delay={0.18}>
            <ul className="philosophy-values">
              <li><strong>Уважение</strong> — к гостю, к артисту, к коллеге</li>
              <li><strong>Сцена — это святое</strong> — шоу работает для гостя</li>
              <li><strong>Качество без компромиссов</strong> — всё по стандарту</li>
              <li><strong>Команда — одна машина</strong> — помогаем в пике</li>
              <li><strong>Приватность и безопасность</strong> — личные границы неприкосновенны</li>
              <li><strong>Честность и прозрачность</strong> — не обещаем лишнего</li>
            </ul>
          </Reveal>

          <Reveal delay={0.2}>
            <div className="stats-row">
              {PHILOSOPHY_STATS.map((s) => (
                <div className="stat" key={s.label}>
                  <div className="stat-value">
                    {s.value}
                    <span>{s.unit}</span>
                  </div>
                  <div className="stat-label">{s.label}</div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
