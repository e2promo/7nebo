import { useEffect, useState } from 'react';
import { CalendarHeart, Menu, Phone } from 'lucide-react';
import { BRAND } from '../../data/content';
import { useBooking } from '../../context/BookingContext';
import { track } from '../../lib/analytics';

interface MobileBarProps {
  onOpenMenu: () => void;
  menuOpen: boolean;
}

/** Закреплённая мобильная панель: заметная кнопка бронирования всегда под рукой. */
export function MobileBar({ onOpenMenu, menuOpen }: MobileBarProps) {
  const { openBooking, isOpen } = useBooking();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const shown = visible && !menuOpen && !isOpen;

  return (
    <div className={`mobile-bar ${shown ? 'is-visible' : ''}`} aria-hidden={!shown}>
      <button type="button" className="mobile-bar-menu" onClick={onOpenMenu} tabIndex={shown ? 0 : -1}>
        <Menu size={18} />
        <span>Меню</span>
      </button>
      <a
        href={BRAND.phoneHref}
        className="mobile-bar-call"
        aria-label={`Позвонить: ${BRAND.phone}`}
        tabIndex={shown ? 0 : -1}
        onClick={() => track('cta_click', { place: 'mobile_bar_call' })}
      >
        <Phone size={17} />
        <span>Позвонить</span>
      </a>
      <button
        type="button"
        className="btn btn-silver mobile-bar-cta"
        onClick={() => {
          track('cta_click', { place: 'mobile_bar' });
          openBooking({ source: 'mobile_bar' });
        }}
        tabIndex={shown ? 0 : -1}
      >
        <CalendarHeart size={17} />
        Забронировать вечер
      </button>
    </div>
  );
}
