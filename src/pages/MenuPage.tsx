import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Expand, UtensilsCrossed, X } from 'lucide-react';
import { type MenuItem } from '../data/content';
import { api } from '../lib/api';
import { useLockBodyScroll } from '../lib/hooks';
import { initAnalytics, track, trackPageView } from '../lib/analytics';
import { BookingProvider, useBooking } from '../context/BookingContext';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { MobileBar } from '../components/layout/MobileBar';
import { RulesModal } from '../components/ui/RulesModal';
import { Reveal } from '../components/ui/Reveal';

const MENU_GROUPS: { id: MenuItem['category']; title: string; note: string }[] = [
  { id: 'bar', title: 'Бар', note: 'Барная карта' },
  { id: 'kitchen', title: 'Кухня', note: 'Европейская и паназиатская' },
  { id: 'crazy', title: 'Крейзи-меню', note: 'После 22:00' },
  { id: 'hookah', title: 'Кальянное меню', note: 'До и после 22:00' },
];

const SECTION_NOTES: Record<string, string> = {
  'Стейк и гриль':
    'Цена за 100 г. Минимальная порция — 200 г. Степени прожарки: Rare — обжаренный снаружи, красный внутри; Medium Rare — обжаренный снаружи, красно-розовый внутри; Medium — хорошо обжаренный снаружи, розовый внутри; Medium Well — сильно обжаренный снаружи, светло-розовый внутри.',
  'Классические': 'Идеальный баланс вкуса и густого дыма',
  'На молоке': 'Нежный вкус и мягкий дым',
  'На вине': 'Богатый аромат и глубокий вкус',
  'На фруктах': 'Натуральная подача и яркий вкус',
  'Караоке': '1-й этаж / с 18:00 и после 22:00',
  'Кабаре и флирт':
    'С 22:00. Заказ принимает официант или менеджер смены. Оплата отдельно от основного счёта. Администрация вправе отказать в заказе, если он нарушает правила клуба или закон.',
  'Приватные форматы':
    '2-й этаж. Приваты и аква-шоу проходят в специальных комнатах с согласия артисток. Съёмка запрещена. Администратор дежурит за дверью. Приват без прикосновений. При нарушении правил сеанс прекращается без возврата денег.',
  'Аква-шоу': 'За панорамным стеклом. За аква-шоу гости наблюдают из зоны просмотра.',
};

/** Убирает знак рубля из старых CMS-записей: в меню цены показываем без «₽». */
function formatMenuPrice(price?: string): string {
  return (price || '').replace(/\s*₽\s*$/u, '').trim();
}

function groupMenuItems(items: MenuItem[], fallback: string) {
  const groups = new Map<string, MenuItem[]>();
  for (const item of items) {
    const section = item.section?.trim() || item.description?.trim() || fallback;
    const group = groups.get(section) || [];
    group.push(item);
    groups.set(section, group);
  }
  return [...groups.entries()].map(([title, groupItems]) => ({ title, items: groupItems }));
}

