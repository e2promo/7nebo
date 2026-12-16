import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ScrollText, X } from 'lucide-react';
import { GUEST_RULES } from '../../data/rules';
import { useLockBodyScroll } from '../../lib/hooks';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export function RulesModal({ open, onClose }: RulesModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useLockBodyScroll(open);

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => dialogRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      prevFocus?.focus?.();
    };
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="modal-root modal-root--top" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
          <div className="modal-backdrop" onClick={onClose} />
          <motion.div
            ref={dialogRef}
            className="rules-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rules-title"
            tabIndex={-1}
            initial={{ opacity: 0, y: 30, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.985 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="rules-head">
              <div>
                <span className="eyebrow">
                  <ScrollText size={13} /> Документ · 18+
                </span>
                <h2 id="rules-title">
                  Правила клуба <em>«7 НЕБО»</em>
                </h2>
              </div>
              <button type="button" className="modal-close modal-close--static" onClick={onClose} aria-label="Закрыть правила клуба">
                <X size={20} />
              </button>
            </div>
            <div className="rules-body">
              <p className="rules-intro">
                Правила действуют для всех гостей клуба «7 НЕБО». Пребывание на территории клуба означает согласие с настоящими правилами. Актуальная версия доступна на сайте и у администратора.
              </p>
              {GUEST_RULES.map((section) => (
                <section key={section.title} className="rules-section">
                  <h3>{section.title}</h3>
                  {section.items.map((item) => (
                    <p key={item.slice(0, 24)}>{item}</p>
                  ))}
                </section>
              ))}
              <div className="rules-foot">
                <strong>18+</strong> Вход в клуб разрешён лицам, достигшим 18 лет, при наличии документа, удостоверяющего личность.
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
