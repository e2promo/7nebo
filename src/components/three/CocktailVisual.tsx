import { Component, lazy, Suspense, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useWebGLSupport } from '../../lib/hooks';
import { InView } from '../ui/InView';

const CocktailScene = lazy(() => import('./CocktailScene'));

class CocktailBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('[3D] 3D-коктейль недоступен, показан статичный вариант:', error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function CocktailFallback() {
  return (
    <div className="cocktail-fallback" aria-hidden="true">
      <div className="cocktail-fallback-ring cocktail-fallback-ring--1" />
      <div className="cocktail-fallback-ring cocktail-fallback-ring--2" />
      <div className="cocktail-fallback-mark">7</div>
      <span>Авторский бар</span>
    </div>
  );
}

/** 3D-бокал с авторским коктейлем: грузится лениво, при ошибке WebGL показывает статичный вариант. */
export function CocktailVisual() {
  const webgl = useWebGLSupport();
  const reducedMotion = Boolean(useReducedMotion());
  if (!webgl) return <CocktailFallback />;

  return (
    <CocktailBoundary fallback={<CocktailFallback />}>
      <InView className="cocktail-canvas-wrap">
        <Suspense fallback={<CocktailFallback />}>
          <CocktailScene reducedMotion={reducedMotion} />
        </Suspense>
      </InView>
    </CocktailBoundary>
  );
}
