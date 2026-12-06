'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ImagePlus, Plus, Star, Trash2 } from 'lucide-react';
import { MediaPickerModal, type MediaAssetItem } from '@/components/admin/media-picker-modal';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { bdtToMinor, minorToBdt } from '@/lib/database/money';
import { slugify } from '@/lib/validation/common';

interface VariantFormRow {
  id?: string;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  stock: number;
  priceOverrideBdt: string;
  isDefault: boolean;
  isActive: boolean;
}

interface ImageFormRow {
  id?: string;
  url: string;
  altText: string;
  colorName: string;
  isPrimary: boolean;
}

export interface ProductInitialData {
  id: string;
  productCode: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  regularPrice: number;
  salePrice: number | null;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isPublished: boolean;
  gender?: string;
  sizeGuide: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  variants: {
    id: string;
    sku: string;
    size: string | null;
    colorName: string | null;
    colorHex: string | null;
    stock: number;
    priceOverride: number | null;
    isDefault: boolean;
    isActive: boolean;
  }[];
  images: {
    id: string;
    url: string;
    altText: string;
    colorName: string | null;
    isPrimary: boolean;
  }[];
}

interface CategoryOption {
  id: string;
  name: string;
  parentId: string | null;
}

export function ProductForm({ initial }: { initial?: ProductInitialData }) {
  const router = useRouter();
  const { toast } = useToast();

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const [productCode, setProductCode] = useState(initial?.productCode ?? '');
  const [name, setName] = useState(initial?.name ?? '');
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugEdited, setSlugEdited] = useState(Boolean(initial));
  const [description, setDescription] = useState(initial?.description ?? '');
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '');
  const [regularPriceBdt, setRegularPriceBdt] = useState(
    initial ? String(minorToBdt(initial.regularPrice)) : ''
  );
  const [salePriceBdt, setSalePriceBdt] = useState(
    initial?.salePrice != null ? String(minorToBdt(initial.salePrice)) : ''
  );
  const [isNewArrival, setIsNewArrival] = useState(initial?.isNewArrival ?? true);
  const [isBestSeller, setIsBestSeller] = useState(initial?.isBestSeller ?? false);
  const [isPublished, setIsPublished] = useState(initial?.isPublished ?? true);
  const [gender, setGender] = useState<'BOY' | 'GIRL' | 'UNISEX'>(
    initial?.gender === 'BOY' || initial?.gender === 'GIRL' ? initial.gender : 'UNISEX'
  );
  const [sizeGuide, setSizeGuide] = useState(initial?.sizeGuide ?? '');
  const [seoTitle, setSeoTitle] = useState(initial?.seoTitle ?? '');
  const [seoDescription, setSeoDescription] = useState(initial?.seoDescription ?? '');

  const [variants, setVariants] = useState<VariantFormRow[]>(
    initial?.variants.length
      ? initial.variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          size: v.size ?? '',
          colorName: v.colorName ?? '',
          colorHex: v.colorHex ?? '',
          stock: v.stock,
          priceOverrideBdt:
            v.priceOverride != null ? String(minorToBdt(v.priceOverride)) : '',
          isDefault: v.isDefault,
          isActive: v.isActive,
        }))
      : [
          {
            sku: '',
            size: '',
            colorName: '',
            colorHex: '',
            stock: 10,
            priceOverrideBdt: '',
            isDefault: true,
            isActive: true,
          },
        ]
  );

  const [images, setImages] = useState<ImageFormRow[]>(
    initial?.images.map((i) => ({
      id: i.id,
      url: i.url,
      altText: i.altText,
      colorName: i.colorName ?? '',
      isPrimary: i.isPrimary,
    })) ?? []
  );

  useEffect(() => {
    void (async () => {
      const res = await fetch('/api/admin/categories');
      if (res.ok) {
        const data = (await res.json()) as { categories: CategoryOption[] };
        setCategories(data.categories);
        if (!categoryId && data.categories.length > 0) {
          setCategoryId(data.categories[0]!.id);
        }
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugEdited) {
      setSlug(slugify(val));
    }
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      {
        sku: productCode ? `${productCode}-V${prev.length + 1}` : '',
        size: '',
        colorName: '',
        colorHex: '',
        stock: 0,
        priceOverrideBdt: '',
        isDefault: false,
        isActive: true,
      },
    ]);
  };

  const updateVariant = (idx: number, patch: Partial<VariantFormRow>) => {
    setVariants((prev) =>
      prev.map((row, i) => {
        if (patch.isDefault) {
          return i === idx ? { ...row, ...patch, isDefault: true } : { ...row, isDefault: false };
        }
        return i === idx ? { ...row, ...patch } : row;
      })
    );
  };

  const removeVariant = (idx: number) => {
    if (variants.length <= 1) {
      toast({
        title: 'Minimum 1 variant required',
        description: 'Every product needs at least a default variant.',
        tone: 'error',
      });
      return;
    }
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleMediaSelected = (asset: MediaAssetItem) => {
    setImages((prev) => [
      ...prev,
      {
        url: asset.url,
        altText: asset.altText || name || asset.fileName,
        colorName: '',
        isPrimary: prev.length === 0,
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        productCode: productCode.trim(),
        name: name.trim(),
        slug: slug.trim(),
        description,
        categoryId,
        regularPrice: bdtToMinor(Number(regularPriceBdt)),
        salePrice: salePriceBdt ? bdtToMinor(Number(salePriceBdt)) : null,
        isNewArrival,
        isBestSeller,
        isPublished,
        gender,
        sizeGuide: sizeGuide || null,
        seoTitle: seoTitle || null,
        seoDescription: seoDescription || null,
        variants: variants.map((v, i) => ({
          ...(v.id ? { id: v.id } : {}),
          sku: v.sku.trim(),
          size: v.size.trim() || null,
          colorName: v.colorName.trim() || null,
          colorHex: v.colorHex.trim() || null,
          stock: Number(v.stock),
          reservedStock: 0,
          priceOverride: v.priceOverrideBdt ? bdtToMinor(Number(v.priceOverrideBdt)) : null,
          isDefault: variants.some((x) => x.isDefault) ? v.isDefault : i === 0,
          isActive: v.isActive,
        })),
        images: images.map((img, i) => ({
          ...(img.id ? { id: img.id } : {}),
          url: img.url,
          altText: img.altText || name,
          colorName: img.colorName.trim() || null,
          displayPosition: i,
          isPrimary: images.some((x) => x.isPrimary) ? img.isPrimary : i === 0,
        })),
      };

      const url = initial
        ? `/api/admin/products/${initial.id}`
        : '/api/admin/products';
      const method = initial ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: 'Save failed',
          description: data.error || 'Please check product fields and variants.',
          tone: 'error',
        });
        return;
      }

      toast({
        title: initial ? 'Product updated' : 'Product created',
        tone: 'success',
      });
      router.push('/admin/products');
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button asChild type="button" variant="outline" size="sm">
            <Link href="/admin/products">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>
          </Button>
          <h1 className="text-2xl font-semibold text-slate-900">
            {initial ? `Edit ${initial.name}` : 'Add New Product'}
          </h1>
        </div>
        <Button type="submit" variant="primaryDark" disabled={saving}>
          {saving ? 'Saving...' : initial ? 'Save Changes' : 'Create Product'}
        </Button>
      </div>

      {/* Core Info */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Basic Information</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pName">Product Name *</Label>
            <Input
              id="pName"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pCode">Unique Product Code *</Label>
            <Input
              id="pCode"
              required
              placeholder="e.g. TK-WR-009"
              value={productCode}
              onChange={(e) => setProductCode(e.target.value.toUpperCase())}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pSlug">URL Slug *</Label>
            <Input
              id="pSlug"
              required
              value={slug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(e.target.value);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pCategory">Category *</Label>
            <NativeSelect
              id="pCategory"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.parentId ? `↳ ${c.name}` : c.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pRegPrice">Regular Price (BDT ৳) *</Label>
            <Input
              id="pRegPrice"
              type="number"
              step="0.01"
              min="1"
              required
              value={regularPriceBdt}
              onChange={(e) => setRegularPriceBdt(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pSalePrice">Sale Price (BDT ৳, optional)</Label>
            <Input
              id="pSalePrice"
              type="number"
              step="0.01"
              min="0"
              value={salePriceBdt}
              onChange={(e) => setSalePriceBdt(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pGender">Audience (Boy / Girl Filter) *</Label>
            <NativeSelect
              id="pGender"
              value={gender}
              onChange={(e) => setGender(e.target.value as 'BOY' | 'GIRL' | 'UNISEX')}
            >
              <option value="UNISEX">Unisex (Shows in both Boy &amp; Girl)</option>
              <option value="GIRL">Girl</option>
              <option value="BOY">Boy</option>
            </NativeSelect>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pDesc">Description</Label>
          <Textarea
            id="pDesc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <Checkbox checked={isPublished} onCheckedChange={(c) => setIsPublished(c === true)} />
            <span>Published on Storefront</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <Checkbox checked={isNewArrival} onCheckedChange={(c) => setIsNewArrival(c === true)} />
            <span>New Arrival</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <Checkbox checked={isBestSeller} onCheckedChange={(c) => setIsBestSeller(c === true)} />
            <span>Best Seller</span>
          </label>
        </div>
      </div>

      {/* Product Images */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Product Gallery</h2>
            <p className="text-xs text-slate-500">
              Optionally associate a Color Name so the storefront gallery switches automatically when selected.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
            <ImagePlus className="h-4 w-4" />
            Add Image
          </Button>
        </div>

        {images.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
            No images added yet. Click &ldquo;Add Image&rdquo; to select or upload.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
            {images.map((img, idx) => (
              <div
                key={`${img.url}-${idx}`}
                className="flex flex-col gap-2 rounded-lg border border-slate-200 p-3"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-md bg-slate-100">
                  <Image src={img.url} alt={img.altText} fill sizes="220px" className="object-cover" />
                </div>
                <Input
                  placeholder="Color link (e.g. Cream)"
                  value={img.colorName}
                  onChange={(e) =>
                    setImages((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, colorName: e.target.value } : row
                      )
                    )
                  }
                />
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() =>
                      setImages((prev) =>
                        prev.map((row, i) => ({ ...row, isPrimary: i === idx }))
                      )
                    }
                    className={`inline-flex items-center gap-1 text-xs font-medium ${
                      img.isPrimary ? 'text-terracotta-ink' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Star className="h-3.5 w-3.5" />
                    {img.isPrimary ? 'Primary' : 'Set Primary'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-slate-400 hover:text-red-600"
                    aria-label="Remove image"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Variants Matrix */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Variants &amp; Stock
            </h2>
            <p className="text-xs text-slate-500">
              Supports Size + Color, Size only, Color only, or leave both blank for a single default variant.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addVariantRow}>
            <Plus className="h-4 w-4" />
            Add Variant
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-2 pr-2 font-medium">SKU *</th>
                <th className="pb-2 pr-2 font-medium">Size</th>
                <th className="pb-2 pr-2 font-medium">Color Name</th>
                <th className="pb-2 pr-2 font-medium">Color Hex</th>
                <th className="pb-2 pr-2 font-medium">Stock *</th>
                <th className="pb-2 pr-2 font-medium">Price Override (৳)</th>
                <th className="pb-2 pr-2 font-medium">Default</th>
                <th className="pb-2 text-right font-medium">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {variants.map((v, idx) => (
                <tr key={idx}>
                  <td className="py-2 pr-2 min-w-[140px]">
                    <Input
                      required
                      value={v.sku}
                      onChange={(e) => updateVariant(idx, { sku: e.target.value })}
                      placeholder="TK-SKU-01"
                    />
                  </td>
                  <td className="py-2 pr-2 min-w-[95px]">
                    <Input
                      value={v.size}
                      onChange={(e) => updateVariant(idx, { size: e.target.value })}
                      placeholder="2–3Y"
                    />
                  </td>
                  <td className="py-2 pr-2 min-w-[110px]">
                    <Input
                      value={v.colorName}
                      onChange={(e) => updateVariant(idx, { colorName: e.target.value })}
                      placeholder="Cream"
                    />
                  </td>
                  <td className="py-2 pr-2 min-w-[95px]">
                    <Input
                      value={v.colorHex}
                      onChange={(e) => updateVariant(idx, { colorHex: e.target.value })}
                      placeholder="#F3EAD8"
                    />
                  </td>
                  <td className="py-2 pr-2 w-24">
                    <Input
                      type="number"
                      min={0}
                      required
                      value={v.stock}
                      onChange={(e) =>
                        updateVariant(idx, { stock: Number(e.target.value) })
                      }
                    />
                  </td>
                  <td className="py-2 pr-2 w-28">
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={v.priceOverrideBdt}
                      onChange={(e) =>
                        updateVariant(idx, { priceOverrideBdt: e.target.value })
                      }
                      placeholder="Optional"
                    />
                  </td>
                  <td className="py-2 pr-2 text-center">
                    <input
                      type="radio"
                      name="defaultVariant"
                      checked={v.isDefault}
                      onChange={() => updateVariant(idx, { isDefault: true })}
                    />
                  </td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={() => removeVariant(idx)}
                      className="text-slate-400 hover:text-red-600 p-1"
                      aria-label="Remove variant"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Size Guide & SEO */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Size Guide &amp; SEO Metadata</h2>
        <div className="space-y-1.5">
          <Label htmlFor="pSizeGuide">Size Guide Notes (Optional)</Label>
          <Textarea
            id="pSizeGuide"
            value={sizeGuide}
            onChange={(e) => setSizeGuide(e.target.value)}
            placeholder="2–3Y: Chest 56 cm, Length 52 cm..."
            className="min-h-[70px]"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pSeoTitle">SEO Title</Label>
            <Input
              id="pSeoTitle"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pSeoDesc">SEO Description</Label>
            <Input
              id="pSeoDesc"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
            />
          </div>
        </div>
      </div>

      <MediaPickerModal
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        defaultFolder="products"
        onSelect={handleMediaSelected}
      />
    </form>
  );
}
