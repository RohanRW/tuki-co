import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none',
  {
    variants: {
      variant: {
        default:
          'bg-terracotta text-white shadow-[0_1px_2px_rgba(38,35,32,0.08)] hover:bg-terracotta-hover hover:shadow-[0_6px_18px_rgba(214,109,91,0.24)]',
        primaryDark:
          'bg-ink text-white shadow-[0_1px_2px_rgba(38,35,32,0.12)] hover:bg-ink/90 hover:shadow-[0_6px_18px_rgba(38,35,32,0.18)]',
        outline:
          'border border-hairline bg-white text-ink shadow-[0_1px_2px_rgba(38,35,32,0.03)] hover:border-ink-subtle/60 hover:bg-cream/80',
        secondary: 'bg-cream text-ink hover:bg-hairline/70',
        ghost: 'text-ink hover:bg-cream',
        destructive: 'bg-red-600 text-white shadow-sm hover:bg-red-700',
        link: 'text-terracotta-ink underline-offset-4 hover:underline active:scale-100',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-11 rounded-lg px-6 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, children, disabled, ...props }, ref) => {
    if (asChild) {
      return (
        <Slot
          className={cn(buttonVariants({ variant, size, className }))}
          ref={ref}
          {...props}
        >
          {children}
        </Slot>
      );
    }
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin" />}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

export { buttonVariants };
