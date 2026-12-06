'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useOverlay } from '@/lib/hooks/use-overlay';
import { cn } from '@/lib/utils';

interface SideSheetProps {
  open: boolean;
  onClose: () => void;
  /** Accessible dialog name. */
  label: string;
  side?: 'left' | 'right';
  header: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** One slide-in panel used by the mobile menu, catalog filters and the shopping bag. */
export function SideSheet({
  open,
  onClose,
  label,
  side = 'left',
  header,
  footer,
  className,
  children,
}: SideSheetProps) {
  useOverlay(open, onClose);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const offscreen = side === 'left' ? '-100%' : '100%';

  // Portal to <body> so a blurred/sticky ancestor can never clip the fixed panel.
  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className={cn('fixed inset-0 z-50 flex', side === 'right' && 'justify-end')}
          role="dialog"
          aria-modal="true"
          aria-label={label}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink/35 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: offscreen }}
            animate={{ x: 0 }}
            exit={{ x: offscreen }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'relative z-10 flex h-full w-[88vw] max-w-sm flex-col bg-canvas shadow-[0_0_60px_rgba(38,35,32,0.18)]',
              className
            )}
          >
            <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
              <div className="min-w-0 flex-1">{header}</div>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${label.toLowerCase()}`}
                className="-mr-2 inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-cream hover:text-ink"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-6">{children}</div>
            {footer && (
              <div className="bg-cream/70 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
                {footer}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
