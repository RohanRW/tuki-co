'use client';

import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface QuantityStepperProps {
  value: number;
  onDecrease: () => void;
  onIncrease: () => void;
  canDecrease: boolean;
  canIncrease: boolean;
  size?: 'sm' | 'lg';
  className?: string;
  valueTestId?: string;
}

/** Shared − / qty / + control used in the bag drawer, bag page and product page. */
export function QuantityStepper({
  value,
  onDecrease,
  onIncrease,
  canDecrease,
  canIncrease,
  size = 'sm',
  className,
  valueTestId,
}: QuantityStepperProps) {
  const button = cn(
    'inline-flex items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-cream hover:text-ink disabled:pointer-events-none disabled:opacity-35',
    size === 'lg' ? 'h-11 w-11' : 'h-8 w-8'
  );
  const icon = size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full bg-white ring-1 ring-hairline',
        size === 'lg' ? 'h-12 px-0.5' : 'h-9 px-0.5',
        className
      )}
    >
      <button
        type="button"
        disabled={!canDecrease}
        onClick={onDecrease}
        aria-label="Decrease quantity"
        className={button}
      >
        <Minus className={icon} />
      </button>
      <span
        data-testid={valueTestId}
        className={cn(
          'text-center font-semibold tabular-nums text-ink',
          size === 'lg' ? 'min-w-[36px] text-sm' : 'min-w-[28px] text-xs'
        )}
      >
        {value}
      </span>
      <button
        type="button"
        disabled={!canIncrease}
        onClick={onIncrease}
        aria-label="Increase quantity"
        className={button}
      >
        <Plus className={icon} />
      </button>
    </div>
  );
}
