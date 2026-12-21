import { Component, lazy, Suspense, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useIsMobile, useWebGLSupport } from '../../lib/hooks';
import { Logo } from '../ui/Logo';

const HeroScene = lazy(() => import('./HeroScene'));

class SceneErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('[3D] Сцена hero недоступна, показан статичный вариант:', error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Статичная композиция-фолбэк: используется при отсутствии WebGL, ошибке сцены или reduced-motion. */
export function HeroStatic({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`hero-static ${compact ? 'hero-static--compact' : ''}`} aria-hidden="true">
      <div className="hero-static-glow" />
      <div className="hero-static-rings">
        <span />
        <span />
      </div>
      <div className="hero-static-logo">
        <Logo />
      </div>
      <div className="hero-static-dust">
        {Array.from({ length: 14 }).map((_, i) => (
          <i key={i} style={{ ['--i' as string]: i }} />
        ))}
      </div>
    </div>
  );
}

/** Адаптивный визуал hero: WebGL-сцена на десктопе и облегчённая сцена на смартфонах. */
export function HeroVisual() {
  const webgl = useWebGLSupport();
  const isMobile = useIsMobile();
  const reducedMotion = Boolean(useReducedMotion());

  if (!webgl) return <HeroStatic />;

  return (
    <SceneErrorBoundary fallback={<HeroStatic />}>
      <Suspense fallback={<HeroStatic compact />}>
        <HeroScene isMobile={isMobile} reducedMotion={reducedMotion} />
      </Suspense>
    </SceneErrorBoundary>
  );
}
