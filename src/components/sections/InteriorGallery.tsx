import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Expand, Images, Play, X } from 'lucide-react';
import { INTERIOR_FALLBACK, type GalleryItem } from '../../data/content';
import { useLockBodyScroll } from '../../lib/hooks';
import { track } from '../../lib/analytics';
import { Reveal } from '../ui/Reveal';

gsap.registerPlugin(ScrollTrigger);

function splitCaption(caption: string): { title: string; text: string } {
  const idx = caption.indexOf(':');
  if (idx > 0) return { title: caption.slice(0, idx).trim(), text: caption.slice(idx + 1).trim() };
  return { title: caption, text: '' };
}

interface LightboxProps {
  items: GalleryItem[];
  open: boolean;
  startIndex: number;
  onClose: () => void;
}

function GalleryLightbox({ items, open, startIndex, onClose }: LightboxProps) {
  const [index, setIndex] = useState(startIndex);
  const closeRef = useRef<HTMLButtonElement>(null);
  useLockBodyScroll(open);

  useEffect(() => {
    if (open) setIndex(Math.min(startIndex, Math.max(0, items.length - 1)));
  }, [open, startIndex, items.length]);

  const go = useCallback(
    (dir: number) => {
      if (!items.length) return;
      setIndex((i) => (i + dir + items.length) % items.length);
    },
    [items.length],
  );

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const t = window.setTimeout(() => closeRef.current?.focus(), 80);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      prevFocus?.focus?.();
    };
  }, [open, go, onClose]);

  if (typeof document === 'undefined' || !items.length) return null;
  const current = items[Math.min(index, items.length - 1)];

  return createPortal(
    <AnimatePresence>
      {open && current && (
        <motion.div className="lightbox" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} role="dialog" aria-modal="true" aria-label="Галерея клуба 7 НЕБО">
          <div className="lightbox-top">
            <span className="lightbox-counter">
              {String(index + 1).padStart(2, '0')} <i>/</i> {String(items.length).padStart(2, '0')}
            </span>
            <button ref={closeRef} type="button" className="lightbox-close" onClick={onClose} aria-label="Закрыть галерею">
              <X size={22} />
            </button>
          </div>

          <div className="lightbox-stage">
            <button type="button" className="lightbox-nav lightbox-nav--prev" onClick={() => go(-1)} aria-label="Предыдущее изображение">
              <ChevronLeft size={28} />
            </button>
            <AnimatePresence mode="wait">
              <motion.figure
                key={current.id}
                className="lightbox-figure"
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              >
                {current.type === 'video' ? (
                  <video key={current.id} className="lightbox-media" src={current.url} poster={current.poster || undefined} controls autoPlay playsInline />
                ) : (
                  <img className="lightbox-media" src={current.url} alt={current.caption || '7 НЕБО'} />
                )}
                <figcaption>
                  <span>{current.category === 'interior' ? 'Интерьер' : current.category === 'bar' ? 'Бар' : 'Шоу'}</span>
                  <p>{current.caption}</p>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
            <button type="button" className="lightbox-nav lightbox-nav--next" onClick={() => go(1)} aria-label="Следующее изображение">
              <ChevronRight size={28} />
            </button>
          </div>

          <div className="lightbox-thumbs" role="tablist" aria-label="Миниатюры галереи">
            {items.map((it, i) => (
              <button
                key={it.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={it.caption || `Кадр ${i + 1}`}
                className={`lightbox-thumb ${i === index ? 'is-active' : ''}`}
                onClick={() => setIndex(i)}
              >
                {it.type === 'video' ? (
                  <>
                    {it.poster ? <img src={it.poster} alt="" loading="lazy" /> : <span className="lightbox-thumb-video" />}
                    <Play size={14} className="lightbox-thumb-play" />
                  </>
                ) : (
                  <img src={it.url} alt="" loading="lazy" decoding="async" />
                )}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function InteriorGallery({ gallery }: { gallery: GalleryItem[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const allItems = useMemo(() => (gallery.length ? gallery.filter((g) => g.published !== false) : INTERIOR_FALLBACK), [gallery]);
  const interiorItems = useMemo(() => {
    const list = allItems.filter((g) => g.category === 'interior');
    return list.length ? list : INTERIOR_FALLBACK;
  }, [allItems]);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const pin = pinRef.current;
    const bar = progressRef.current;
    if (!section || !track || !pin) return;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const getAmount = () => Math.max(0, track.scrollWidth - window.innerWidth + 40);
      const tween = gsap.to(track, {
        x: () => -getAmount(),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${getAmount()}`,
          scrub: 0.8,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (bar) gsap.set(bar, { scaleX: self.progress });
          },
        },
      });

      const panels = gsap.utils.toArray<HTMLElement>('.interior-panel', track);
      panels.forEach((panel) => {
        const img = panel.querySelector<HTMLElement>('.interior-panel-img');
        if (!img) return;
        gsap.fromTo(
          img,
          { xPercent: -5, scale: 1.1 },
          {
            xPercent: 5,
            scale: 1.03,
            ease: 'none',
            scrollTrigger: {
              trigger: panel,
              containerAnimation: tween,
              start: 'left right',
              end: 'right left',
              scrub: true,
            },
          },
        );
      });

      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    });

    return () => mm.revert();
  }, [interiorItems.length]);

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
    track('gallery_open', { index });
  };

  const findGlobalIndex = (item: GalleryItem) => {
    const i = allItems.findIndex((g) => g.id === item.id || g.url === item.url);
    return i >= 0 ? i : 0;
  };

  return (
    <section id="interior" className="interior" ref={sectionRef}>
      <div className="interior-pin" ref={pinRef}>
        <div className="container interior-head">
          <Reveal className="interior-head-copy">
            <span className="eyebrow">Интерьер</span>
            <h2 className="section-title">
              Пространство, в которое <em>хочется войти</em>
            </h2>
          </Reveal>
          <Reveal delay={0.08} className="interior-head-side">
            <p>Нео-барокко с элементами ар-деко: красный бархат, зеркальное золото, чёрный мрамор и драматический свет. 400 м², два этажа, две атмосферы — один вечер.</p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openLightbox(0)}>
              <Images size={15} /> Вся галерея <Expand size={14} />
            </button>
          </Reveal>
        </div>

        <div className="interior-track" ref={trackRef}>
          {interiorItems.map((item, i) => {
            const cap = splitCaption(item.caption);
            return (
              <article className="interior-panel" key={item.id}>
                <button type="button" className="interior-panel-media" onClick={() => openLightbox(findGlobalIndex(item))} aria-label={`Открыть фото: ${cap.title}`}>
                  <img className="interior-panel-img" src={item.url} alt={item.caption || 'Интерьер 7 НЕБО'} loading="lazy" decoding="async" />
                  <span className="interior-panel-shade" aria-hidden="true" />
                  <span className="interior-panel-zoom" aria-hidden="true">
                    <Expand size={16} /> Увеличить
                  </span>
                </button>
                <div className="interior-panel-info">
                  <span className="interior-panel-index">
                    0{i + 1} <i>/</i> 0{interiorItems.length}
                  </span>
                  <div>
                    <h3>{cap.title}</h3>
                    {cap.text && <p>{cap.text}</p>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="container interior-foot">
          <div className="interior-facts">
            <span>400 м²</span>
            <i />
            <span>Два этажа</span>
            <i />
            <span>Нео-барокко · ар-деко</span>
            <i />
            <span>Красный бархат · золото · зеркала</span>
          </div>
          <div className="interior-progress" aria-hidden="true">
            <span ref={progressRef} />
          </div>
          <span className="interior-swipe">Листайте вправо / влево</span>
        </div>
      </div>

      <GalleryLightbox items={allItems} open={lightboxOpen} startIndex={lightboxIndex} onClose={() => setLightboxOpen(false)} />
    </section>
  );
}
