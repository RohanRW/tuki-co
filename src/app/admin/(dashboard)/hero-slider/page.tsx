'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Edit, ImagePlus, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { MediaPickerModal } from '@/components/admin/media-picker-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';

interface HeroSlideRow {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  alignment: string;
  displayPosition: number;
  isActive: boolean;
}

export default function AdminHeroSliderPage() {
  const { toast } = useToast();
  const [slides, setSlides] = useState<HeroSlideRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editing, setEditing] = useState<HeroSlideRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HeroSlideRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [ctaLabel, setCtaLabel] = useState('SHOP TUKI & CO.');
  const [ctaHref, setCtaHref] = useState('/shop');
  const [imageUrl, setImageUrl] = useState('');
  const [alignment, setAlignment] = useState('left');
  const [displayPosition, setDisplayPosition] = useState(1);
  const [isActive, setIsActive] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/hero-slides');
      if (res.ok) {
        const data = (await res.json()) as { slides: HeroSlideRow[] };
        setSlides(data.slides);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setSubtitle('');
    setCtaLabel('SHOP TUKI & CO.');
    setCtaHref('/shop');
    setImageUrl('');
    setAlignment('left');
    setDisplayPosition(slides.length + 1);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (slide: HeroSlideRow) => {
    setEditing(slide);
    setTitle(slide.title);
    setSubtitle(slide.subtitle);
    setCtaLabel(slide.ctaLabel);
    setCtaHref(slide.ctaHref);
    setImageUrl(slide.imageUrl);
    setAlignment(slide.alignment);
    setDisplayPosition(slide.displayPosition);
    setIsActive(slide.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(
        editing ? `/api/admin/hero-slides/${editing.id}` : '/api/admin/hero-slides',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            subtitle,
            ctaLabel,
            ctaHref,
            imageUrl,
            alignment,
            displayPosition: Number(displayPosition),
            isActive,
          }),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({ title: 'Save failed', description: data.error, tone: 'error' });
        return;
      }
      toast({
        title: editing ? 'Hero slide updated' : 'Hero slide created',
        tone: 'success',
      });
      setModalOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/hero-slides/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        toast({ title: 'Hero slide deleted', tone: 'success' });
        setDeleteTarget(null);
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Hero Slider</h1>
          <p className="text-sm text-slate-500">
            Manage full-width homepage lookbook slides, headlines, and calls to action.
          </p>
        </div>
        <Button variant="primaryDark" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Slide
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : slides.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <SlidersHorizontal className="h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">No hero slides configured.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {slides.map((slide) => (
            <div
              key={slide.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white flex flex-col"
            >
              <div className="relative aspect-[16/8] w-full bg-slate-100">
                <Image
                  src={slide.imageUrl}
                  alt={slide.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <Badge variant={slide.isActive ? 'success' : 'default'}>
                    {slide.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                  <Badge variant="dark">#{slide.displayPosition}</Badge>
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900">{slide.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">{slide.subtitle}</p>
                  <p className="mt-1.5 text-[11px] text-terracotta-ink">
                    CTA: {slide.ctaLabel} &rarr; {slide.ctaHref}
                  </p>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(slide)}>
                    <Edit className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(slide)}
                    className="text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? 'Edit Hero Slide' : 'Create Hero Slide'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="slideTitle">Headline *</Label>
            <Input
              id="slideTitle"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="slideSub">Subtitle</Label>
            <Input
              id="slideSub"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="slideCta">Button Label *</Label>
              <Input
                id="slideCta"
                required
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="slideHref">Button Link *</Label>
              <Input
                id="slideHref"
                required
                value={ctaHref}
                onChange={(e) => setCtaHref(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Slide Image *</Label>
            <div className="flex gap-2">
              <Input
                required
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/api/media/hero/..."
              />
              <Button type="button" variant="outline" onClick={() => setPickerOpen(true)}>
                <ImagePlus className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="slideAlign">Text Alignment</Label>
              <NativeSelect
                id="slideAlign"
                value={alignment}
                onChange={(e) => setAlignment(e.target.value)}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="slideOrder">Display Order</Label>
              <Input
                id="slideOrder"
                type="number"
                min={0}
                value={displayPosition}
                onChange={(e) => setDisplayPosition(Number(e.target.value))}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <Checkbox checked={isActive} onCheckedChange={(c) => setIsActive(c === true)} />
            <span>Slide active on homepage</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primaryDark" disabled={saving}>
              {saving ? 'Saving...' : 'Save Slide'}
            </Button>
          </div>
        </form>
      </Dialog>

      <MediaPickerModal
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        defaultFolder="hero"
        onSelect={(a) => setImageUrl(a.url)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Hero Slide?"
        description={`Delete slide "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        destructive
        loading={saving}
        onConfirm={handleDelete}
      />
    </div>
  );
}
