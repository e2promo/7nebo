import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Только нужные начертания и подмножества (кириллица + латиница) —
// вместо 50 @font-face правил получаем 16 и не грузим греческий/вьетнамский.
import '@fontsource/cormorant-garamond/cyrillic-500.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/cyrillic-500-italic.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/cormorant-garamond/cyrillic-600.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/cyrillic-600-italic.css';
import '@fontsource/cormorant-garamond/latin-600-italic.css';
import '@fontsource/manrope/cyrillic-400.css';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/cyrillic-500.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/cyrillic-600.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/cyrillic-700.css';
import '@fontsource/manrope/latin-700.css';

import './styles/base.css';
import './styles/layout.css';
import './styles/three.css';
import './styles/sections.css';
import './styles/modals.css';

import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

function hideBoot() {
  const boot = document.getElementById('boot');
  if (!boot) return;
  boot.classList.add('done');
  window.setTimeout(() => boot.remove(), 750);
}

// Скрываем заставку как только React отрисовал первый кадр. Шрифты подгрузятся
// через font-display:swap — ждать их перед показом контента не нужно.
window.requestAnimationFrame(() => window.setTimeout(hideBoot, 60));
// Предохранитель на случай, если rAF не сработал (фоновая вкладка).
window.setTimeout(hideBoot, 600);
