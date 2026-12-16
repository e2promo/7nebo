import { useEffect, useRef, useState, type ReactNode } from 'react';

interface InViewProps {
  children: ReactNode;
  className?: string;
  rootMargin?: string;
  once?: boolean;
}

/** Монтирует тяжёлый контент (3D, видео) только когда он приближается к области просмотра. */
export function InView({ children, className, rootMargin = '240px', once = true }: InViewProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          setVisible(true);
          if (once) io.disconnect();
        } else if (!once) {
          setVisible(false);
        }
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin, once]);

  return (
    <div ref={ref} className={className}>
      {visible ? children : null}
    </div>
  );
}
