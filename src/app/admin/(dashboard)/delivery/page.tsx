'use client';

import React, { useEffect, useState } from 'react';
import { Edit, Plus, Trash2, Truck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { bdtToMinor, formatBdt, minorToBdt } from '@/lib/database/money';

interface ShippingZoneRow {
  id: string;
  name: string;
  description: string;
  cities: string[];
  chargeMinor: number;
  freeShippingThreshold: number | null;
  estimatedDays: string;
  displayPosition: number;
  isActive: boolean;
}

export default function AdminDeliverySettingsPage() {
  const { toast } = useToast();
  const [zones, setZones] = useState<ShippingZoneRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ShippingZoneRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ShippingZoneRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [citiesText, setCitiesText] = useState('');
  const [chargeBdt, setChargeBdt] = useState('80');
  const [freeThresholdBdt, setFreeThresholdBdt] = useState('');
  const [estimatedDays, setEstimatedDays] = useState('1–2 business days');
  const [displayPosition, setDisplayPosition] = useState(1);
  const [isActive, setIsActive] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/shipping-zones');
      if (res.ok) {
        const data = (await res.json()) as { zones: ShippingZoneRow[] };
        setZones(data.zones);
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
    setName('');
    setDescription('');
    setCitiesText('');
    setChargeBdt('120');
    setFreeThresholdBdt('');
    setEstimatedDays('2–3 business days');
    setDisplayPosition(zones.length + 1);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (z: ShippingZoneRow) => {
    setEditing(z);
    setName(z.name);
    setDescription(z.description);
    setCitiesText(z.cities.join(', '));
    setChargeBdt(String(minorToBdt(z.chargeMinor)));
    setFreeThresholdBdt(
      z.freeShippingThreshold != null ? String(minorToBdt(z.freeShippingThreshold)) : ''
    );
    setEstimatedDays(z.estimatedDays);
    setDisplayPosition(z.displayPosition);
    setIsActive(z.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cities = citiesText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      const res = await fetch(
        editing ? `/api/admin/shipping-zones/${editing.id}` : '/api/admin/shipping-zones',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            description,
            cities,
            chargeMinor: bdtToMinor(Number(chargeBdt)),
            freeShippingThreshold: freeThresholdBdt
              ? bdtToMinor(Number(freeThresholdBdt))
              : null,
            estimatedDays,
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
        title: editing ? 'Delivery zone updated' : 'Delivery zone created',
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
      const res = await fetch(`/api/admin/shipping-zones/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        toast({ title: 'Delivery zone deleted', tone: 'success' });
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
          <h1 className="text-2xl font-semibold text-slate-900">Delivery Settings</h1>
          <p className="text-sm text-slate-500">
            Configure Bangladesh shipping zones, BDT courier rates, and free-shipping thresholds.
          </p>
        </div>
        <Button variant="primaryDark" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Delivery Zone
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : zones.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <Truck className="h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">No shipping zones configured.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {zones.map((z) => (
            <div
              key={z.id}
              className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-slate-900">{z.name}</h3>
                  <Badge variant={z.isActive ? 'success' : 'default'}>
                    {z.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">{z.description}</p>
                <div className="mt-4 space-y-1 text-xs">
                  <p className="text-slate-600">
                    Charge: <strong className="text-slate-900">{formatBdt(z.chargeMinor)}</strong>
                  </p>
                  <p className="text-slate-600">
                    Free above:{' '}
                    <strong className="text-slate-900">
                      {z.freeShippingThreshold != null
                        ? formatBdt(z.freeShippingThreshold)
                        : 'No threshold'}
                    </strong>
                  </p>
                  <p className="text-slate-600">ETA: {z.estimatedDays}</p>
                  <p className="pt-1 text-[11px] text-slate-400 line-clamp-2">
                    Districts: {z.cities.join(', ') || 'Fallback zone'}
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <Button variant="outline" size="sm" onClick={() => openEdit(z)}>
                  <Edit className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(z)}
                  className="text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? `Edit ${editing.name}` : 'Create Delivery Zone'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="zName">Zone Name *</Label>
            <Input
              id="zName"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="zDesc">Description</Label>
            <Input
              id="zDesc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="zCharge">Courier Charge (BDT ৳) *</Label>
              <Input
                id="zCharge"
                type="number"
                min={0}
                required
                value={chargeBdt}
                onChange={(e) => setChargeBdt(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="zFree">Free Shipping Above (৳)</Label>
              <Input
                id="zFree"
                type="number"
                min={0}
                value={freeThresholdBdt}
                onChange={(e) => setFreeThresholdBdt(e.target.value)}
                placeholder="Optional"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="zEta">Estimated Days *</Label>
              <Input
                id="zEta"
                required
                value={estimatedDays}
                onChange={(e) => setEstimatedDays(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="zPos">Priority Position</Label>
              <Input
                id="zPos"
                type="number"
                min={0}
                value={displayPosition}
                onChange={(e) => setDisplayPosition(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="zCities">Covered Districts / Cities (comma separated)</Label>
            <Textarea
              id="zCities"
              value={citiesText}
              onChange={(e) => setCitiesText(e.target.value)}
              placeholder="Dhaka, Gazipur, Narayanganj"
              className="min-h-[75px]"
            />
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <Checkbox checked={isActive} onCheckedChange={(c) => setIsActive(c === true)} />
            <span>Zone Active</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primaryDark" disabled={saving}>
              {saving ? 'Saving...' : 'Save Zone'}
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Delivery Zone?"
        description={`Remove "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        destructive
        loading={saving}
        onConfirm={handleDelete}
      />
    </div>
  );
}
