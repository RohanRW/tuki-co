'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion, type PanInfo, type Variants } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';
import { useCart } from '@/features/cart/cart-context';
import { formatBdt } from '@/lib/database/money';
import { LOOK_ITEM_LABELS, type LookDTO, type LookItemDTO } from '@/lib/lookbook';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;
const SWIPE_DISTANCE = 70;
const SWIPE_VELOCITY = 450;

/* ------------------------------------------------------------------------------------------------
 * Card motion: the next look waits in the deck behind the active card. Going forward it rises out
 * of the deck while the current card is tossed to the left; going back it slides in from the left.
 * ---------------------------------------------------------------------------------------------- */

const deckPose = (depth: number) => ({
  x: depth * 30,
  y: depth * 6,
  rotate: depth * 4.5,
  scale: 1 - depth * 0.07,
});

const cardVariants: Variants = {
  enter: (dir: number) =>
    dir > 0 ? { ...deckPose(1), opacity: 1 } : { x: -260, y: 0, rotate: -12, scale: 0.94, opacity: 0 },
  center: { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1, transition: { duration: 0.65, ease: EASE } },
  exit: (dir: number) => ({
    x: dir > 0 ? -320 : 340,
    y: 20,
    rotate: dir > 0 ? -14 : 14,
    scale: 0.92,
    opacity: 0,
    transition: { duration: 0.5, ease: EASE },
  }),
};

