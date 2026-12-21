import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { BRAND } from '../../data/content';
import { useBooking } from '../../context/BookingContext';
import { track } from '../../lib/analytics';
import { Reveal } from '../ui/Reveal';

export function FinalCta({ onOpenRules }: { onOpenRules: () => void }) {
  const { openBooking } = useBooking();

  return (
    <section id="booking" className="final-cta">
      <div className="final-cta-bg" aria-hidden="true">
        <img src="/images/showgirls-floor.webp" alt="" loading="lazy" decoding="async" />
      </div>
      <div className="final-cta-shade" aria-hidden="true" />
      <div className="final-cta-frame" aria-hidden="true" />
      <div className="container final-cta-inner">
        <Reveal>
          <span className="eyebrow">7 НЕБО · Донецк · 18+</span>
        </Reveal>
        <Reveal delay={0.08}>
          <h2 className="final-cta-title">
            Твоё седьмое небо
            <br />
            <em>начинается здесь</em>
          </h2>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="final-cta-sub">Твой вечер становится историей.</p>
        </Reveal>
        <Reveal delay={0.24} className="final-cta-actions">
          <button
            type="button"
            className="btn btn-silver btn-xl"
            onClick={() => {
              track('cta_click', { place: 'final_cta' });
              openBooking({ source: 'final_cta' });
            }}
          >
            Забронировать вечер <ArrowUpRight size={19} />
          </button>
          <button type="button" className="btn btn-ghost btn-xl" onClick={onOpenRules}>
            <ShieldCheck size={17} /> Правила клуба
          </button>
        </Reveal>
        <Reveal delay={0.32}>
          <p className="final-cta-note">
            Заявка предварительная. Администратор проверит детали и свяжется с вами — бронь подтверждается только после проверки. Или позвоните:{' '}
            <a className="final-cta-phone" href={BRAND.phoneHref}>{BRAND.phone}</a>.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
