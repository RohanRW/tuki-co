'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';

export default function AdminContactSettingsPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [contactPhone, setContactPhone] = useState('');
  const [contactWhatsapp, setContactWhatsapp] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [storeAddress, setStoreAddress] = useState('');
  const [openingHours, setOpeningHours] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/admin/settings');
        if (res.ok) {
          const data = (await res.json()) as { settings: Record<string, string> };
          const s = data.settings;
          setContactPhone(s.contactPhone ?? '');
          setContactWhatsapp(s.contactWhatsapp ?? '');
          setContactEmail(s.contactEmail ?? '');
          setStoreAddress(s.storeAddress ?? '');
          setOpeningHours(s.openingHours ?? '');
          setFacebookUrl(s.facebookUrl ?? '');
          setInstagramUrl(s.instagramUrl ?? '');
          setYoutubeUrl(s.youtubeUrl ?? '');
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
          contactPhone,
          contactWhatsapp,
          contactEmail,
          storeAddress,
          openingHours,
          facebookUrl,
          instagramUrl,
          youtubeUrl,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        toast({ title: 'Save failed', description: err.error, tone: 'error' });
        return;
      }
      toast({ title: 'Contact settings saved', tone: 'success' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Skeleton className="h-80 w-full" />;

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Contact Settings</h1>
          <p className="text-sm text-slate-500">
            Manage store phone, WhatsApp support, studio address, hours, and social media URLs shown across the site.
          </p>
        </div>
        <Button type="submit" variant="primaryDark" disabled={saving}>
          {saving ? 'Saving...' : 'Save Contact Info'}
        </Button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="cPhone">Customer Care Phone *</Label>
            <Input
              id="cPhone"
              required
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cWa">WhatsApp Number *</Label>
            <Input
              id="cWa"
              required
              value={contactWhatsapp}
              onChange={(e) => setContactWhatsapp(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cEmail">Support Email *</Label>
            <Input
              id="cEmail"
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cHours">Opening Hours</Label>
            <Input
              id="cHours"
              value={openingHours}
              onChange={(e) => setOpeningHours(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cAddr">Dhaka Storefront / Studio Address *</Label>
          <Textarea
            id="cAddr"
            required
            value={storeAddress}
            onChange={(e) => setStoreAddress(e.target.value)}
            className="min-h-[75px]"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="cFb">Facebook URL</Label>
            <Input
              id="cFb"
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cIg">Instagram URL</Label>
            <Input
              id="cIg"
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cYt">YouTube URL</Label>
            <Input
              id="cYt"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
            />
          </div>
        </div>
      </div>
    </form>
  );
}
