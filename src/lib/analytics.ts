/** Lightweight analytics facade: Yandex.Metrika, GA4 and dataLayer. Scripts load only when IDs are set in CMS. */

declare global {
  interface Window {
    dataLayer?: unknown[];
    ym?: ((id: number, action: string, goal?: string, params?: Record<string, unknown>) => void) & { a?: unknown[][]; l?: number };
    gtag?: (...args: unknown[]) => void;
  }
}

let ymId: number | null = null;
let gaId = '';
let initialized = false;

function injectScript(src: string, async = true) {
  const s = document.createElement('script');
  s.src = src;
  s.async = async;
  document.head.appendChild(s);
  return s;
}

export function initAnalytics(config?: { yandexMetrikaId?: string; googleAnalyticsId?: string }) {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') return;
  initialized = true;
  const ymRaw = (config?.yandexMetrikaId || '').replace(/\D/g, '');
  gaId = (config?.googleAnalyticsId || '').trim();
  window.dataLayer = window.dataLayer || [];

  if (ymRaw) {
    ymId = Number(ymRaw);
    window.ym =
      window.ym ||
      function (...args: unknown[]) {
        (window.ym!.a = window.ym!.a || []).push(args);
      };
    window.ym.l = Date.now();
    injectScript(`https://mc.yandex.ru/metrika/tag.js`);
    window.ym(ymId, 'init', undefined, {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: false,
    });
  }

  if (gaId) {
    injectScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`);
    window.gtag =
      window.gtag ||
      function (...args: unknown[]) {
        window.dataLayer!.push(args);
      };
    window.gtag('js', new Date());
    window.gtag('config', gaId, { send_page_view: false });
  }
}

export function track(event: string, params: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
  if (ymId && typeof window.ym === 'function') {
    try {
      window.ym(ymId, 'reachGoal', event, params);
    } catch {
      /* noop */
    }
  }
  if (gaId && typeof window.gtag === 'function') {
    window.gtag('event', event, params);
  }
}

export function trackPageView() {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: 'page_view', page: '/', title: document.title });
  if (ymId && typeof window.ym === 'function') {
    try {
      window.ym(ymId, 'hit', '/');
    } catch {
      /* noop */
    }
  }
  if (gaId && typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', { page_title: document.title, page_location: window.location.href });
  }
}
