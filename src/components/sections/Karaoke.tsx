import { ArrowUpRight, Mic2, Music2, Sparkles } from 'lucide-react';
import { KARAOKE_CARDS } from '../../data/content';
import { useBooking } from '../../context/BookingContext';
import { track } from '../../lib/analytics';
import { Reveal } from '../ui/Reveal';
import { InViewVideo } from '../ui/InViewVideo';

export function Karaoke() {
  const { openBooking } = useBooking();

  return (
    <section id="karaoke" className="section karaoke">
      <div className="karaoke-beams" aria-hidden="true" />
      <div className="container">
        <div className="karaoke-grid">
          <Reveal className="karaoke-visual" y={40}>
            <div className="karaoke-frame">
              <InViewVideo
                className="karaoke-video"
                mp4="/video/karaoke-v2.mp4"
                webm="/video/karaoke-v2.webm"
                poster="/images/karaoke-poster-v2.webp"
              />
              <div className="karaoke-frame-shade" aria-hidden="true" />
              <div className="karaoke-frame-badge">
                <Mic2 size={16} /> Твоя сцена
              </div>
              <div className="karaoke-frame-caption">
                <span>18:00–22:00</span>
                <i />
                <span>22:00+</span>
              </div>
            </div>
          </Reveal>

          <div className="karaoke-copy">
            <Reveal>
              <span className="eyebrow">Караоке</span>
              <h2 className="section-title">
                Твоя сцена.
                <br />
                <em>Твой голос.</em> Твой вечер.
              </h2>
              <p className="karaoke-lead">
                До 22:00 основной зал работает в формате «Ужин и караоке». В 22:00 сцена меняет жанр — а приватные караоке-комнаты второго этажа продолжают работать в собственном ритме.
              </p>
            </Reveal>

            <div className="karaoke-cards">
              {KARAOKE_CARDS.map((card, i) => (
                <Reveal key={card.title} delay={0.06 * i}>
                  <article className="karaoke-card">
                    <div className="karaoke-card-time">
                      <Music2 size={14} /> {card.time}
                    </div>
                    <div className="karaoke-card-body">
                      <h3>{card.title}</h3>
                      <p>{card.text}</p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>

            <Reveal delay={0.16}>
              <div className="karaoke-actions">
                <button
                  type="button"
                  className="btn btn-red btn-lg"
                  onClick={() => {
                    track('cta_click', { place: 'karaoke_room' });
                    openBooking({ format: 'private', zone: 'karaoke', time: '19:00', source: 'karaoke_room' });
                  }}
                >
                  Арендовать караоке-комнату <ArrowUpRight size={17} />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-lg"
                  onClick={() => {
                    track('cta_click', { place: 'karaoke_lounge' });
                    openBooking({ format: 'lounge', zone: 'hall', time: '19:00', source: 'karaoke_lounge' });
                  }}
                >
                  <Sparkles size={16} /> Стол на ужин и караоке
                </button>
              </div>
              <p className="karaoke-note">
                Приватная караоке-комната: 10 000 ₽/час · до 8 гостей · минимум 2 часа. Бронирование рекомендуется заранее. Стоимость и правила — из правил клуба.
              </p>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
