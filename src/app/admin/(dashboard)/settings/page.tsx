'use client';

import React, { useEffect, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { MediaPickerModal } from '@/components/admin/media-picker-modal';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<
    null | 'logoUrl' | 'logoStackedUrl' | 'brandStoryImageUrl'
  >(null);

  const [form, setForm] = useState({
    brandName: 'Tuki & Co.',
    tagline: '',
    logoUrl: '',
    logoStackedUrl: '',
    logoMarkUrl: '',
    announcementText: '',
    announcementHref: '',
    announcementActive: true,
    footerDescription: '',
    brandStoryTitle: '',
    brandStoryBody: '',
    brandStoryFullContent: '',
    brandStoryImageUrl: '',
    orderPrefix: 'TK',
    privacyPolicyContent: '',
    termsPolicyContent: '',
    shippingPolicyContent: '',
    defaultSizeGuideContent: '',
    seoDefaultTitle: '',
    seoDefaultDescription: '',
  });

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/admin/settings');
        if (res.ok) {
          const data = (await res.json()) as { settings: typeof form };
          setForm({
            ...data.settings,
            announcementHref: data.settings.announcementHref ?? '',
            brandStoryImageUrl: data.settings.brandStoryImageUrl ?? '',
          });
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          announcementHref: form.announcementHref || null,
          brandStoryImageUrl: form.brandStoryImageUrl || null,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        toast({ title: 'Save failed', description: err.error, tone: 'error' });
        return;
      }
      toast({ title: 'Site settings saved', tone: 'success' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Skeleton className="h-96 w-full" />;

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Site Settings</h1>
          <p className="text-sm text-slate-500">
            Control transparent brand logos, announcement bar, brand story, policies, and storefront SEO.
          </p>
        </div>
        <Button type="submit" variant="primaryDark" disabled={saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>

      {/* Brand & Announcement */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Branding &amp; Announcement Bar</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sBrand">Brand Name *</Label>
            <Input
              id="sBrand"
              required
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sPrefix">Order Reference Prefix *</Label>
            <Input
              id="sPrefix"
              required
              value={form.orderPrefix}
              onChange={(e) =>
                setForm({ ...form, orderPrefix: e.target.value.toUpperCase() })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Navbar / Footer Transparent Logo</Label>
            <div className="flex gap-2">
              <Input
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setPickerTarget('logoUrl')}
              >
                <ImagePlus className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Stacked Transparent Logo</Label>
            <div className="flex gap-2">
              <Input
                value={form.logoStackedUrl}
                onChange={(e) => setForm({ ...form, logoStackedUrl: e.target.value })}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setPickerTarget('logoStackedUrl')}
              >
                <ImagePlus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-2">
          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="sAnnText">Announcement Bar Text</Label>
            <Input
              id="sAnnText"
              value={form.announcementText}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sAnnHref">Announcement Link</Label>
            <Input
              id="sAnnHref"
              value={form.announcementHref}
              onChange={(e) => setForm({ ...form, announcementHref: e.target.value })}
            />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <Checkbox
            checked={form.announcementActive}
            onCheckedChange={(c) => setForm({ ...form, announcementActive: c === true })}
          />
          <span>Display announcement bar above navigation</span>
        </label>
      </div>

      {/* Brand Story & Footer */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Brand Story &amp; Footer</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sStoryTitle">Brand Story Title</Label>
            <Input
              id="sStoryTitle"
              value={form.brandStoryTitle}
              onChange={(e) => setForm({ ...form, brandStoryTitle: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Brand Story Image</Label>
            <div className="flex gap-2">
              <Input
                value={form.brandStoryImageUrl}
                onChange={(e) => setForm({ ...form, brandStoryImageUrl: e.target.value })}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setPickerTarget('brandStoryImageUrl')}
              >
                <ImagePlus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sStoryBody">Homepage Story Excerpt</Label>
          <Textarea
            id="sStoryBody"
            value={form.brandStoryBody}
            onChange={(e) => setForm({ ...form, brandStoryBody: e.target.value })}
            className="min-h-[70px]"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sStoryFull">Full About Us Narrative</Label>
          <Textarea
            id="sStoryFull"
            value={form.brandStoryFullContent}
            onChange={(e) => setForm({ ...form, brandStoryFullContent: e.target.value })}
            className="min-h-[120px]"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sFooter">Footer Brand Summary</Label>
          <Input
            id="sFooter"
            value={form.footerDescription}
            onChange={(e) => setForm({ ...form, footerDescription: e.target.value })}
          />
        </div>
      </div>

      {/* Policies & Default SEO */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Policies &amp; Default SEO</h2>
        <div className="space-y-1.5">
          <Label htmlFor="sShip">Shipping &amp; Returns Policy</Label>
          <Textarea
            id="sShip"
            value={form.shippingPolicyContent}
            onChange={(e) => setForm({ ...form, shippingPolicyContent: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sGuide">Default Size Guide</Label>
          <Textarea
            id="sGuide"
            value={form.defaultSizeGuideContent}
            onChange={(e) =>
              setForm({ ...form, defaultSizeGuideContent: e.target.value })
            }
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sPrivacy">Privacy Policy</Label>
            <Textarea
              id="sPrivacy"
              value={form.privacyPolicyContent}
              onChange={(e) => setForm({ ...form, privacyPolicyContent: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sTerms">Terms of Service</Label>
            <Textarea
              id="sTerms"
              value={form.termsPolicyContent}
              onChange={(e) => setForm({ ...form, termsPolicyContent: e.target.value })}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="sSeoTitle">Default SEO Title</Label>
            <Input
              id="sSeoTitle"
              value={form.seoDefaultTitle}
              onChange={(e) => setForm({ ...form, seoDefaultTitle: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sSeoDesc">Default SEO Description</Label>
            <Input
              id="sSeoDesc"
              value={form.seoDefaultDescription}
              onChange={(e) => setForm({ ...form, seoDefaultDescription: e.target.value })}
            />
          </div>
        </div>
      </div>

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        onOpenChange={(open) => !open && setPickerTarget(null)}
        defaultFolder={pickerTarget === 'brandStoryImageUrl' ? 'editorial' : 'brand'}
        onSelect={(asset) => {
          if (pickerTarget) {
            setForm((prev) => ({ ...prev, [pickerTarget]: asset.url }));
          }
        }}
      />
    </form>
  );
}
