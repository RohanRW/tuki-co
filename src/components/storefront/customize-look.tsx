'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image, { getImageProps } from 'next/image';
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
  Sparkles,
} from 'lucide-react';
import { SectionHeading } from '@/components/storefront/section-heading';
import { useCart } from '@/features/cart/cart-context';
import { flyIntoBag } from '@/lib/fly-to-bag';
import { formatBdt } from '@/lib/database/money';
import { LOOK_ITEM_LABELS, type LookDTO, type LookItemDTO } from '@/lib/lookbook';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;
/** Must match the <Image sizes> of the model photo so preloads fetch exactly the file the page shows. */
const FIGURE_SIZES = '(max-width: 640px) 90vw, 430px';
const SWIPE_DISTANCE = 70;
const SWIPE_VELOCITY = 450;

/** The model slides in from the side it is coming from and the previous one drifts out the other way. */
const figureVariants: Variants = {
  enter: (dir: number) => ({ x: dir > 0 ? 80 : -80, opacity: 0, scale: 0.97 }),
  center: { x: 0, opacity: 1, scale: 1, transition: { duration: 0.6, ease: EASE } },
  exit: (dir: number) => ({ x: dir > 0 ? -80 : 80, opacity: 0, scale: 0.97, transition: { duration: 0.35, ease: EASE } }),
};

type AddStatus = 'idle' | 'adding' | 'added';

/** Adds one item to the bag and flies its photo into the header bag icon. */
function useAddToBag() {
  const { addItem } = useCart();
  const [status, setStatus] = useState<AddStatus>('idle');

  const add = async (item: LookItemDTO, variantId: string, photo: HTMLElement | null) => {
    setStatus('adding');
    // Start the flight at once; the request runs underneath it, so the tap feels instant.
    const flight = flyIntoBag(photo);
    const ok = await addItem(item.productId, variantId, 1, { openDrawer: false });
    if (!ok) {
      setStatus('idle');
      return;
    }
    setStatus('added');
    await flight;
    setTimeout(() => setStatus('idle'), 1400);
  };

  return { status, add };
}

/* ------------------------------------------------------------------------------------------------ */

