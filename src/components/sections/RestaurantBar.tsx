import { ArrowUpRight, Wine } from 'lucide-react';
import { RESTAURANT_CARDS, type MenuItem } from '../../data/content';
import { useBooking } from '../../context/BookingContext';
import { track } from '../../lib/analytics';
import { Reveal } from '../ui/Reveal';
import { CocktailVideo } from '../ui/CocktailVideo';

const MENU_GROUPS: { id: MenuItem['category']; title: string; note: string }[] = [
  { id: 'kitchen', title: 'Кухня', note: 'Европейская и паназиатская' },
  { id: 'bar', title: 'Бар', note: 'Авторские коктейли' },
  { id: 'crazy', title: 'Крейзи-меню', note: 'После 22:00' },
  { id: 'hookah', title: 'Кальянное меню', note: 'До и после 22:00' },
];

export function RestaurantBar({ menu }: { menu: MenuItem[] }) {
  const { openBooking } = useBooking();
  const novelties = menu.filter((m) => m.isNew);
  const hasMenu = novelties.length > 0;

  return (
    <section id="kitchen" className="section kitchen">
      <div className="container">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Лаунж-бар</span>
            <h2 className="section-title">
              Вкус — <em>продолжение шоу</em>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="section-lead">
            <p>Европейская и паназиатская кухня, авторские коктейли с провокационной подачей и кальянное меню. Гастрономия здесь — часть сценария вечера.</p>
          </Reveal>
        </div>

        <div className="kitchen-grid">
          <div className="kitchen-copy">
            <div className="kitchen-cards">
              {RESTAURANT_CARDS.map((card, i) => (
                <Reveal key={card.id} delay={0.05 * i}>
                  <article className="kitchen-card">
                    <span className="kitchen-card-index">0{i + 1}</span>
                    <div className="kitchen-card-main">
                      <div className="kitchen-card-top">
                        <h3>{card.title}</h3>
                        <span>{card.subtitle}</span>
                      </div>
                      <p>{card.text}</p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>

            <Reveal delay={0.12}>
              <div className="menu-board" id="menu">
                <div className="menu-board-head">
                  <span className="eyebrow">
                    <Wine size={13} /> Гастрономическая карта
                  </span>
                  <h3>
                    Новинки <em>меню</em>
                  </h3>
                </div>

                {hasMenu ? (
                  <div className="menu-groups">
                    {MENU_GROUPS.map((group) => {
                      const items = novelties.filter((m) => m.category === group.id);
                      if (!items.length) return null;
                      return (
                        <div className="menu-group" key={group.id}>
                          <div className="menu-group-head">
                            <h4>{group.title}</h4>
                            <span>{group.note}</span>
                          </div>
                          <ul className="menu-list">
                            {items.map((item) => (
                              <li key={item.id} className={`menu-item ${item.image ? 'menu-item--with-photo' : ''}`}>
                                {item.image && (
                                  <img className="menu-item-photo" src={item.image} alt={item.name} loading="lazy" decoding="async" />
                                )}
                                <div className="menu-item-body">
                                  <div className="menu-item-row">
                                    <strong>{item.name}</strong>
                                    <i aria-hidden="true" />
                                    {item.price && <span className="menu-item-price">{item.price.replace(/\s*₽\s*$/u, '')}</span>}
                                  </div>
                                  {item.description && <p>{item.description}</p>}
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="menu-empty">
                    <p>
                      Гастрономическая карта обновляется ежедневно. Актуальные позиции кухни, бара и кальянного меню администратор подберёт и озвучит при подтверждении брони.
                    </p>
                  </div>
                )}

                <div className="menu-board-foot">
                  <p>Полная карта и цены — у администратора. Кальяны после 22:00 подаются в специально отведённых зонах по согласованию.</p>
                  <div className="menu-board-actions">
                    <a href="/menu" className="btn btn-ghost btn-sm">
                      Открыть меню с фото <ArrowUpRight size={15} />
                    </a>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        track('cta_click', { place: 'menu_board' });
                        openBooking({ format: 'lounge', zone: 'hall', time: '19:00', source: 'menu_board' });
                      }}
                    >
                      Уточнить меню при бронировании <ArrowUpRight size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          <Reveal className="kitchen-visual" delay={0.08} y={40}>
            <div className="kitchen-visual-frame">
              <div className="kitchen-visual-head">
                <span>Авторский бар</span>
                <span>7 НЕБО</span>
              </div>
              <div className="kitchen-visual-canvas">
                <CocktailVideo />
              </div>
              <div className="kitchen-visual-foot">
                <span className="kitchen-visual-dot" aria-hidden="true" />
                Авторские коктейли с провокационной подачей
              </div>
            </div>
            <div className="kitchen-visual-caption">Барная карта · авторские коктейли · 18+</div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
