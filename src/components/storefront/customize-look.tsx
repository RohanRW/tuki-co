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
  Sparkles,
} from 'lucide-react';
import { SectionHeading } from '@/components/storefront/section-heading';
import { useCart } from '@/features/cart/cart-context';
import { flyIntoBag } from '@/lib/fly-to-bag';
import { formatBdt } from '@/lib/database/money';
import { LOOK_ITEM_LABELS, type LookDTO, type LookItemDTO } from '@/lib/lookbook';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;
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
    const ok = await addItem(item.productId, variantId, 1, { openDrawer: false });
    if (!ok) {
      setStatus('idle');
      return;
    }
    setStatus('added');
    await flyIntoBag(photo);
    setTimeout(() => setStatus('idle'), 1600);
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

      <motion.div
        aria-roledescription="carousel"
        onKeyDown={onKeyDown}
        className="relative isolate mt-8 overflow-hidden rounded-[28px] sm:mt-10 sm:rounded-[36px]"
        animate={{ backgroundColor: look.accent }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        style={{ backgroundColor: look.accent }}
      >
        {/* Atmosphere: soft light blooms */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-white/60 blur-3xl" />
          <div className="absolute -bottom-32 right-[-10%] h-[460px] w-[460px] rounded-full bg-white/50 blur-3xl" />
        </div>

        <div className="grid items-center gap-6 px-4 pb-4 pt-6 sm:px-8 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10 lg:px-12 lg:pt-12">
          {/* ---------------------------------- Left: the model ---------------------------------- */}
          <div className="relative mx-auto w-full max-w-[340px] min-[420px]:max-w-[370px] sm:max-w-[400px] lg:max-w-[430px]">
            {/* The look's letter, set large behind the model */}
            <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={look.id}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 0.14, y: 0 }}
                  exit={{ opacity: 0, y: -30 }}
                  transition={{ duration: 0.7, ease: EASE }}
                  className="block select-none font-serif text-[78vw] font-medium italic leading-none sm:text-[420px] lg:text-[460px]"
                  style={{ color: look.accentInk }}
                >
                  {look.code}
                </motion.span>
              </AnimatePresence>
            </div>

            <div className="relative aspect-[3/4] w-full" style={{ perspective: 1800 }}>
              {/* Halo and floor shadow: the cut-out model stands in the light, no card behind it */}
              <div
                aria-hidden
                className="absolute inset-x-[6%] top-[8%] bottom-[10%] rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.85),rgba(255,255,255,0.35)_55%,transparent)]"
              />
              <motion.div
                aria-hidden
                className="absolute bottom-[2.2%] left-1/2 h-[5.5%] w-[46%] -translate-x-1/2 rounded-[50%] blur-md"
                animate={{ backgroundColor: look.accentInk, opacity: 0.32 }}
                transition={{ duration: 0.8 }}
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
                  className="absolute inset-0 cursor-grab"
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
              className="group relative mx-auto mt-3 flex items-center gap-1.5 rounded-full bg-white/70 px-4 py-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink shadow-[0_6px_18px_-10px_rgba(38,35,32,0.4)] backdrop-blur-sm transition hover:bg-white"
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
            <p className="flex flex-wrap items-center gap-x-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/60">
              <span style={{ color: look.accentInk }}>Look {look.code}</span>
              <span aria-hidden className="h-1 w-1 rounded-full bg-ink/30" />
              <span className="tabular-nums">
                {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
              </span>
            </p>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={look.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                <h3 className="mt-3 font-serif text-[40px] font-medium italic leading-[1.02] text-ink sm:text-[52px] lg:text-[58px]">
                  {look.title}
                </h3>
                <p className="mt-3 max-w-md font-serif text-base italic leading-relaxed text-ink/70 sm:text-lg">
                  {look.tagline}
                </p>

                <div className="mt-6 flex items-baseline justify-between gap-3">
                  <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink">Shop the look</h4>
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
                      onToggle={() => setOpenSlug((s) => (s === item.slug ? null : item.slug))}
                    />
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {extras.length > 0 && (
          <TukiPlus items={extras} accent={look.accent} accentInk={look.accentInk} currencySymbol={currencySymbol} />
        )}
      </motion.div>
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
        sizes="(max-width: 640px) 90vw, 430px"
        className="pointer-events-none select-none object-contain object-bottom drop-shadow-[0_18px_22px_rgba(38,35,32,0.16)] transition-transform duration-500 group-hover:scale-[1.015]"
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
        'absolute top-1/2 z-30 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-ink shadow-[0_8px_24px_-8px_rgba(38,35,32,0.35)] backdrop-blur transition hover:scale-105 hover:bg-white active:scale-95',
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
        'overflow-hidden rounded-[22px] bg-white/75 ring-1 ring-white backdrop-blur-md transition-shadow duration-300',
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
          <span className="mt-1 line-clamp-2 block text-sm font-medium leading-snug text-ink sm:text-[15px]">{item.name}</span>
          {!open && <span className="mt-1 block text-xs text-ink/50">Tap to see price</span>}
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
  return (
    <div className="px-4 pb-6 pt-6 sm:px-8 sm:pb-10 lg:px-12">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: accentInk }}>
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
            Tuki Plus
          </p>
          <p className="mt-1 font-serif text-xl italic text-ink sm:text-2xl">Little extras to finish the look</p>
        </div>
        <Link
          href="/shop"
          className="hidden shrink-0 items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/70 transition hover:text-ink sm:inline-flex"
        >
          Shop all <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Link>
      </div>

      <motion.ul
        variants={plusList}
        initial="hidden"
        whileInView="shown"
        viewport={{ once: true, amount: 0.15 }}
        className="no-scrollbar -mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 pt-1 sm:-mx-8 sm:scroll-px-8 sm:gap-4 sm:px-8 lg:-mx-12 lg:scroll-px-12 lg:px-12"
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
    <motion.li variants={plusCard} className="group relative w-[156px] shrink-0 snap-start sm:w-[184px]">
      <div className="relative overflow-hidden rounded-[22px] bg-white/35 p-2.5 ring-1 ring-white/70 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:bg-white/50 hover:shadow-[0_22px_40px_-24px_rgba(38,35,32,0.5)]">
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
                sizes="184px"
                className="object-contain p-2 mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
              />
            )}
          </span>
          <span className="mt-2 line-clamp-1 block px-1 text-[13px] font-medium text-ink">{item.name}</span>
        </Link>
        <div className="mt-1 flex items-center justify-between gap-2 px-1">
          <span className="text-[13px] font-semibold text-ink">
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
