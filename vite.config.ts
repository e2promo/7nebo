import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vercel автоматически задаёт VERCEL_URL — используем его как запасной
// публичный адрес, чтобы canonical не стал localhost даже без SITE_URL.
const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';
const hasSiteUrl = Boolean(process.env.SITE_URL || vercelUrl);
const siteUrl = (process.env.SITE_URL || vercelUrl || 'http://localhost:3000').replace(/\/+$/, '');

if (!hasSiteUrl && process.env.NODE_ENV === 'production') {
  console.warn('[seo] SITE_URL не задан — плейсхолдеры останутся в dist/index.html и будут подставлены сервером во время запроса. Для статического хостинга задайте SITE_URL при сборке (см. DEPLOY.md).');
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: '7nebo-site-url',
      transformIndexHtml(html) {
        // В dev всегда подставляем локальный адрес. В production без SITE_URL
        // оставляем плейсхолдер: server/index.js заменит его на реальный адрес
        // при каждом запросе, поэтому canonical не окажется localhost.
        if (hasSiteUrl || process.env.NODE_ENV !== 'production') {
          html = html.replaceAll('__SITE_URL__', siteUrl);
        }

        // Критические стили первого экрана уже инлайновые в index.html.
        // Основной CSS грузим асинхронно, чтобы он не блокировал первую отрисовку
        // на медленном интернете (FCP ~1.5c вместо ~10c).
        html = html.replace(
          /<link rel="stylesheet"[^>]*href="[^"]+\.css"[^>]*>/g,
          (tag) => tag.replace('<link ', '<link media="print" onload="this.media=\'all\'" '),
        );

        return html;
      },
    },
  ],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('three') || id.includes('@react-three')) return 'three-vendor';
          if (id.includes('gsap')) return 'motion-vendor';
          if (id.includes('framer-motion') || id.includes('motion-dom')) return 'ui-motion';
          return undefined;
        },
      },
    },
  },
});
