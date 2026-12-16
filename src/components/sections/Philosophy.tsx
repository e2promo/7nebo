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
            <img className="philosophy-seal-mark" src="/images/logo-wing.webp" alt="" aria-hidden="true" />
          </div>
        </Reveal>

        <div className="philosophy-copy">
          <Reveal>
            <span className="eyebrow">Философия</span>
            <h2 className="section-title">
              Не просто место.
              <br />
              <em>Пространство</em> впечатлений.
            </h2>
          </Reveal>

          <Reveal delay={0.08}>
            <blockquote className="philosophy-quote">
              «Мы создаём не просто место для отдыха. Мы создаём пространство, где гастрономия встречается с искусством, музыка — с эмоциями, а каждый гость становится частью особенного вечера».
            </blockquote>
          </Reveal>

          <Reveal delay={0.14}>
            <p className="philosophy-text">
              «Седьмое небо» — синоним статуса, где каждая деталь работает на незабываемые впечатления. Атмосфера абсолютного комфорта для самой искушённой публики: от коктейля до шоу.
            </p>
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
