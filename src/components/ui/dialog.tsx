'use client';

import React, { useCallback } from 'react';
import { X } from 'lucide-react';
import { useOverlay } from '@/lib/hooks/use-overlay';
import { cn } from '@/lib/utils';

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  className,
  children,
}: ModalProps) {
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  useOverlay(open, close);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
        onClick={() => onOpenChange(false)}
      />
      <div
        className={cn(
          'relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-hairline bg-white p-6 shadow-xl',
          className
        )}
      >
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-md p-1 text-ink-muted hover:bg-cream hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
        {title && (
          <div className="mb-4 pr-7">
            <h2 className="text-lg font-semibold text-ink">{title}</h2>
            {description && (
              <p className="mt-1 text-sm text-ink-muted">{description}</p>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