/** Лайтбокс фото блюда: открывается по клику на карточку и разворачивает снимок в полный размер. */
function MenuPhotoLightbox({
  items,
  index,
  onClose,
  onIndex,
}: {
  items: MenuItem[];
  index: number | null;
  onClose: () => void;
  onIndex: (i: number) => void;
}) {
  useLockBodyScroll(index !== null);
  const open = index !== null && items.length > 0;
  const current = open ? items[Math.min(index as number, items.length - 1)] : null;

  const go = useCallback(
    (dir: number) => {
      if (index === null || !items.length) return;
      onIndex((index + dir + items.length) % items.length);
    },
    [index, items.length, onIndex],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, go, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && current && (
        <motion.div
          className="lightbox menu-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-label={current.name}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <div className="lightbox-top">
            <span className="lightbox-counter">
              {String((index as number) + 1).padStart(2, '0')} <i>/</i> {String(items.length).padStart(2, '0')}
            </span>
            <button type="button" className="lightbox-close" onClick={onClose} aria-label="Закрыть фото">
              <X size={22} />
            </button>
          </div>

          <div className="lightbox-stage">
            {items.length > 1 && (
              <button type="button" className="lightbox-nav lightbox-nav--prev" onClick={() => go(-1)} aria-label="Предыдущее фото">
                <ChevronLeft size={28} />
              </button>
            )}
            <AnimatePresence mode="wait">
              <motion.figure
                key={current.id}
                className="lightbox-figure menu-lightbox-figure"
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              >
                <img className="lightbox-media menu-lightbox-media" src={current.image} alt={current.name} />
                <figcaption>
                  <span>{MENU_GROUPS.find((g) => g.id === current.category)?.title || 'Меню'}</span>
                  <p>{current.name}</p>
                  {current.price && <em>{formatMenuPrice(current.price)}</em>}
                </figcaption>
              </motion.figure>
            </AnimatePresence>
            {items.length > 1 && (
              <button type="button" className="lightbox-nav lightbox-nav--next" onClick={() => go(1)} aria-label="Следующее фото">
                <ChevronRight size={28} />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function MenuPageInner({ onOpenRules }: { onOpenRules: () => void }) {
  const { openBooking } = useBooking();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set(['kitchen']));

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  useEffect(() => {
    let alive = true;
    api
      .getContent()
      .then((res) => {
        if (!alive || !res) return;
        setMenu(Array.isArray(res.menu) ? res.menu : []);
        initAnalytics(res.analytics || {});
      })
      .catch(() => {
        /* меню остаётся пустым — показываем заглушку */
      })
      .finally(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    trackPageView();
  }, []);

  const withPhoto = useMemo(() => menu.filter((m) => Boolean(m.image)), [menu]);

  const openPhoto = (item: MenuItem) => {
    const i = withPhoto.findIndex((m) => m.id === item.id);
    if (i < 0) return;
    track('menu_photo_open', { id: item.id });
    setPhotoIndex(i);
  };

  const book = (source: string) => {
    track('cta_click', { place: source });
    openBooking({ format: 'lounge', zone: 'hall', time: '19:00', source });
  };

  return (
    <>
      <a className="skip-link" href="#menu-page">
        Перейти к содержанию
      </a>
      <Header menuOpen={menuOpen} setMenuOpen={setMenuOpen} onOpenRules={onOpenRules} />
      <main className="menu-page" id="menu-page">
        <div className="container">
          <div className="menu-page-head">
            <Reveal>
              <span className="eyebrow">Меню · 7 НЕБО</span>
              <h1 className="section-title">
                Гастрономическая <em>карта</em>
              </h1>
            </Reveal>
            <Reveal delay={0.08} className="section-lead">
              <p>Кухня, авторский бар, крейзи-меню и кальянная карта. Разворачивайте разделы, чтобы посмотреть позиции, и нажимайте на фото, чтобы рассмотреть их в полном размере.</p>
            </Reveal>
          </div>
          <p className="menu-page-currency">Цены в российских рублях.</p>

          {!loaded ? (
            <div className="menu-page-empty">
              <p>Загружаем меню…</p>
            </div>
          ) : menu.length === 0 ? (
            <div className="menu-page-empty">
              <UtensilsCrossed size={26} />
              <h2>Меню пока не опубликовано</h2>
              <p>Актуальные позиции кухни, бара и кальянного меню администратор подберёт и озвучит при подтверждении брони.</p>
              <button type="button" className="btn btn-red btn-lg" onClick={() => book('menu_page_empty')}>
                Уточнить меню при бронировании <ArrowUpRight size={17} />
              </button>
            </div>
          ) : (
            <div className="menu-page-groups">
              {MENU_GROUPS.map((group) => {
                const items = menu.filter((m) => m.category === group.id);
                const isOpen = openGroups.has(group.id);
                const subgroups = groupMenuItems(items, group.title);
                return (
                  <section className={`menu-page-group ${isOpen ? 'is-open' : ''}`} key={group.id}>
                    <button
                      type="button"
                      className="menu-page-group-head menu-accordion-trigger"
                      aria-expanded={isOpen}
                      aria-controls={`menu-group-${group.id}`}
                      onClick={() => toggleGroup(group.id)}
                    >
                      <span className="menu-accordion-title">
                        <h2>{group.title}</h2>
                        <span>{group.note}</span>
                      </span>
                      <span className="menu-accordion-meta">
                        {items.length ? `${items.length} поз.` : 'Скоро'}
                        <ChevronDown size={20} className="menu-accordion-icon" aria-hidden="true" />
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={`menu-group-${group.id}`}
                          className="menu-accordion-panel"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: 'easeOut' }}
                        >
                          <div className="menu-accordion-inner">
                            {items.length === 0 ? (
                              <p className="menu-accordion-empty">
                                Раздел скоро появится. Актуальные позиции уточняйте у администратора.
                              </p>
                            ) : (
                              <div className="menu-page-subgroups">
                                {subgroups.map((subgroup) => (
                                  <div className="menu-page-subgroup" key={subgroup.title}>
                                    <div className="menu-page-subgroup-head">
                                      <h3>{subgroup.title}</h3>
                                    </div>
                                    {SECTION_NOTES[subgroup.title] && (
                                      <p className="menu-subgroup-note">{SECTION_NOTES[subgroup.title]}</p>
                                    )}
                                    <div className="menu-page-grid">
                                      {subgroup.items.map((item) => (
                                        <article className={`menu-card ${item.image ? '' : 'menu-card--text'}`} key={item.id}>
                                          {item.image && (
                                            <button
                                              type="button"
                                              className="menu-card-media"
                                              onClick={() => openPhoto(item)}
                                              aria-label={`Открыть фото: ${item.name}`}
                                            >
                                              <img src={item.image} alt={item.name} loading="lazy" decoding="async" />
                                              <span className="menu-card-zoom" aria-hidden="true">
                                                <Expand size={16} />
                                              </span>
                                            </button>
                                          )}
                                          <div className="menu-card-body">
                                            <div className="menu-card-row">
                                              <h3>{item.name}</h3>
                                              {item.price && <span className="menu-card-price">{formatMenuPrice(item.price)}</span>}
                                            </div>
                                            {item.description && item.description !== subgroup.title && <p>{item.description}</p>}
                                          </div>
                                        </article>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </section>
                );
              })}
            </div>
          )}

          <div className="menu-page-foot">
            <p>Полная карта и цены — у администратора. Кальяны после 22:00 подаются в специально отведённых зонах по согласованию.</p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => book('menu_page')}>
              Забронировать стол <ArrowUpRight size={15} />
            </button>
          </div>
        </div>
      </main>
      <Footer onOpenRules={onOpenRules} />
      <MobileBar onOpenMenu={() => setMenuOpen(true)} menuOpen={menuOpen} />
      <MenuPhotoLightbox items={withPhoto} index={photoIndex} onClose={() => setPhotoIndex(null)} onIndex={setPhotoIndex} />
    </>
  );
}

export function MenuPage() {
  const [rulesOpen, setRulesOpen] = useState(false);
  const openRules = useCallback(() => setRulesOpen(true), []);
  return (
    <BookingProvider onOpenRules={openRules}>
      <MenuPageInner onOpenRules={openRules} />
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </BookingProvider>
  );
}