/** Lifts a copy of the product photo, arcs it into the header bag icon and makes the icon bounce. */
async function flyIntoBag(source: HTMLImageElement | null) {
  if (!source) return;
  const from = source.getBoundingClientRect();
  if (from.width === 0) return;
  const anchor = document.querySelector<HTMLElement>('[data-cart-anchor]');
  const to = anchor?.getBoundingClientRect() ?? new DOMRect(window.innerWidth - 48, 16, 24, 24);

  const ghost = document.createElement('img');
  ghost.src = source.currentSrc || source.src;
  ghost.alt = '';
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    objectFit: 'cover',
    borderRadius: '20px',
    background: '#fff',
    boxShadow: '0 24px 48px -12px rgba(38,35,32,0.35)',
    zIndex: '100',
    pointerEvents: 'none',
    willChange: 'transform, opacity',
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.appendChild(ghost);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const end = Math.max(0.06, 22 / from.width);
  const mid = (1.25 + end) / 2;

  const flight = ghost.animate(
    [
      { transform: 'translate(0px, 0px) scale(1) rotate(0deg)', opacity: 1, offset: 0 },
      { transform: 'translate(0px, -28px) scale(1.25) rotate(-5deg)', opacity: 1, offset: 0.25 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 140}px) scale(${mid}) rotate(10deg)`, opacity: 1, offset: 0.62 },
      { transform: `translate(${dx}px, ${dy}px) scale(${end}) rotate(0deg)`, opacity: 0.35, offset: 1 },
    ],
    { duration: 1050, easing: 'cubic-bezier(0.55, 0, 0.3, 1)', fill: 'forwards' }
  );
  try {
    await flight.finished;
  } finally {
    ghost.remove();
  }
  anchor?.animate(
    [
      { transform: 'scale(1) rotate(0deg)' },
      { transform: 'scale(1.35) rotate(-12deg)' },
      { transform: 'scale(0.9) rotate(6deg)' },
      { transform: 'scale(1.08) rotate(0deg)' },
      { transform: 'scale(1) rotate(0deg)' },
    ],
    { duration: 560, easing: 'ease-out' }
  );
}

/* ------------------------------------------------------------------------------------------------ */

export function LookbookHero({ looks, currencySymbol = '৳' }: { looks: LookDTO[]; currencySymbol?: string }) {
  const [[index, direction], setPage] = useState<[number, number]>([0, 1]);
  const [flipped, setFlipped] = useState(false);
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const dragged = useRef(false);
  const reduceMotion = useReducedMotion();

  const count = looks.length;
  const look = looks[index % count]!;
  const deck = [1, 2].filter((d) => d < count).map((d) => ({ depth: d, look: looks[(index + d) % count]! }));

  const goTo = useCallback(
    (next: number, dir: number) => {
      setPage([((next % count) + count) % count, dir]);
      setFlipped(false);
      setOpenSlug(null);
    },
    [count]
  );
  const go = useCallback((delta: number) => goTo(index + delta, delta), [goTo, index]);

  // Warm the cache for the back photo and the next look so flips and swipes never wait on the network.
  useEffect(() => {
    for (const src of [look.backImage, looks[(index + 1) % count]!.frontImage]) {
      const img = new window.Image();
      img.src = src;
    }
  }, [index, count, look.backImage, looks]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) go(1);
    else if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) go(-1);
    // The click that ends a drag must not also flip the card.
    setTimeout(() => (dragged.current = false), 0);
  };

  const flip = () => {
    if (dragged.current) return;
    setFlipped((f) => !f);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLElement && e.target.closest('[data-look-panel]')) return;
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
  };

  const lookTotal = look.items.reduce((sum, item) => sum + item.effectivePrice, 0);

  return (
    <section
      aria-label="The Tuki lookbook"
      aria-roledescription="carousel"
      className="mx-auto max-w-[1280px] px-4 pt-3 sm:px-6 sm:pt-5 lg:px-8"
      onKeyDown={onKeyDown}
    >
      <motion.div
        className="relative isolate overflow-hidden rounded-[28px] sm:rounded-[36px]"
        animate={{ backgroundColor: look.accent }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        style={{ backgroundColor: look.accent }}
      >
        {/* Atmosphere: soft light blooms and the look's letter set large behind the stage */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-white/60 blur-3xl" />
          <div className="absolute -bottom-32 right-[-10%] h-[460px] w-[460px] rounded-full bg-white/50 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(38,35,32,0.07)_1px,transparent_0)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_75%)]" />
          <div className="absolute left-[2%] top-1/2 -translate-y-1/2 sm:left-[8%] lg:left-[16%]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={look.id}
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 0.12, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                transition={{ duration: 0.7, ease: EASE }}
                className="block select-none font-serif text-[46vw] font-medium italic leading-none sm:text-[34vw] lg:text-[440px]"
                style={{ color: look.accentInk }}
              >
                {look.code}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>

        <div className="grid items-center gap-7 px-4 pb-6 pt-6 sm:px-8 sm:pb-10 sm:pt-10 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:items-start lg:gap-10 lg:px-12 lg:py-12">
          {/* ---------------------------------- Left: look rail + card stage ---------------------------------- */}
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-center sm:gap-7 lg:justify-start">
            <LookRail looks={looks} activeIndex={index} accentInk={look.accentInk} onSelect={(i) => i !== index && goTo(i, i > index ? 1 : -1)} />

            <div className="relative w-full max-w-[330px] min-[420px]:max-w-[360px] sm:max-w-[380px] lg:max-w-[410px]">
              <div className="relative aspect-[3/4] w-full" style={{ perspective: 1800 }}>
                {/* The deck: upcoming looks peek out from behind; tapping them moves on. */}
                <AnimatePresence initial={false}>
                  {deck
                    .slice()
                    .reverse()
                    .map(({ depth, look: upcoming }) => (
                      <motion.button
                        key={`deck-${upcoming.id}`}
                        type="button"
                        tabIndex={-1}
                        aria-hidden
                        onClick={() => go(1)}
                        initial={{ ...deckPose(depth + 1), opacity: 0 }}
                        animate={{ ...deckPose(depth), opacity: 1 - depth * 0.18 }}
                        exit={{ opacity: 0, transition: { duration: 0.01 } }}
                        transition={{ duration: 0.6, ease: EASE }}
                        className="absolute inset-0 overflow-hidden rounded-[26px] bg-white shadow-[0_20px_40px_-18px_rgba(38,35,32,0.35)] ring-1 ring-black/5"
                        style={{ zIndex: 10 - depth }}
                      >
                        <Image
                          src={upcoming.frontImage}
                          alt=""
                          fill
                          sizes="(max-width: 640px) 80vw, 410px"
                          className="object-cover object-top"
                        />
                        <div className="absolute inset-0 bg-white/25" />
                      </motion.button>
                    ))}
                </AnimatePresence>

                {/* The active look: drag sideways for the next/previous look, tap to turn it around. */}
                <AnimatePresence initial={false} custom={direction}>
                  <motion.div
                    key={look.id}
                    custom={direction}
                    variants={cardVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    drag={count > 1 ? 'x' : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.65}
                    onDragStart={() => (dragged.current = true)}
                    onDragEnd={onDragEnd}
                    whileDrag={{ cursor: 'grabbing', scale: 1.02 }}
                    className="absolute inset-0 z-20 cursor-grab"
                    style={{ touchAction: 'pan-y' }}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={flipped ? `Show the front of look ${look.code}` : `Turn look ${look.code} around`}
                      onClick={flip}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          flip();
                        }
                      }}
                      className="group h-full w-full rounded-[26px] outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-4"
                    >
                      <motion.div
                        className="relative h-full w-full"
                        style={{ transformStyle: 'preserve-3d' }}
                        animate={{ rotateY: flipped ? 180 : 0 }}
                        transition={reduceMotion ? { duration: 0 } : { duration: 0.8, ease: [0.4, 0.1, 0.2, 1] }}
                      >
                        <CardFace
                          src={look.frontImage}
                          alt={`Look ${look.code}, ${look.title}: front view`}
                          label={`${look.code}1`}
                          hint="Tap to see the back"
                          priority={index === 0}
                        />
                        <CardFace
                          src={look.backImage}
                          alt={`Look ${look.code}, ${look.title}: back view`}
                          label={`${look.code}2`}
                          hint="Tap to see the front"
                          back
                        />
                      </motion.div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {count > 1 && (
                <>
                  <StageArrow side="left" onClick={() => go(-1)} />
                  <StageArrow side="right" onClick={() => go(1)} />
                </>
              )}

              <p className="mt-5 text-center text-[10.5px] font-medium uppercase tracking-[0.2em] text-ink/55">
                Tap to turn · Swipe for the next look
              </p>
            </div>
          </div>

          {/* ---------------------------------- Right: shop the look ---------------------------------- */}
          <div className="relative mx-auto w-full max-w-[520px] lg:mx-0 lg:pt-8">
            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/60">
              <span>The Lookbook</span>
              <span className="h-px w-8 bg-ink/25" />
              <span className="tabular-nums">
                Look {look.code} · {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={look.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                <h1 className="mt-3 font-serif text-[40px] font-medium italic leading-[1.02] text-ink sm:text-[52px] lg:text-[60px]">
                  {look.title}
                </h1>
                <p className="mt-3 max-w-md font-serif text-base italic leading-relaxed text-ink/70 sm:text-lg">
                  {look.tagline}
                </p>

                <div className="mt-6 flex items-baseline justify-between border-b border-ink/10 pb-2.5">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink">Shop the look</h2>
                  <span className="text-xs text-ink/60">
                    {look.items.length} {look.items.length === 1 ? 'piece' : 'pieces'} ·{' '}
                    <span className="font-semibold text-ink">{formatBdt(lookTotal, currencySymbol)}</span>
                  </span>
                </div>

                <ul className="mt-3 space-y-2.5" data-look-panel>
                  {look.items.map((item, i) => (
                    <LookItemCard
                      key={item.slug}
                      item={item}
                      order={i}
                      open={openSlug === item.slug}
                      accentInk={look.accentInk}
                      currencySymbol={currencySymbol}
                      reduceMotion={Boolean(reduceMotion)}
                      onToggle={() => setOpenSlug((s) => (s === item.slug ? null : item.slug))}
                    />
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------ */

function CardFace({
  src,
  alt,
  label,
  hint,
  back = false,
  priority = false,
}: {
  src: string;
  alt: string;
  label: string;
  hint: string;
  back?: boolean;
  priority?: boolean;
}) {
  return (
    <div
      className="absolute inset-0 overflow-hidden rounded-[26px] bg-white shadow-[0_30px_60px_-20px_rgba(38,35,32,0.45)] ring-1 ring-black/5"
      style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: back ? 'rotateY(180deg)' : undefined }}
    >
      <Image
        src={src}
        alt={alt}
        fill
        draggable={false}
        priority={priority}
        sizes="(max-width: 640px) 85vw, 410px"
        className="pointer-events-none select-none object-cover object-top"
      />
      <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/[0.07] to-transparent" />
      <span className="absolute left-4 top-4 rounded-full bg-white/85 px-3 py-1 font-serif text-sm font-medium italic text-ink shadow-sm backdrop-blur-sm">
        {label}
      </span>
      <span className="absolute bottom-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/85 px-3.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink shadow-sm backdrop-blur-sm transition-transform duration-300 group-hover:scale-105">
        <RotateCcw className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-rotate-180" strokeWidth={2} />
        {hint}
      </span>
    </div>
  );
}

function StageArrow({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === 'left' ? 'Previous look' : 'Next look'}
      className={cn(
        'absolute top-[calc(50%-14px)] z-30 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-[0_8px_24px_-8px_rgba(38,35,32,0.35)] backdrop-blur transition hover:scale-105 hover:bg-white active:scale-95',
        side === 'left' ? '-left-3 sm:-left-5' : '-right-3 sm:-right-8'
      )}
    >
      <Icon className="h-5 w-5" strokeWidth={1.75} />
    </button>
  );
}

function LookRail({
  looks,
  activeIndex,
  accentInk,
  onSelect,
}: {
  looks: LookDTO[];
  activeIndex: number;
  accentInk: string;
  onSelect: (index: number) => void;
}) {
  if (looks.length < 2) return null;
  return (
    <nav
      aria-label="Choose a look"
      className="order-last flex gap-2.5 sm:order-first sm:flex-col sm:gap-3"
    >
      {looks.map((l, i) => {
        const active = i === activeIndex;
        return (
          <button
            key={l.id}
            type="button"
            onClick={() => onSelect(i)}
            aria-label={`Look ${l.code}: ${l.title}`}
            aria-current={active}
            className="group relative flex flex-col items-center gap-1.5"
          >
            <span
              className={cn(
                'relative block h-[62px] w-[48px] overflow-hidden rounded-xl bg-white ring-2 ring-offset-2 transition-all duration-500 sm:h-[74px] sm:w-[56px]',
                active ? 'scale-105 opacity-100' : 'opacity-60 ring-transparent ring-offset-transparent group-hover:opacity-100'
              )}
              style={active ? { ['--tw-ring-color' as string]: accentInk } : undefined}
            >
              <Image src={l.frontImage} alt="" fill sizes="56px" className="object-cover object-top" />
            </span>
            <span
              className={cn(
                'font-serif text-xs italic transition-colors',
                active ? 'font-semibold text-ink' : 'text-ink/50 group-hover:text-ink'
              )}
            >
              {l.code}1
            </span>
          </button>
        );
      })}
    </nav>
  );
}

/* ------------------------------------------------------------------------------------------------ */

function LookItemCard({
  item,
  order,
  open,
  accentInk,
  currencySymbol,
  reduceMotion,
  onToggle,
}: {
  item: LookItemDTO;
  order: number;
  open: boolean;
  accentInk: string;
  currencySymbol: string;
  reduceMotion: boolean;
  onToggle: () => void;
}) {
  const { addItem } = useCart();
  const imageRef = useRef<HTMLImageElement>(null);
  const [variantId, setVariantId] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'adding' | 'added'>('idle');
  const [needsSize, setNeedsSize] = useState(false);

  const hasOptions = item.options.length > 0;
  const chosen = item.options.find((o) => o.variantId === variantId) ?? null;
  const price = chosen?.unitPrice ?? item.effectivePrice;
  const onSale = item.regularPrice > price;

  const add = async () => {
    const targetVariant = hasOptions ? chosen?.variantId : item.defaultVariantId;
    if (!targetVariant) {
      setNeedsSize(true);
      return;
    }
    setStatus('adding');
    const ok = await addItem(item.productId, targetVariant, 1, { openDrawer: false });
    if (!ok) {
      setStatus('idle');
      return;
    }
    setStatus('added');
    if (!reduceMotion) await flyIntoBag(imageRef.current);
    setTimeout(() => setStatus('idle'), 1600);
  };

  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay: 0.08 + order * 0.08, ease: EASE, layout: { duration: 0.4, ease: EASE } }}
      className={cn(
        'overflow-hidden rounded-[22px] bg-white/75 ring-1 ring-white backdrop-blur-md transition-shadow duration-300',
        open ? 'shadow-[0_24px_50px_-24px_rgba(38,35,32,0.45)]' : 'shadow-[0_6px_20px_-14px_rgba(38,35,32,0.35)] hover:bg-white/90'
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3.5 p-2.5 pr-4 text-left"
      >
        <motion.span
          layout
          className="relative block shrink-0 overflow-hidden rounded-2xl bg-white ring-1 ring-black/5"
          animate={{ width: open ? 104 : 64, height: open ? 120 : 64 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          {item.imageUrl ? (
            <Image
              ref={imageRef}
              src={item.imageUrl}
              alt={item.name}
              fill
              sizes="120px"
              className="object-cover"
            />
          ) : null}
        </motion.span>
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: accentInk }}>
            {LOOK_ITEM_LABELS[item.kind]}
          </span>
          <span className="mt-1 line-clamp-2 block text-sm font-medium leading-snug text-ink sm:text-[15px]">
            {item.name}
          </span>
          {!open && (
            <span className="mt-1 block text-xs text-ink/50">Tap to see price</span>
          )}
          <AnimatePresence initial={false}>
            {open && (
              <motion.span
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, delay: 0.1 }}
                className="mt-2 flex items-baseline gap-2"
              >
                <span className="font-serif text-2xl font-medium text-ink">{formatBdt(price, currencySymbol)}</span>
                {onSale && (
                  <span className="text-sm text-ink/45 line-through">{formatBdt(item.regularPrice, currencySymbol)}</span>
                )}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
        <motion.span
          animate={{ rotate: open ? 45 : 0 }}
          transition={{ duration: 0.35, ease: EASE }}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center self-start rounded-full bg-ink/5 text-ink sm:self-center"
          aria-hidden
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="details"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            <div className="space-y-3.5 px-4 pb-4 pt-1">
              {hasOptions && (
                <motion.div animate={needsSize && !chosen ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }} transition={{ duration: 0.4 }}>
                  <p className={cn('mb-2 text-[11px] font-medium', needsSize && !chosen ? 'text-terracotta-ink' : 'text-ink/60')}>
                    {needsSize && !chosen ? 'Please choose a size' : 'Size'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {item.options.map((o) => (
                      <button
                        key={o.variantId}
                        type="button"
                        disabled={!o.available}
                        onClick={() => {
                          setVariantId(o.variantId);
                          setNeedsSize(false);
                        }}
                        aria-pressed={variantId === o.variantId}
                        className={cn(
                          'h-9 min-w-[56px] rounded-full px-3.5 text-xs font-medium transition-all',
                          variantId === o.variantId
                            ? 'bg-ink text-white shadow-md'
                            : 'bg-white text-ink ring-1 ring-ink/15 hover:ring-ink/40',
                          !o.available && 'cursor-not-allowed text-ink/30 line-through ring-ink/10 hover:ring-ink/10'
                        )}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void add()}
                  disabled={!item.inStock || status !== 'idle'}
                  className={cn(
                    'relative inline-flex h-11 flex-1 items-center justify-center gap-2 overflow-hidden rounded-full text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition-all active:scale-[0.98] disabled:cursor-not-allowed',
                    status === 'added' ? 'bg-emerald-600' : 'bg-ink hover:bg-ink/90 hover:shadow-[0_10px_24px_-10px_rgba(38,35,32,0.6)]',
                    !item.inStock && 'bg-ink/30 hover:bg-ink/30'
                  )}
                >
                  {status === 'adding' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : status === 'added' ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
                  )}
                  {!item.inStock ? 'Sold out' : status === 'added' ? 'Added to bag' : 'Add to bag'}
                </button>
                <Link
                  href={`/products/${item.slug}`}
                  aria-label={`View details for ${item.name}`}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-ink ring-1 ring-ink/15 transition hover:ring-ink/40"
                >
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
