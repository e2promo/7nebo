import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight, Expand, UtensilsCrossed, X } from 'lucide-react';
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
  { id: 'kitchen', title: 'Кухня', note: 'Европейская и паназиатская' },
  { id: 'bar', title: 'Бар', note: 'Авторские коктейли' },
  { id: 'hookah', title: 'Кальянное меню', note: 'До и после 22:00' },
];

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
                  {current.price && <em>{current.price}</em>}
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
              <p>Кухня, авторский бар и кальянное меню. Нажмите на фото блюда или коктейля, чтобы рассмотреть его в полном размере.</p>
            </Reveal>
          </div>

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
                if (!items.length) return null;
                return (
                  <section className="menu-page-group" key={group.id}>
                    <div className="menu-page-group-head">
                      <h2>{group.title}</h2>
                      <span>{group.note}</span>
                    </div>
                    <div className="menu-page-grid">
                      {items.map((item) => (
                        <article className="menu-card" key={item.id}>
                          {item.image ? (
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
                          ) : (
                            <div className="menu-card-media menu-card-media--empty" aria-hidden="true">
                              <UtensilsCrossed size={22} />
                            </div>
                          )}
                          <div className="menu-card-body">
                            <div className="menu-card-row">
                              <h3>{item.name}</h3>
                              {item.price && <span className="menu-card-price">{item.price}</span>}
                            </div>
                            {item.description && <p>{item.description}</p>}
                          </div>
                        </article>
                      ))}
                    </div>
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