export function CustomizeLook({
  looks,
  extras = [],
  title,
  subtitle,
  currencySymbol = '৳',
}: {
  looks: LookDTO[];
  extras?: LookItemDTO[];
  title?: string;
  subtitle?: string;
  currencySymbol?: string;
}) {
  const [[index, direction], setPage] = useState<[number, number]>([0, 1]);
  const [flipped, setFlipped] = useState(false);
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const dragged = useRef(false);
  const reduceMotion = useReducedMotion();

  const count = looks.length;
  const look = looks[index % count]!;

  const go = useCallback(
    (delta: number) => {
      setPage(([i]) => [(((i + delta) % count) + count) % count, delta]);
      setFlipped(false);
      setOpenSlug(null);
    },
    [count]
  );

  // Warm the browser cache for the back photo and the neighbouring looks, using the same optimised
  // URLs <Image> will request, so flips and swipes never wait on the network.
  useEffect(() => {
    const next = looks[(index + 1) % count]!;
    const prev = looks[(index - 1 + count) % count]!;
    const sources = [look.backImage, next.frontImage, prev.frontImage, next.backImage];
    const handle = window.setTimeout(() => {
      for (const src of sources) {
        const { props } = getImageProps({ src, alt: '', fill: true, sizes: FIGURE_SIZES });
        const img = new window.Image();
        img.decoding = 'async';
        if (props.sizes) img.sizes = props.sizes;
        if (props.srcSet) img.srcset = props.srcSet;
        img.src = props.src;
      }
    }, 150);
    return () => window.clearTimeout(handle);
  }, [index, count, look.backImage, looks]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) go(1);
    else if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) go(-1);
    // The click that ends a drag must not also turn the model around.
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
      id="customize-your-look"
      aria-label={title || 'Customize your look'}
      className="mx-auto max-w-[1280px] scroll-mt-24 px-4 pt-14 sm:px-6 sm:pt-20 lg:px-8"
    >
      <SectionHeading
        title={title || 'Customize Your Look'}
        subtitle={subtitle || 'Turn each look around, then pick the pieces you love — or take the whole outfit home.'}
      />

      <div
        aria-roledescription="carousel"
        onKeyDown={onKeyDown}
        className="relative isolate mt-8 overflow-hidden rounded-[28px] transition-colors duration-700 ease-out sm:mt-10 sm:rounded-[36px]"
        style={{ backgroundColor: look.accent }}
      >
        {/* Atmosphere: soft light blooms (plain gradients: no blur filters to repaint on every swipe) */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(420px_circle_at_0%_0%,rgba(255,255,255,0.55),transparent_70%),radial-gradient(480px_circle_at_100%_100%,rgba(255,255,255,0.45),transparent_70%)]"
        />

        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 px-4 pb-6 pt-6 sm:px-8 sm:pb-10 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10 lg:px-12 lg:py-12">
          {/* ---------------------------------- Left: the model ---------------------------------- */}
          <div className="relative mx-auto w-full max-w-[340px] min-[420px]:max-w-[370px] sm:max-w-[400px] lg:max-w-[430px]">
            <div className="relative aspect-[3/4] w-full" style={{ perspective: 1800 }}>
              {/* Halo and floor shadow: the cut-out model stands in the light, no card behind it */}
              <div
                aria-hidden
                className="absolute inset-x-[6%] top-[8%] bottom-[10%] rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.85),rgba(255,255,255,0.35)_55%,transparent)]"
              />
              <div
                aria-hidden
                className="absolute bottom-[2.2%] left-1/2 h-[5.5%] w-[46%] -translate-x-1/2 rounded-[50%] opacity-30 transition-colors duration-700"
                style={{ background: `radial-gradient(closest-side, ${look.accentInk}, transparent)` }}
              />

              <AnimatePresence initial={false} custom={direction} mode="popLayout">
                <motion.div
                  key={look.id}
                  custom={direction}
                  variants={figureVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  drag={count > 1 ? 'x' : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.5}
                  dragSnapToOrigin
                  onDragStart={() => (dragged.current = true)}
                  onDragEnd={onDragEnd}
                  whileDrag={{ cursor: 'grabbing' }}
                  className="absolute inset-0 cursor-grab will-change-transform"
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
                    className="group h-full w-full rounded-[32px] outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-4 focus-visible:ring-offset-transparent"
                  >
                    <motion.div
                      className="relative h-full w-full"
                      style={{ transformStyle: 'preserve-3d' }}
                      animate={{ rotateY: flipped ? 180 : 0 }}
                      transition={reduceMotion ? { duration: 0 } : { duration: 0.8, ease: [0.4, 0.1, 0.2, 1] }}
                    >
                      <FigureFace
                        src={look.frontImage}
                        alt={`Look ${look.code}, ${look.title}: front view`}
                        priority={index === 0}
                      />
                      <FigureFace src={look.backImage} alt={`Look ${look.code}, ${look.title}: back view`} back />
                    </motion.div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {count > 1 && (
                <>
                  <StageArrow side="left" onClick={() => go(-1)} />
                  <StageArrow side="right" onClick={() => go(1)} />
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="group relative mx-auto mt-3 flex items-center gap-1.5 rounded-full bg-white/70 px-4 py-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink shadow-[0_6px_18px_-10px_rgba(38,35,32,0.4)] transition hover:bg-white"
            >
              <RotateCcw className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-rotate-180" strokeWidth={2} />
              {flipped ? 'See the front' : 'Turn around'}
            </button>
            {count > 1 && (
              <p className="mt-2.5 text-center text-[10px] font-medium uppercase tracking-[0.2em] text-ink/45">
                Swipe for the next look
              </p>
            )}
          </div>

          {/* ---------------------------------- Right: shop the look ---------------------------------- */}
          <div className="relative mx-auto w-full max-w-[520px] lg:mx-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={look.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                <h3 className="font-serif text-[40px] font-medium italic leading-[1.02] text-ink sm:text-[52px] lg:text-[58px]">
                  {look.title}
                </h3>

                <div className="mt-6 flex items-baseline justify-between gap-3">
                  <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink">Shop the look</h4>
                  <span className="text-xs text-ink/60">
                    {look.items.length} {look.items.length === 1 ? 'piece' : 'pieces'} ·{' '}
                    <span className="font-semibold tabular-nums text-ink">{formatBdt(lookTotal, currencySymbol)}</span>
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
                      onToggle={() => setOpenSlug((s) => (s === item.slug ? null : item.slug))}
                    />
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>

            {extras.length > 0 && (
              <TukiPlus items={extras} accent={look.accent} accentInk={look.accentInk} currencySymbol={currencySymbol} />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------ */

function FigureFace({
  src,
  alt,
  back = false,
  priority = false,
}: {
  src: string;
  alt: string;
  back?: boolean;
  priority?: boolean;
}) {
  return (
    <div
      className="absolute inset-0"
      style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: back ? 'rotateY(180deg)' : undefined }}
    >
      <Image
        src={src}
        alt={alt}
        fill
        draggable={false}
        priority={priority}
        sizes={FIGURE_SIZES}
        className="pointer-events-none select-none object-contain object-bottom"
      />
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
        'absolute top-1/2 z-30 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-[0_8px_24px_-8px_rgba(38,35,32,0.35)] transition hover:scale-105 hover:bg-white active:scale-95',
        side === 'left' ? 'left-0 sm:-left-4' : 'right-0 sm:-right-4'
      )}
    >
      <Icon className="h-5 w-5" strokeWidth={1.75} />
    </button>
  );
}

/* ------------------------------------------------------------------------------------------------ */

function LookItemCard({
  item,
  order,
  open,
  accentInk,
  currencySymbol,
  onToggle,
}: {
  item: LookItemDTO;
  order: number;
  open: boolean;
  accentInk: string;
  currencySymbol: string;
  onToggle: () => void;
}) {
  const imageRef = useRef<HTMLImageElement>(null);
  const { status, add } = useAddToBag();
  const [variantId, setVariantId] = useState<string | null>(null);
  const [needsSize, setNeedsSize] = useState(false);

  const hasOptions = item.options.length > 0;
  const chosen = item.options.find((o) => o.variantId === variantId) ?? null;
  const price = chosen?.unitPrice ?? item.effectivePrice;
  const onSale = item.regularPrice > price;

  const onAdd = () => {
    const targetVariant = hasOptions ? chosen?.variantId : item.defaultVariantId;
    if (!targetVariant) {
      setNeedsSize(true);
      return;
    }
    void add(item, targetVariant, imageRef.current);
  };

  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay: 0.08 + order * 0.08, ease: EASE, layout: { duration: 0.4, ease: EASE } }}
      className={cn(
        'overflow-hidden rounded-[22px] bg-white/80 ring-1 ring-white transition-shadow duration-300',
        open ? 'shadow-[0_24px_50px_-24px_rgba(38,35,32,0.45)]' : 'shadow-[0_6px_20px_-14px_rgba(38,35,32,0.35)] hover:bg-white/90'
      )}
    >
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3.5 p-2.5 pr-4 text-left">
        <motion.span
          layout
          className="relative block shrink-0 overflow-hidden rounded-2xl bg-white ring-1 ring-black/5"
          animate={{ width: open ? 104 : 64, height: open ? 120 : 64 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          {item.imageUrl ? (
            <Image ref={imageRef} src={item.imageUrl} alt={item.name} fill sizes="120px" className="object-cover" />
          ) : null}
        </motion.span>
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: accentInk }}>
            {LOOK_ITEM_LABELS[item.kind]}
          </span>
          <span className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-ink sm:text-[15px]">{item.name}</span>
          {!open && <span className="mt-1 block text-xs text-ink/50">Tap to see price</span>}
          <AnimatePresence initial={false}>
            {open && (
              <motion.span
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, delay: 0.1 }}
                className="mt-2 flex items-baseline gap-2 tabular-nums [font-variant-numeric:lining-nums_tabular-nums]"
              >
                <span className="font-sans text-xl font-semibold tracking-tight text-ink">{formatBdt(price, currencySymbol)}</span>
                {onSale && <span className="text-sm text-ink/45 line-through">{formatBdt(item.regularPrice, currencySymbol)}</span>}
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
                          variantId === o.variantId ? 'bg-ink text-white shadow-md' : 'bg-white text-ink ring-1 ring-ink/15 hover:ring-ink/40',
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
                <AddButton status={status} inStock={item.inStock} onClick={onAdd} />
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

