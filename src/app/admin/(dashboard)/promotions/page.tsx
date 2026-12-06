'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Edit, ImagePlus, Megaphone, Plus, Trash2 } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { BANNER_PLACEMENTS } from '@/types/enums';

interface PromoRow {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string | null;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  placement: string;
  backgroundColor: string;
  displayPosition: number;
  isActive: boolean;
}

export default function AdminPromotionsPage() {
  const { toast } = useToast();
  const [banners, setBanners] = useState<PromoRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editing, setEditing] = useState<PromoRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PromoRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [ctaLabel, setCtaLabel] = useState('EXPLORE OFFER');
  const [ctaHref, setCtaHref] = useState('/shop');
  const [imageUrl, setImageUrl] = useState('');
  const [placement, setPlacement] = useState('HOMEPAGE_MID');
  const [backgroundColor, setBackgroundColor] = useState('#F5EFE8');
  const [displayPosition, setDisplayPosition] = useState(1);
  const [isActive, setIsActive] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/promotions');
      if (res.ok) {
        const data = (await res.json()) as { banners: PromoRow[] };
        setBanners(data.banners);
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
    setBadgeText('LIMITED OFFER');
    setCtaLabel('SHOP NOW');
    setCtaHref('/shop');
    setImageUrl('');
    setPlacement('HOMEPAGE_MID');
    setBackgroundColor('#F5EFE8');
    setDisplayPosition(banners.length + 1);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (b: PromoRow) => {
    setEditing(b);
    setTitle(b.title);
    setSubtitle(b.subtitle);
    setBadgeText(b.badgeText ?? '');
    setCtaLabel(b.ctaLabel);
    setCtaHref(b.ctaHref);
    setImageUrl(b.imageUrl);
    setPlacement(b.placement);
    setBackgroundColor(b.backgroundColor);
    setDisplayPosition(b.displayPosition);
    setIsActive(b.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(
        editing ? `/api/admin/promotions/${editing.id}` : '/api/admin/promotions',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            subtitle,
            badgeText: badgeText || null,
            ctaLabel,
            ctaHref,
            imageUrl,
            placement,
            backgroundColor,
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
        title: editing ? 'Promotion updated' : 'Promotion created',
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
      const res = await fetch(`/api/admin/promotions/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        toast({ title: 'Promotion deleted', tone: 'success' });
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
          <h1 className="text-2xl font-semibold text-slate-900">Promotions</h1>
          <p className="text-sm text-slate-500">
            Configure seasonal banners and campaign spotlights across the storefront.
          </p>
        </div>
        <Button variant="primaryDark" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Promotion
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : banners.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <Megaphone className="h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">No promotional banners created.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {banners.map((b) => (
            <div
              key={b.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white flex flex-col"
            >
              <div className="relative h-44 w-full bg-slate-100">
                <Image
                  src={b.imageUrl}
                  alt={b.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <Badge variant={b.isActive ? 'success' : 'default'}>
                    {b.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                  <Badge>{b.placement}</Badge>
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900">{b.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{b.subtitle}</p>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(b)}>
                    <Edit className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(b)}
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
        title={editing ? 'Edit Promotional Banner' : 'Create Promotional Banner'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="promoTitle">Title *</Label>
              <Input
                id="promoTitle"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promoBadge">Badge Text</Label>
              <Input
                id="promoBadge"
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="promoSub">Subtitle</Label>
            <Textarea
              id="promoSub"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="promoCta">CTA Label *</Label>
              <Input
                id="promoCta"
                required
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promoHref">CTA Link *</Label>
              <Input
                id="promoHref"
                required
                value={ctaHref}
                onChange={(e) => setCtaHref(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Banner Image *</Label>
            <div className="flex gap-2">
              <Input
                required
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
              <Button type="button" variant="outline" onClick={() => setPickerOpen(true)}>
                <ImagePlus className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="promoPlace">Placement</Label>
              <NativeSelect
                id="promoPlace"
                value={placement}
                onChange={(e) => setPlacement(e.target.value)}
              >
                {BANNER_PLACEMENTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promoBg">Bg Color Hex</Label>
              <Input
                id="promoBg"
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promoPos">Position</Label>
              <Input
                id="promoPos"
                type="number"
                min={0}
                value={displayPosition}
                onChange={(e) => setDisplayPosition(Number(e.target.value))}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <Checkbox checked={isActive} onCheckedChange={(c) => setIsActive(c === true)} />
            <span>Banner Active</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primaryDark" disabled={saving}>
              {saving ? 'Saving...' : 'Save Banner'}
            </Button>
          </div>
        </form>
      </Dialog>

      <MediaPickerModal
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        defaultFolder="promotions"
        onSelect={(a) => setImageUrl(a.url)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Promotional Banner?"
        description={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        destructive
        loading={saving}
        onConfirm={handleDelete}
      />
    </div>
  );
}
