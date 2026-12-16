import { useEffect, useRef } from 'react';

/**
 * Видео авторского бара. Запускается без звука при появлении в зоне видимости
 * и останавливается вне экрана, чтобы не расходовать ресурсы.
 */
export function CocktailVideo() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const video = videoRef.current;
    if (!wrap || !video) return;

    video.muted = true;
    const play = () => {
      const attempt = video.play();
      if (attempt && typeof attempt.catch === 'function') attempt.catch(() => undefined);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) play();
        else video.pause();
      },
      { threshold: 0.08, rootMargin: '80px' },
    );

    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="cocktail-video-wrap" aria-hidden="true">
      <video
        ref={videoRef}
        className="cocktail-video"
        poster="/images/cocktail-poster.webp"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
      >
        <source src="/video/cocktail.mp4" type="video/mp4" />
        <source src="/video/cocktail.webm" type="video/webm" />
      </video>
    </div>
  );
}
