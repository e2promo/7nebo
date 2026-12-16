import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { BookingFormat, BookingZone } from '../data/content';
import { track } from '../lib/analytics';
import { BookingModal } from '../components/booking/BookingModal';

export interface BookingPrefill {
  format?: BookingFormat;
  zone?: BookingZone;
  time?: string;
  date?: string;
  guests?: number;
  occasion?: string;
  wishes?: string;
  source?: string;
}

interface BookingContextValue {
  openBooking: (prefill?: BookingPrefill) => void;
  closeBooking: () => void;
  isOpen: boolean;
}

const BookingContext = createContext<BookingContextValue | null>(null);

export function useBooking(): BookingContextValue {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBooking must be used inside BookingProvider');
  return ctx;
}

export function BookingProvider({ children, onOpenRules }: { children: ReactNode; onOpenRules?: () => void }) {
  const [state, setState] = useState<{ open: boolean; prefill: BookingPrefill; key: number }>({ open: false, prefill: {}, key: 0 });

  const openBooking = useCallback((prefill: BookingPrefill = {}) => {
    track('booking_open', { source: prefill.source || 'unknown', format: prefill.format || 'any' });
    setState((s) => ({ open: true, prefill, key: s.key + 1 }));
  }, []);

  const closeBooking = useCallback(() => setState((s) => ({ ...s, open: false })), []);

  const value = useMemo(() => ({ openBooking, closeBooking, isOpen: state.open }), [openBooking, closeBooking, state.open]);

  return (
    <BookingContext.Provider value={value}>
      {children}
      <BookingModal open={state.open} prefill={state.prefill} instanceKey={state.key} onClose={closeBooking} onOpenRules={onOpenRules} />
    </BookingContext.Provider>
  );
}