function AddButton({ status, inStock, onClick }: { status: AddStatus; inStock: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!inStock || status !== 'idle'}
      className={cn(
        'relative inline-flex h-11 flex-1 items-center justify-center gap-2 overflow-hidden rounded-full text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition-all active:scale-[0.98] disabled:cursor-not-allowed',
        status === 'added' ? 'bg-emerald-600' : 'bg-ink hover:bg-ink/90 hover:shadow-[0_10px_24px_-10px_rgba(38,35,32,0.6)]',
        !inStock && 'bg-ink/30 hover:bg-ink/30'
      )}
    >
      {status === 'adding' ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : status === 'added' ? (
        <Check className="h-4 w-4" />
      ) : (
        <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
      )}
      {!inStock ? 'Sold out' : status === 'added' ? 'Added to bag' : 'Add to bag'}
    </button>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Tuki Plus: little extras under the looks, on frosted see-through cards. The white studio
 * backdrop of each photo is multiplied away so the product floats on the glass.
 * ---------------------------------------------------------------------------------------------- */

const plusList: Variants = { hidden: {}, shown: { transition: { staggerChildren: 0.06 } } };
const plusCard: Variants = {
  hidden: { opacity: 0, y: 18 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

function TukiPlus({
  items,
  accent,
  accentInk,
  currencySymbol,
}: {
  items: LookItemDTO[];
  accent: string;
  accentInk: string;
  currencySymbol: string;
}) {
  const rowRef = useRef<HTMLUListElement>(null);
  const scrollRow = (dir: number) => {
    const row = rowRef.current;
    if (!row) return;
    const card = row.querySelector('li');
    const step = card ? card.getBoundingClientRect().width + 12 : 160;
    row.scrollBy({ left: dir * step * 2, behavior: 'smooth' });
  };

  return (
    <div className="mt-8 lg:mt-9">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: accentInk }}>
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
            Tuki Plus
          </p>
          <p className="mt-1 font-serif text-xl italic text-ink">Little extras to finish the look</p>
        </div>
        <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={() => scrollRow(-1)}
            aria-label="Scroll Tuki Plus left"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/70 text-ink ring-1 ring-white transition hover:bg-white"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => scrollRow(1)}
            aria-label="Scroll Tuki Plus right"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/70 text-ink ring-1 ring-white transition hover:bg-white"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <motion.ul
        ref={rowRef}
        variants={plusList}
        initial="hidden"
        whileInView="shown"
        viewport={{ once: true, amount: 0.15 }}
        className="no-scrollbar -mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 pt-1 sm:mx-0 sm:scroll-px-0 sm:px-0"
      >
        {items.map((item) => (
          <TukiPlusCard key={item.slug} item={item} accent={accent} currencySymbol={currencySymbol} />
        ))}
      </motion.ul>
    </div>
  );
}

function TukiPlusCard({ item, accent, currencySymbol }: { item: LookItemDTO; accent: string; currencySymbol: string }) {
  const photoRef = useRef<HTMLSpanElement>(null);
  const { status, add } = useAddToBag();
  // Items with sizes or colours are chosen on their product page; single-option items add straight away.
  const quickAdd = item.options.length === 0 && Boolean(item.defaultVariantId);
  const onSale = item.regularPrice > item.effectivePrice;

  return (
    <motion.li variants={plusCard} className="group relative flex w-[148px] shrink-0 snap-start sm:w-[156px]">
      <div className="relative flex w-full flex-col overflow-hidden rounded-[20px] bg-white/40 p-2 ring-1 ring-white/70 transition-all duration-300 hover:-translate-y-1 hover:bg-white/50 hover:shadow-[0_22px_40px_-24px_rgba(38,35,32,0.5)]">
        <Link href={`/products/${item.slug}`} className="block" aria-label={item.name}>
          {/* A window in the look's colour: the photo's white backdrop multiplies into it, so the product looks cut out. */}
          <span
            ref={photoRef}
            className="relative isolate block aspect-square w-full overflow-hidden rounded-2xl transition-colors duration-700"
            style={{ backgroundColor: accent }}
          >
            {item.imageUrl && (
              <Image
                src={item.imageUrl}
                alt={item.name}
                fill
                sizes="160px"
                className="object-contain p-2 mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
              />
            )}
          </span>
          <span className="mt-2 line-clamp-2 min-h-[2.6em] px-1 text-[13px] font-medium leading-[1.3] text-ink">{item.name}</span>
        </Link>
        <div className="mt-auto flex items-center justify-between gap-2 px-1 pt-1.5">
          <span className="whitespace-nowrap text-[13px] font-semibold tabular-nums text-ink">
            {formatBdt(item.effectivePrice, currencySymbol)}
            {onSale && (
              <span className="ml-1.5 text-[11px] font-normal text-ink/45 line-through">{formatBdt(item.regularPrice, currencySymbol)}</span>
            )}
          </span>
          {quickAdd ? (
            <button
              type="button"
              onClick={() => void add(item, item.defaultVariantId!, photoRef.current)}
              disabled={status !== 'idle'}
              aria-label={`Add ${item.name} to bag`}
              className={cn(
                'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white shadow-md transition-all hover:scale-105 active:scale-95 disabled:cursor-not-allowed',
                status === 'added' ? 'bg-emerald-600' : 'bg-ink'
              )}
            >
              {status === 'adding' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : status === 'added' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Plus className="h-4 w-4" strokeWidth={2} />
              )}
            </button>
          ) : (
            <Link
              href={`/products/${item.slug}`}
              aria-label={`Choose options for ${item.name}`}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/80 text-ink ring-1 ring-ink/10 transition hover:bg-white"
            >
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          )}
        </div>
      </div>
    </motion.li>
  );
}
