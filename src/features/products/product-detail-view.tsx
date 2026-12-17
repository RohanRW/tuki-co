'use client';

import React, { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight, Maximize2, Ruler, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { ProductCard } from '@/components/storefront/product-card';
import { QuantityStepper } from '@/components/storefront/quantity-stepper';
import { SectionHeading } from '@/components/storefront/section-heading';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { useCart } from '@/features/cart/cart-context';
import { genderLabel } from '@/lib/catalog';
import { flyIntoBag } from '@/lib/fly-to-bag';
import { formatBdt } from '@/lib/database/money';
import { cn } from '@/lib/utils';
import type { ProductCardDTO, ProductDetailDTO } from '@/types/domain';
import { findMatchingVariant, hasCombinationInStock } from './variant-utils';

interface ProductDetailViewProps {
  product: ProductDetailDTO;
  relatedProducts: ProductCardDTO[];
  defaultSizeGuide?: string;
  currencySymbol?: string;
}

const optionLabel = 'text-[11px] font-semibold uppercase tracking-[0.18em] text-ink';

export function ProductDetailView({
  product,
  relatedProducts,
  defaultSizeGuide,
  currencySymbol = '৳',
}: ProductDetailViewProps) {
  const { addItem, mutating } = useCart();

  const initialVariant = useMemo(() => {
    return (
      product.variants.find((v) => v.isDefault && v.stock > 0) ??
      product.variants.find((v) => v.stock > 0) ??
      product.variants[0] ??
      null
    );
  }, [product.variants]);

  const [selectedSize, setSelectedSize] = useState<string | null>(initialVariant?.size ?? null);
  const [selectedColor, setSelectedColor] = useState<string | null>(
    initialVariant?.colorName ?? null
  );
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number } | null>(null);
  const [zoomModalOpen, setZoomModalOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const mainImageRef = useRef<HTMLImageElement>(null);

  const selectedVariant = useMemo(
    () => findMatchingVariant(product.variants, selectedSize, selectedColor),
    [product.variants, selectedSize, selectedColor]
  );

  const activeImage = product.images[activeImageIdx] ?? product.images[0] ?? null;

  const priceOnRequest = product.regularPrice === 0;
  const activePrice = selectedVariant?.effectivePrice ?? product.effectivePrice;
  const activeRegularPrice =
    selectedVariant?.priceOverride != null
      ? Math.max(product.regularPrice, selectedVariant.priceOverride)
      : product.regularPrice;
  const hasDiscount = activePrice < activeRegularPrice;
  const maxStock = selectedVariant?.stock ?? 0;
  const audience = genderLabel(product.gender) ?? 'Boys & Girls';

  const handleSelectColor = (colorName: string) => {
    setSelectedColor(colorName);
    setQuantity(1);

    // Switch gallery to matching color image if available
    const matchingImgIdx = product.images.findIndex(
      (img) => img.colorName?.toLowerCase() === colorName.toLowerCase()
    );
    if (matchingImgIdx >= 0) setActiveImageIdx(matchingImgIdx);

    // If current size+color is out of stock, auto-select the first in-stock size for this color
    if (
      product.availableSizes.length > 0 &&
      !hasCombinationInStock(product.variants, selectedSize, colorName)
    ) {
      const firstValid = product.variants.find(
        (v) => v.colorName === colorName && v.isActive && v.stock > 0
      );
      if (firstValid?.size) setSelectedSize(firstValid.size);
    }
  };

  const handleSelectSize = (size: string) => {
    setSelectedSize(size);
    setQuantity(1);

    if (
      product.availableColors.length > 0 &&
      !hasCombinationInStock(product.variants, size, selectedColor)
    ) {
      const firstValid = product.variants.find(
        (v) => v.size === size && v.isActive && v.stock > 0
      );
      if (firstValid?.colorName) setSelectedColor(firstValid.colorName);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setZoomOrigin({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleAddToCart = async () => {
    if (!selectedVariant || maxStock <= 0 || priceOnRequest) return;
    const safeQty = Math.min(Math.max(1, quantity), maxStock);
    // The photo flies into the header bag (instead of opening the drawer) as soon as the shopper
    // taps; the request runs underneath the animation.
    const flight = flyIntoBag(mainImageRef.current);
    await addItem(product.id, selectedVariant.id, safeQty, { openDrawer: false });
    await flight;
  };

  const sizeGuideContent = product.sizeGuide || defaultSizeGuide || null;

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-10 pt-5 sm:px-6 sm:pt-8 lg:px-8">
      {/* Breadcrumb: one line, scrolls sideways on narrow screens */}
      <nav
        aria-label="Breadcrumb"
        className="no-scrollbar mb-5 flex items-center gap-1 overflow-x-auto whitespace-nowrap text-[11px] uppercase tracking-[0.14em] text-ink-subtle sm:mb-8"
      >
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        <ChevronRight className="h-3 w-3 shrink-0" />
        {product.parentCategorySlug && product.parentCategoryName && (
          <>
            <Link href={`/category/${product.parentCategorySlug}`} className="hover:text-ink">
              {product.parentCategoryName}
            </Link>
            <ChevronRight className="h-3 w-3 shrink-0" />
          </>
        )}
        <Link href={`/category/${product.categorySlug}`} className="hover:text-ink">
          {product.categoryName}
        </Link>
        <ChevronRight className="h-3 w-3 shrink-0" />
        <span className="text-ink">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10 lg:gap-16">
        {/* Gallery */}
        <div className="space-y-3 md:sticky md:top-24 md:self-start">
          <div
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setZoomOrigin(null)}
            onClick={() => activeImage && setZoomModalOpen(true)}
            className="group relative aspect-square w-full cursor-zoom-in overflow-hidden rounded-2xl bg-cream sm:rounded-3xl"
          >
            {activeImage ? (
              <Image
                ref={mainImageRef}
                src={activeImage.url}
                alt={activeImage.altText}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                style={
                  zoomOrigin
                    ? { transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`, transform: 'scale(1.38)' }
                    : undefined
                }
                className="object-cover transition-transform duration-200 ease-out"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-ink-subtle">
                Image coming soon
              </div>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setZoomModalOpen(true);
              }}
              aria-label="Zoom image"
              className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink backdrop-blur-sm transition hover:bg-white"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`Show image ${idx + 1}`}
                  aria-current={idx === activeImageIdx}
                  className={cn(
                    'relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-cream transition-all',
                    idx === activeImageIdx
                      ? 'ring-2 ring-ink ring-offset-2 ring-offset-canvas'
                      : 'opacity-60 hover:opacity-100'
                  )}
                >
                  <Image src={img.url} alt={img.altText} fill sizes="72px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product info */}
        <div className="flex flex-col">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-subtle">
            {product.categoryName} · {audience}
            {product.isNewArrival && <span className="text-terracotta-ink"> · New</span>}
          </p>

          <h1 className="mt-2 font-serif text-[32px] font-medium leading-[1.1] text-ink sm:text-[42px]">
            {product.name}
          </h1>

          <div className="mt-4 flex items-baseline gap-3">
            <span data-testid="pdp-price" className="text-2xl font-semibold text-ink">
              {priceOnRequest ? 'Price on request' : formatBdt(activePrice, currencySymbol)}
            </span>
            {hasDiscount && (
              <span className="text-base text-ink-subtle line-through">
                {formatBdt(activeRegularPrice, currencySymbol)}
              </span>
            )}
          </div>

          <p className="mt-2 text-xs text-ink-subtle">
            Code{' '}
            <strong data-testid="pdp-product-code" className="select-all font-mono font-medium text-ink-muted">
              {product.productCode}
            </strong>
          </p>

          {product.description && (
            <p className="mt-6 text-sm leading-relaxed text-ink-muted">{product.description}</p>
          )}

          <div className="mt-8 space-y-7">
            {product.availableColors.length > 0 && (
              <div>
                <p className={optionLabel}>
                  Color <span className="ml-1 font-normal normal-case tracking-normal text-ink-muted">{selectedColor}</span>
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {product.availableColors.map((color) => {
                    const isSelected = selectedColor === color.name;
                    const available = hasCombinationInStock(product.variants, null, color.name);
                    return (
                      <button
                        key={color.name}
                        type="button"
                        disabled={!available}
                        onClick={() => handleSelectColor(color.name)}
                        aria-label={`Select color ${color.name}`}
                        aria-pressed={isSelected}
                        className={cn(
                          'inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-medium transition-all',
                          isSelected
                            ? 'bg-ink text-white'
                            : 'bg-white text-ink ring-1 ring-inset ring-hairline hover:ring-ink/40',
                          !available && 'cursor-not-allowed opacity-40 line-through'
                        )}
                      >
                        {color.hex && (
                          <span
                            className="h-3.5 w-3.5 rounded-full ring-1 ring-ink/15"
                            style={{ backgroundColor: color.hex }}
                          />
                        )}
                        {color.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {product.availableSizes.length > 0 && (
              <div>
                <div className="flex items-center justify-between">
                  <p className={optionLabel}>
                    Size <span className="ml-1 font-normal normal-case tracking-normal text-ink-muted">{selectedSize}</span>
                  </p>
                  {sizeGuideContent && (
                    <button
                      type="button"
                      onClick={() => setSizeGuideOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline"
                    >
                      <Ruler className="h-3.5 w-3.5" />
                      Size Guide
                    </button>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {product.availableSizes.map((size) => {
                    const isSelected = selectedSize === size;
                    const comboInStock = hasCombinationInStock(product.variants, size, selectedColor);
                    const anyStockForSize = hasCombinationInStock(product.variants, size, null);
                    const disabled = !anyStockForSize || (selectedColor !== null && !comboInStock);

                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleSelectSize(size)}
                        data-testid={`size-option-${size}`}
                        aria-pressed={isSelected}
                        className={cn(
                          'h-11 min-w-[60px] rounded-full px-4 text-xs font-medium transition-all',
                          isSelected
                            ? 'bg-ink text-white'
                            : 'bg-white text-ink ring-1 ring-inset ring-hairline hover:ring-ink/40',
                          disabled && 'cursor-not-allowed bg-cream/60 text-ink-subtle line-through opacity-50 ring-0'
                        )}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Availability (no exact stock numbers unless running low) */}
            <p className="text-xs font-medium">
              {maxStock > 5 ? (
                <span className="text-emerald-700">In stock, ready to ship</span>
              ) : maxStock > 0 ? (
                <span className="text-amber-700">Only {maxStock} left</span>
              ) : (
                <span className="text-red-600">This option is currently unavailable</span>
              )}
            </p>

            <div className="flex items-center gap-3">
              <QuantityStepper
                size="lg"
                value={maxStock === 0 ? 0 : quantity}
                valueTestId="pdp-quantity"
                canDecrease={quantity > 1 && maxStock > 0}
                canIncrease={quantity < maxStock && maxStock > 0}
                onDecrease={() => setQuantity((q) => Math.max(1, q - 1))}
                onIncrease={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                className="shrink-0"
              />
              <Button
                type="button"
                variant="primaryDark"
                loading={mutating}
                disabled={mutating || !selectedVariant || maxStock <= 0 || priceOnRequest}
                onClick={handleAddToCart}
                data-testid="add-to-cart-btn"
                className="h-12 flex-1 rounded-full text-[12px] font-semibold uppercase tracking-[0.14em]"
              >
                {!mutating && <ShoppingBag className="h-4 w-4" />}
                {priceOnRequest
                  ? 'Enquire for details'
                  : maxStock <= 0
                    ? 'Out of Stock'
                    : mutating
                      ? 'Adding…'
                      : 'Add to Cart'}
              </Button>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 rounded-2xl bg-cream/70 p-5 text-xs text-ink-muted sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" strokeWidth={1.75} />
              <div>
                <p className="font-semibold text-ink">Delivery across Bangladesh</p>
                <p className="mt-0.5 leading-relaxed">1–2 days in Dhaka, 3–5 days nationwide.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" strokeWidth={1.75} />
              <div>
                <p className="font-semibold text-ink">Cash on Delivery</p>
                <p className="mt-0.5 leading-relaxed">Pay at your doorstep when it arrives.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-20 sm:mt-28">
          <SectionHeading title="You May Also Love" />
          <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-9 sm:mt-10 sm:gap-x-5 md:grid-cols-4 lg:gap-x-7">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} currencySymbol={currencySymbol} />
            ))}
          </div>
        </section>
      )}

      <Dialog open={zoomModalOpen} onOpenChange={setZoomModalOpen} title={product.name} className="max-w-3xl">
        {activeImage && (
          <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-cream">
            <Image
              src={activeImage.url}
              alt={activeImage.altText}
              fill
              sizes="(max-width: 768px) 95vw, 700px"
              className="object-contain"
            />
          </div>
        )}
      </Dialog>

      <Dialog
        open={sizeGuideOpen}
        onOpenChange={setSizeGuideOpen}
        title="Size Guide"
        description={`Measurements for ${product.name}`}
      >
        <div className="whitespace-pre-line rounded-xl bg-cream p-4 text-sm leading-relaxed text-ink">
          {sizeGuideContent}
        </div>
      </Dialog>
    </div>
  );
}
