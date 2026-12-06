'use client';

import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Edit, ImagePlus } from 'lucide-react';
import { MediaPickerModal } from '@/components/admin/media-picker-modal';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';

interface HomepageSectionRow {
  id: string;
  key: string;
  title: string;
  subtitle: string;
  ctaLabel: string | null;
  ctaHref: string | null;
  imageUrl: string | null;
  configJson: string;
  displayPosition: number;
  isEnabled: boolean;
}

export default function AdminHomepageManagementPage() {
  const { toast } = useToast();
  const [sections, setSections] = useState<HomepageSectionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<HomepageSectionRow | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaHref, setCtaHref] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [configJson, setConfigJson] = useState('{}');

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/homepage-sections');
      if (res.ok) {
        const data = (await res.json()) as { sections: HomepageSectionRow[] };
        setSections(data.sections);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleEnabled = async (section: HomepageSectionRow, nextEnabled: boolean) => {
    const res = await fetch(`/api/admin/homepage-sections/${section.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: section.title,
        subtitle: section.subtitle,
        ctaLabel: section.ctaLabel,
        ctaHref: section.ctaHref,
        imageUrl: section.imageUrl,
        configJson: section.configJson,
        displayPosition: section.displayPosition,
        isEnabled: nextEnabled,
      }),
    });
    if (res.ok) {
      setSections((prev) =>
        prev.map((s) => (s.id === section.id ? { ...s, isEnabled: nextEnabled } : s))
      );
      toast({
        title: `${section.title} ${nextEnabled ? 'enabled' : 'hidden'}`,
        tone: 'success',
      });
    }
  };

  const moveSection = async (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved!);
    setSections(copy);

    const res = await fetch('/api/admin/homepage-sections/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds: copy.map((s) => s.id) }),
    });
    if (res.ok) {
      toast({ title: 'Homepage order updated', tone: 'success' });
    }
  };

  const openEdit = (section: HomepageSectionRow) => {
    setEditing(section);
    setTitle(section.title);
    setSubtitle(section.subtitle);
    setCtaLabel(section.ctaLabel ?? '');
    setCtaHref(section.ctaHref ?? '');
    setImageUrl(section.imageUrl ?? '');
    setConfigJson(section.configJson);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/homepage-sections/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          subtitle,
          ctaLabel: ctaLabel || null,
          ctaHref: ctaHref || null,
          imageUrl: imageUrl || null,
          configJson,
          displayPosition: editing.displayPosition,
          isEnabled: editing.isEnabled,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        toast({ title: 'Update failed', description: err.error, tone: 'error' });
        return;
      }
      toast({ title: 'Homepage section updated', tone: 'success' });
      setEditing(null);
      await load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Homepage Management</h1>
        <p className="text-sm text-slate-500">
          Reorder storefront sections, toggle visibility, and customize editorial headings dynamically.
        </p>
      </div>

      {loading ? (
        <Skeleton className="h-80 w-full" />
      ) : (
        <div className="space-y-2.5">
          {sections.map((section, idx) => (
            <div
              key={section.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                    {section.key}
                  </span>
                  <h3 className="font-semibold text-slate-900">{section.title}</h3>
                </div>
                {section.subtitle && (
                  <p className="mt-1 text-xs text-slate-500 truncate">{section.subtitle}</p>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={idx === 0}
                    onClick={() => void moveSection(idx, -1)}
                    aria-label="Move section up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={idx === sections.length - 1}
                    onClick={() => void moveSection(idx, 1)}
                    aria-label="Move section down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                </div>

                <Switch
                  checked={section.isEnabled}
                  onCheckedChange={(checked) => void toggleEnabled(section, checked)}
                  aria-label={`Toggle ${section.title}`}
                />

                <Button variant="outline" size="sm" onClick={() => openEdit(section)}>
                  <Edit className="h-3.5 w-3.5" />
                  Customize
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        title={`Customize ${editing?.key ?? ''}`}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="secTitle">Section Heading *</Label>
            <Input
              id="secTitle"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="secSub">Subtitle / Copy</Label>
            <Textarea
              id="secSub"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="secCta">CTA Label</Label>
              <Input
                id="secCta"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="secHref">CTA Link</Label>
              <Input
                id="secHref"
                value={ctaHref}
                onChange={(e) => setCtaHref(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Section Image (Optional)</Label>
            <div className="flex gap-2">
              <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
              <Button type="button" variant="outline" onClick={() => setPickerOpen(true)}>
                <ImagePlus className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="secConfig">Config JSON (e.g. {`{"limit":4}`})</Label>
            <Input
              id="secConfig"
              value={configJson}
              onChange={(e) => setConfigJson(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primaryDark" disabled={saving}>
              {saving ? 'Saving...' : 'Save Section'}
            </Button>
          </div>
        </form>
      </Dialog>

      <MediaPickerModal
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        defaultFolder="editorial"
        onSelect={(a) => setImageUrl(a.url)}
      />
    </div>
  );
}
