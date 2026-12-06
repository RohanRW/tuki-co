import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { LuxuryReveal } from '@/components/storefront/motion-primitives';
import { SectionHeading } from '@/components/storefront/section-heading';
import { cn } from '@/lib/utils';
import type { CategoryDTO } from '@/types/domain';

const AUDIENCE_LINKS = [
  { label: 'All Pieces', href: '/shop', primary: true },
  { label: 'Shop Girls', href: '/shop?gender=girl', primary: false },
  { label: 'Shop Boys', href: '/shop?gender=boy', primary: false },
] as const;

export function CategoryShowcase({
  title,
  subtitle,
  categories,
}: {
  title: string;
  subtitle?: string;
  categories: CategoryDTO[];
}) {
  return (
    <section
      aria-label={title}
      className="mx-auto max-w-[1280px] px-4 pt-14 sm:px-6 sm:pt-20 lg:px-8"
    >
      <LuxuryReveal>
        <SectionHeading
          title={title || 'Shop by Collection'}
          subtitle={subtitle || 'Everyday wear, joyful play, and supportive footwear.'}
        />

        {/* Audience row: always a single row, on every screen size */}
        <nav
          aria-label="Shop by audience"
          className="mx-auto mt-6 grid max-w-[420px] grid-cols-3 gap-2 sm:mt-8 sm:max-w-[480px] sm:gap-3"
        >
          {AUDIENCE_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'inline-flex h-10 items-center justify-center whitespace-nowrap rounded-full px-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] transition-all duration-300 ease-out active:scale-[0.97] sm:h-11 sm:text-[11px] sm:tracking-[0.16em]',
                item.primary
                  ? 'bg-ink text-white hover:bg-terracotta'
                  : 'bg-white text-ink ring-1 ring-inset ring-hairline hover:bg-ink hover:text-white hover:ring-ink'
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Collections: three across on every screen size */}
        <div className="mt-8 grid grid-cols-3 gap-2.5 sm:mt-12 sm:gap-5 lg:gap-8">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/category/${cat.slug}`}
              className="group block focus-visible:outline-none"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-cream sm:rounded-2xl">
                {cat.imageUrl ? (
                  <Image
                    src={cat.imageUrl}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 1280px) 33vw, 420px"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                ) : null}
                <div className="absolute inset-0 hidden bg-gradient-to-t from-ink/50 via-ink/0 to-transparent md:block" />
                <div className="absolute inset-x-0 bottom-0 hidden items-end justify-between p-6 text-white md:flex lg:p-7">
                  <h3 className="font-serif text-[26px] font-medium italic leading-none lg:text-[30px]">
                    {cat.name}
                  </h3>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-ink transition-colors duration-300 group-hover:bg-terracotta group-hover:text-white">
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
              <h3 className="mt-2.5 truncate text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-ink transition-colors group-hover:text-terracotta-ink sm:mt-3.5 sm:text-xs sm:tracking-[0.16em] md:hidden">
                {cat.name}
              </h3>
            </Link>
          ))}
        </div>
      </LuxuryReveal>
    </section>
  );
}
