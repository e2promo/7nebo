import { BadgeCheck, Camera, Cpu, ScanLine, ShieldCheck, UserCheck, type LucideIcon } from 'lucide-react';
import { SECURITY_FEATURES, SECURITY_STATS } from '../../data/content';
import { Reveal } from '../ui/Reveal';

const ICONS: Record<string, LucideIcon> = {
  shield: ShieldCheck,
  scan: ScanLine,
  camera: Camera,
  face: UserCheck,
  cpu: Cpu,
  badge: BadgeCheck,
};

export function Security({ onOpenRules }: { onOpenRules: () => void }) {
  return (
    <section id="security" className="section security">
      <div className="security-bg" aria-hidden="true">
        <img src="/images/security-room.webp" alt="" loading="lazy" decoding="async" />
      </div>
      <div className="container">
        <div className="security-grid">
          <div className="security-intro">
            <Reveal>
              <span className="eyebrow">Безопасность</span>
              <h2 className="section-title">
                Спокойствие — <em>часть сервиса</em>
              </h2>
              <p className="security-lead">
                Безопасность гостей и сотрудников — абсолютный приоритет. Мы создаём пространство, где можно расслабиться и наслаждаться вечером, не думая о посторонних вещах.
              </p>
            </Reveal>

            <Reveal delay={0.1} className="security-visual">
              <div className="security-visual-frame">
                <img src="/images/security-room.webp" alt="Сотрудник службы безопасности 7 НЕБО за мониторами видеонаблюдения" loading="lazy" decoding="async" />
                <div className="security-visual-shade" aria-hidden="true" />
                <span className="security-visual-tag">
                  <ShieldCheck size={14} /> Служба безопасности · видеонаблюдение 24/7
                </span>
              </div>
            </Reveal>

            <Reveal delay={0.16}>
              <div className="security-stats">
                {SECURITY_STATS.map((s) => (
                  <div key={s.label}>
                    <strong>{s.value}</strong>
                    <span>{s.label}</span>
                  </div>
                ))}
              </div>
              <p className="security-note">
                Конфиденциальность и безопасность сотрудников и клиентов — основа нашей деятельности. Пребывание на территории клуба означает согласие с видеонаблюдением; в приватных зонах камеры установлены только на входе и выходе.
              </p>
              <button type="button" className="inline-link security-rules-link" onClick={onOpenRules}>
                Полные правила клуба →
              </button>
            </Reveal>
          </div>

          <div className="security-cards">
            {SECURITY_FEATURES.map((f, i) => {
              const Icon = ICONS[f.icon] || ShieldCheck;
              return (
                <Reveal key={f.title} delay={0.04 * i}>
                  <article className="security-card">
                    <div className="security-card-icon">
                      <Icon size={22} strokeWidth={1.5} />
                    </div>
                    <span className="security-card-index">0{i + 1}</span>
                    <h3>{f.title}</h3>
                    <p>{f.text}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
