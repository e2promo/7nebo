import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { NAV_LINKS, PRIMARY_NAV_LINKS } from '../../data/content';
import { useLockBodyScroll } from '../../lib/hooks';
import { track } from '../../lib/analytics';
import { useBooking } from '../../context/BookingContext';
import { Logo } from '../ui/Logo';

interface HeaderProps {
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  onOpenRules: () => void;
}

const SECONDARY = new Set(['#interior']);

/** На внутренних страницах якоря ведут на главную: «/#show» вместо «#show». */
function resolveHref(href: string): string {
  if (typeof window === 'undefined') return href;
  const onHome = window.location.pathname === '/' || window.location.pathname === '';
  if (!onHome && href.startsWith('#')) return `/${href}`;
  return href;
}

export function Header({ menuOpen, setMenuOpen, onOpenRules }: HeaderProps) {
  const { openBooking } = useBooking();
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const ids = ['philosophy', 'directions', 'show', 'kitchen', 'karaoke', 'flirt', 'private', 'interior', 'events', 'security'];
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!els.length || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) setActive(`#${visible.target.id}`);
      },
      { rootMargin: '-42% 0px -50% 0px', threshold: [0.01, 0.2, 0.5] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useLockBodyScroll(menuOpen);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen, setMenuOpen]);

  const handleBook = () => {
    setMenuOpen(false);
    track('cta_click', { place: 'header' });
    openBooking({ source: 'header' });
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''} ${menuOpen ? 'is-menu-open' : ''}`}>
        <div className="container header-inner">
          <a href={resolveHref('#top')} className="header-logo" aria-label="7 НЕБО — в начало страницы" onClick={closeMenu}>
            <Logo className="header-logo-svg" />
          </a>

          <nav className="main-nav" aria-label="Основная навигация">
            {PRIMARY_NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={resolveHref(link.href)}
                className={`nav-link ${active === link.href ? 'is-active' : ''} ${SECONDARY.has(link.href) ? 'nav-link--secondary' : ''}`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <span className="age-chip" title="Вход с 18 лет при наличии документа">
              18+
            </span>
            <button type="button" className="btn btn-silver btn-sm header-cta" onClick={handleBook}>
              Забронировать
            </button>
            <button
              type="button"
              className="burger"
              aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            className="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            role="dialog"
            aria-modal="true"
            aria-label="Меню сайта"
          >
            <div className="mobile-menu-glow" aria-hidden="true" />
            <div className="container mobile-menu-inner">
              <nav className="mobile-nav" aria-label="Мобильная навигация">
                {NAV_LINKS.map((link, i) => (
                  <motion.a
                    key={link.href}
                    href={resolveHref(link.href)}
                    className="mobile-nav-link"
                    onClick={closeMenu}
                    initial={{ opacity: 0, y: 26 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 12 }}
                    transition={{ delay: 0.05 + i * 0.045, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <span>0{i + 1}</span>
                    {link.label}
                    <ArrowUpRight size={18} />
                  </motion.a>
                ))}
              </nav>
              <motion.div
                className="mobile-menu-foot"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.42, duration: 0.4 }}
              >
                <button type="button" className="btn btn-silver btn-block" onClick={handleBook}>
                  Забронировать вечер
                </button>
                <div className="mobile-menu-meta">
                  <button
                    type="button"
                    className="inline-link"
                    onClick={() => {
                      closeMenu();
                      onOpenRules();
                    }}
                  >
                    Правила клуба
                  </button>
                  <span>18:00–22:00 ужин и караоке · 22:00+ кабаре</span>
                  <span>Донецк, проспект Ильича, 99Б · 18+</span>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
