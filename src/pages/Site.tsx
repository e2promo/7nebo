import { useEffect, useState } from 'react';
import { FALLBACK_EVENTS, FALLBACK_GALLERY, type ShowEvent, type SiteContent } from '../data/content';
import { api } from '../lib/api';
import { initAnalytics, trackPageView } from '../lib/analytics';
import { BookingProvider } from '../context/BookingContext';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { MobileBar } from '../components/layout/MobileBar';
import { ScrollProgress } from '../components/layout/ScrollProgress';
import { Hero } from '../components/sections/Hero';
import { Marquee } from '../components/ui/Marquee';
import { Philosophy } from '../components/sections/Philosophy';
import { Directions } from '../components/sections/Directions';
import { ShowProgram } from '../components/sections/ShowProgram';
import { RestaurantBar } from '../components/sections/RestaurantBar';
import { Karaoke } from '../components/sections/Karaoke';
import { FlirtFactor } from '../components/sections/FlirtFactor';
import { PrivateSpaces } from '../components/sections/PrivateSpaces';
import { InteriorGallery } from '../components/sections/InteriorGallery';
import { Events } from '../components/sections/Events';
import { Security } from '../components/sections/Security';
import { FAQ } from '../components/sections/FAQ';
import { FinalCta } from '../components/sections/FinalCta';
import { RulesModal } from '../components/ui/RulesModal';

declare global {
  interface Window {
    __INITIAL_EVENTS__?: ShowEvent[];
  }
}

const INITIAL_EVENTS =
  typeof window !== 'undefined' && Array.isArray(window.__INITIAL_EVENTS__) && window.__INITIAL_EVENTS__.length
    ? window.__INITIAL_EVENTS__
    : FALLBACK_EVENTS;

const INITIAL_CONTENT: SiteContent = {
  events: INITIAL_EVENTS,
  menu: [],
  gallery: FALLBACK_GALLERY,
  analytics: {},
};

export function Site() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [content, setContent] = useState<SiteContent>(INITIAL_CONTENT);

  useEffect(() => {
    let alive = true;
    api
      .getContent()
      .then((res) => {
        if (!alive || !res) return;
        setContent({
          events: Array.isArray(res.events) ? res.events : [],
          menu: Array.isArray(res.menu) ? res.menu : [],
          gallery: Array.isArray(res.gallery) ? res.gallery : [],
          analytics: res.analytics || {},
        });
      })
      .catch(() => {
        /* оставляем статичный контент-фолбэк, сайт продолжает работать */
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    initAnalytics(content.analytics);
    trackPageView();
  }, [content.analytics]);

  const openRules = () => setRulesOpen(true);

  return (
    <BookingProvider onOpenRules={openRules}>
      <a className="skip-link" href="#philosophy">
        Перейти к содержанию
      </a>
      <ScrollProgress />
      <Header menuOpen={menuOpen} setMenuOpen={setMenuOpen} onOpenRules={openRules} />
      <main>
        <Hero />
        <Marquee />
        <Philosophy />
        <Directions />
        <ShowProgram events={content.events} />
        <RestaurantBar menu={content.menu} />
        <Karaoke />
        <FlirtFactor />
        <PrivateSpaces />
        <InteriorGallery gallery={content.gallery} />
        <Events />
        <Security onOpenRules={openRules} />
        <FAQ />
        <FinalCta onOpenRules={openRules} />
      </main>
      <Footer onOpenRules={openRules} />
      <MobileBar onOpenMenu={() => setMenuOpen(true)} menuOpen={menuOpen} />
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </BookingProvider>
  );
}
