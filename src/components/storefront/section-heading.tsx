import { cn } from '@/lib/utils';

export function SectionHeading({
  title,
  subtitle,
  className,
}: {
  title: string;
  subtitle?: string;
  className?: string;
}) {
  return (
    <div className={cn('mx-auto max-w-xl text-center', className)}>
      <h2 className="font-serif text-[30px] font-medium italic leading-tight tracking-tight text-ink sm:text-[38px]">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-2 text-[13px] leading-relaxed text-ink-muted sm:text-sm">{subtitle}</p>
      )}
    </div>
  );
}
