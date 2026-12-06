'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface HeroSlideItem {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  alignment: string;
}

const SWIPE_THRESHOLD = 40;

export function HeroSlider({ slides }: { slides: HeroSlideItem[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = slides.length;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = setInterval(() => setIndex((prev) => (prev + 1) % count), 6000);
    return () => clearInterval(timer);
  }, [count, paused]);

  if (count === 0) return null;
  const activeIdx = index % count;
  const active = slides[activeIdx]!;
  const centered = active.alignment === 'center';

  const go = (delta: number) => setIndex((prev) => (prev + delta + count) % count);

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || count <= 1) return;
    const dx = e.changedTouches[0]!.clientX - touchStartX.current;
    if (Math.abs(dx) > SWIPE_THRESHOLD) go(dx < 0 ? 1 : -1);
    touchStartX.current = null;
  };

  return (
    <section
      aria-label="Featured collections"
      aria-roledescription="carousel"
      className="mx-auto max-w-[1280px] px-4 pt-3 sm:px-6 sm:pt-5 lg:px-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* 16:9 photo on every screen size, with the copy over a soft wash */}
      <div
        className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-cream sm:rounded-3xl"
        onTouchStart={(e) => (touchStartX.current = e.touches[0]!.clientX)}
        onTouchEnd={onTouchEnd}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={active.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="absolute inset-0"
          >
            <Image
              src={active.imageUrl}
              alt={active.title}
              fill
              priority={activeIdx === 0}
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="object-cover object-center"
            />
            {/* Soft readability wash behind the copy */}
            <div
              className={cn(
                'absolute inset-0',
                centered
                  ? 'bg-gradient-to-t from-canvas/85 via-canvas/20 to-transparent'
                  : 'bg-gradient-to-r from-canvas/80 via-canvas/25 to-transparent'
              )}
            />
          </motion.div>
        </AnimatePresence>

        <div
          className={cn(
            'relative z-10 flex h-full items-center px-5 sm:px-14 lg:px-20',
            centered ? 'items-end justify-center pb-10 text-center sm:pb-16' : 'justify-start text-left'
          )}
        >
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-[58%] sm:max-w-md"
          >
            <h1 className="font-serif text-[22px] font-medium italic leading-[1.08] text-ink min-[480px]:text-[28px] sm:text-5xl lg:text-[58px]">
              {active.title}
            </h1>
            {active.subtitle && (
              <p className="mt-3 hidden font-serif text-base italic leading-relaxed text-ink/80 sm:mt-4 sm:block sm:text-lg">
                {active.subtitle}
              </p>
            )}
            <Link
              href={active.ctaHref}
              className={cn(
                buttonVariants({ variant: 'primaryDark' }),
                'mt-3 h-8 rounded-full px-4 text-[9.5px] font-semibold uppercase tracking-[0.14em] sm:mt-6 sm:h-11 sm:px-7 sm:text-[11px] sm:tracking-[0.16em]'
              )}
            >
              {active.ctaLabel}
            </Link>
          </motion.div>
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous slide"
              className="absolute left-4 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-ink backdrop-blur-sm transition hover:bg-white sm:inline-flex"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next slide"
              className="absolute right-4 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-ink backdrop-blur-sm transition hover:bg-white sm:inline-flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div className="absolute inset-x-0 bottom-1.5 z-20 flex items-center justify-center gap-1.5 sm:bottom-5">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Go to slide ${idx + 1}`}
                  aria-current={idx === activeIdx}
                  onClick={() => setIndex(idx)}
                  className="flex h-6 items-center px-0.5"
                >
                  <span
                    className={cn(
                      'block h-[3px] rounded-full transition-all duration-500',
                      idx === activeIdx ? 'w-7 bg-ink' : 'w-3 bg-ink/25 hover:bg-ink/50'
                    )}
                  />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
