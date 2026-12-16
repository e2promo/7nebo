import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { FAQ_ITEMS } from '../../data/content';
import { Reveal } from '../ui/Reveal';

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  const reduced = useReducedMotion();

  return (
    <section id="faq" className="section faq">
      <div className="container faq-grid">
        <Reveal className="faq-head">
          <span className="eyebrow">Вопросы и ответы</span>
          <h2 className="section-title">
            Коротко <em>о главном</em>
          </h2>
          <p>Собрали то, что чаще всего спрашивают перед первым визитом. Полные условия — в правилах клуба и у администратора.</p>
        </Reveal>

        <Reveal className="faq-list" delay={0.08}>
          {FAQ_ITEMS.map((item, i) => {
            const isOpen = open === i;
            return (
              <div className={`faq-item ${isOpen ? 'is-open' : ''}`} key={item.q}>
                <button type="button" className="faq-question" aria-expanded={isOpen} aria-controls={`faq-answer-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
                  <span>{item.q}</span>
                  <i aria-hidden="true">
                    <Plus size={18} />
                  </i>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={`faq-answer-${i}`}
                      className="faq-answer"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: reduced ? 0.1 : 0.35, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <p>{item.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}
