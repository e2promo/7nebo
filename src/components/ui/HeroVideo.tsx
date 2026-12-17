import { useEffect, useRef, useState } from 'react';

const HERO_FINAL = '/images/hero-final.webp';

/**
 * Фон стартового экрана: видео запускается автоматически при входе
 * и плавно завершается изображением заказчика.
 * MP4 — основной источник, WebM — резерв для браузеров без H.264.
 */
export function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ended, setEnded] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    const attempt = () => {
      if (!video.paused) return;
      const result = video.play();
      if (result && typeof result.catch === 'function') result.catch(() => undefined);
    };

    attempt();
    // Некоторые встроенные браузеры разрешают воспроизведение только после
    // события страницы или первого касания — повторяем попытку без кнопки.
    window.addEventListener('load', attempt);
    window.addEventListener('pageshow', attempt);
    document.addEventListener('visibilitychange', attempt);
    window.addEventListener('pointerdown', attempt, { passive: true });
    window.addEventListener('keydown', attempt);

    return () => {
      window.removeEventListener('load', attempt);
      window.removeEventListener('pageshow', attempt);
      document.removeEventListener('visibilitychange', attempt);
      window.removeEventListener('pointerdown', attempt);
      window.removeEventListener('keydown', attempt);
    };
  }, []);

  return (
    <div className="hero-video-bg" aria-hidden="true">
      <video
        ref={videoRef}
        className={`hero-video ${ready ? 'is-ready' : ''}`}
        poster={HERO_FINAL}
        autoPlay
        muted
        playsInline
        preload="metadata"
        onLoadedData={() => setReady(true)}
        onEnded={() => setEnded(true)}
      >
        <source src="/video/hero-fast.mp4" type="video/mp4" />
        <source src="/video/hero-fast.webm" type="video/webm" />
      </video>
      <div
        className={`hero-video-final ${ended ? 'is-visible' : ''}`}
        style={{ backgroundImage: `url(${HERO_FINAL})` }}
      />
    </div>
  );
}
