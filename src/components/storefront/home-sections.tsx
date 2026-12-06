import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { LuxuryReveal } from '@/components/storefront/motion-primitives';
import { ProductCard } from '@/components/storefront/product-card';
import { SectionHeading } from '@/components/storefront/section-heading';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ProductCardDTO } from '@/types/domain';

const sectionShell = 'mx-auto max-w-[1280px] px-4 pt-14 sm:px-6 sm:pt-20 lg:px-8';

/** Heading + product grid + optional "view all" link (New Arrivals, Best Sellers). */
export function ProductRail({
  title,
  subtitle,
  products,
  currencySymbol,
  ctaLabel,
  ctaHref,
}: {
  title: string;
  subtitle?: string;
  products: ProductCardDTO[];
  currencySymbol: string;
  ctaLabel?: string | null;
  ctaHref?: string | null;
}) {
  if (products.length === 0) return null;

  return (
    <section aria-label={title} className={sectionShell}>
      <LuxuryReveal>
        <SectionHeading title={title} subtitle={subtitle} />
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:mt-10 sm:gap-x-5 md:grid-cols-4 lg:gap-x-7">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} currencySymbol={currencySymbol} />
          ))}
        </div>
        {ctaHref && ctaLabel && (
          <div className="mt-10 text-center">
            <Link
              href={ctaHref}
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'group h-11 rounded-full px-7 text-[11px] font-semibold uppercase tracking-[0.16em]'
              )}
            >
              {ctaLabel}
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        )}
      </LuxuryReveal>
    </section>
  );
}

/** Text + image split panel (promo banner, brand story). Image leads on phones and tablets. */
export function FeatureSplit({
  title,
  body,
  badge,
  ctaLabel,
  ctaHref,
  imageUrl,
  backgroundColor,
  serifBody = false,
  imageAlign = 'center',
}: {
  title: string;
  body?: string | null;
  badge?: string | null;
  ctaLabel: string;
  ctaHref: string;
  imageUrl?: string | null;
  backgroundColor?: string | null;
  serifBody?: boolean;
  /** Which side of the photo to keep when it has to be cropped. */
  imageAlign?: 'center' | 'right';
}) {
  return (
    <section aria-label={title} className={sectionShell}>
      <LuxuryReveal>
        <div
          className="grid grid-cols-1 overflow-hidden rounded-2xl bg-cream sm:rounded-3xl lg:grid-cols-12"
          style={backgroundColor ? { backgroundColor } : undefined}
        >
          <div className="relative aspect-[16/10] overflow-hidden lg:order-last lg:col-span-7 lg:aspect-auto lg:min-h-[400px]">
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={title}
                fill
                sizes="(max-width: 1024px) 100vw, 750px"
                className={cn(
                  'object-cover transition-transform duration-1000 ease-out hover:scale-[1.03]',
                  imageAlign === 'right' ? 'object-right' : 'object-center'
                )}
              />
            ) : null}
          </div>
          <div className="flex flex-col justify-center px-6 py-9 sm:px-12 sm:py-12 lg:col-span-5 lg:py-14">
            {badge && (
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-terracotta-ink">
                {badge}
              </span>
            )}
            <h2 className="mt-2 font-serif text-[30px] font-medium italic leading-[1.1] text-ink sm:text-[40px]">
              {title}
            </h2>
            {body && (
              <p
                className={cn(
                  'mt-4 leading-relaxed text-ink-muted',
                  serifBody ? 'font-serif text-base italic sm:text-lg' : 'text-sm'
                )}
              >
                {body}
              </p>
            )}
            <Link
              href={ctaHref}
              className={cn(
                buttonVariants({ variant: 'primaryDark' }),
                'mt-7 h-11 w-fit rounded-full px-7 text-[11px] font-semibold uppercase tracking-[0.16em]'
              )}
            >
              {ctaLabel}
            </Link>
          </div>
        </div>
      </LuxuryReveal>
    </section>
  );
}
