import { useEffect, useRef } from 'react';

interface InViewVideoProps {
  mp4: string;
  webm?: string;
  poster: string;
  className?: string;
}

/**
 * Фоновое видео секции: без звука, по циклу, только пока блок находится
 * в зоне видимости. MP4 — основной источник, WebM — резерв.
 */
export function InViewVideo({ mp4, webm, poster, className = '' }: InViewVideoProps) {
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
    <div ref={wrapRef} className={`inview-video ${className}`.trim()} aria-hidden="true">
      <video
        ref={videoRef}
        className="inview-video-el"
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
      >
        <source src={mp4} type="video/mp4" />
        {webm && <source src={webm} type="video/webm" />}
      </video>
    </div>
  );
}
