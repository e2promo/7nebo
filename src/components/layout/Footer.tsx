import { ArrowUpRight, Clock, Instagram, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { BRAND, PRIMARY_NAV_LINKS } from '../../data/content';
import { useBooking } from '../../context/BookingContext';
import { track } from '../../lib/analytics';
import { Logo } from '../ui/Logo';

function resolveHref(href: string): string {
  if (typeof window === 'undefined') return href;
  const onHome = window.location.pathname === '/' || window.location.pathname === '';
  if (!onHome && href.startsWith('#')) return `/${href}`;
  return href;
}

export function Footer({ onOpenRules }: { onOpenRules: () => void }) {
  const { openBooking } = useBooking();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer" id="contacts">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <a href={resolveHref('#top')} className="footer-logo" aria-label="7 НЕБО — наверх">
              <Logo />
            </a>
            <p className="footer-tagline">{BRAND.tagline}</p>
            <p className="footer-about">
              Театр, шоу-клуб, караоке и лаунж-бар в центре Донецка: ужин и караоке до 22:00, кабаре-шоу после 22:00, авторский бар, кальяны и приватные караоке-комнаты.
            </p>
            <div className="footer-badges">
              <span className="age-chip">18+</span>
              <span>Театр · Шоу-клуб · Караоке · Лаунж-бар</span>
            </div>
          </div>

          <div className="footer-col">
            <h4>Навигация</h4>
            <ul>
              {PRIMARY_NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <a href={resolveHref(l.href)}>{l.label}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col footer-col--info">
            <h4>Вечер в 7 НЕБО</h4>
            <ul className="footer-info">
              <li>
                <Clock size={15} />
                <span>
                  <strong>18:00–22:00</strong> — ужин и караоке: кухня, кальяны, открытый микрофон
                </span>
              </li>
              <li>
                <Clock size={15} />
                <span>
                  <strong>22:00+</strong> — кабаре-шоу: театрализованная программа, живой вокал, Go-Go
                </span>
              </li>
              <li>
                <MapPin size={15} />
                <span>
                  <strong>Донецк</strong>, центр города · 400 м² · два этажа · приватные караоке-комнаты
                </span>
              </li>
              <li>
                <Phone size={15} />
                <span>
                  Телефон: <a className="footer-phone" href={BRAND.phoneHref}>{BRAND.phone}</a>
                </span>
              </li>
              <li>
                <Instagram size={15} />
                <span>
                  Instagram: <a className="footer-phone" href={BRAND.instagramUrl} target="_blank" rel="noopener noreferrer">{BRAND.instagram}</a>
                </span>
              </li>
              <li>
                <ShieldCheck size={15} />
                <span>Вход с 18 лет при наличии документа, удостоверяющего личность</span>
              </li>
            </ul>
            <p className="footer-note">Точный адрес, условия бронирования и депозита озвучивает администратор при подтверждении заявки.</p>
          </div>

          <div className="footer-col footer-col--cta">
            <h4>Начать вечер</h4>
            <p>Оставьте заявку — администратор проверит детали и свяжется с вами.</p>
            <button
              type="button"
              className="btn btn-red btn-block"
              onClick={() => {
                track('cta_click', { place: 'footer' });
                openBooking({ source: 'footer' });
              }}
            >
              Забронировать вечер <ArrowUpRight size={16} />
            </button>
            <button type="button" className="footer-link-btn" onClick={onOpenRules}>
              Правила клуба
            </button>
            <a href="/admin" className="footer-link-btn footer-link-btn--muted">
              Вход для персонала
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {year} «7 НЕБО» — театр, шоу-клуб, караоке, лаунж-бар. Все права защищены.</span>
          <span>Информация на сайте не является публичной офертой. Условия и цены уточняйте у администратора.</span>
          <span>18+</span>
        </div>
      </div>
    </footer>
  );
}
