'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownUp, Boxes, Search } from 'lucide-react';
import { StockBadge } from '@/components/admin/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { INVENTORY_MOVEMENT_TYPES } from '@/types/enums';

interface VariantStockRow {
  id: string;
  sku: string;
  size: string | null;
  colorName: string | null;
  stock: number;
  reservedStock: number;
  product: {
    id: string;
    name: string;
    productCode: string;
    category: { name: string };
  };
}

interface MovementRow {
  id: string;
  delta: number;
  previousStock: number;
  newStock: number;
  type: string;
  reason: string;
  createdAt: string;
  variant: {
    sku: string;
    product: { name: string; productCode: string };
  };
  adminUser: { name: string } | null;
}

export default function AdminInventoryPage() {
  const { toast } = useToast();
  const [variants, setVariants] = useState<VariantStockRow[]>([]);
  const [movements, setMovements] = useState<MovementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'stock' | 'ledger'>('stock');
  const [search, setSearch] = useState('');

  const [adjustTarget, setAdjustTarget] = useState<VariantStockRow | null>(null);
  const [delta, setDelta] = useState('5');
  const [moveType, setMoveType] = useState('RESTOCK');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/inventory');
      if (res.ok) {
        const data = (await res.json()) as {
          variants: VariantStockRow[];
          movements: MovementRow[];
        };
        setVariants(data.variants);
        setMovements(data.movements);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filteredVariants = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return variants;
    return variants.filter(
      (v) =>
        v.sku.toLowerCase().includes(q) ||
        v.product.name.toLowerCase().includes(q) ||
        v.product.productCode.toLowerCase().includes(q)
    );
  }, [variants, search]);

  const submitAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/inventory/adjust', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          variantId: adjustTarget.id,
          delta: Number(delta),
          type: moveType,
          reason,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({ title: 'Adjustment failed', description: data.error, tone: 'error' });
        return;
      }
      toast({ title: 'Inventory updated', tone: 'success' });
      setAdjustTarget(null);
      setReason('');
      await load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Inventory</h1>
          <p className="text-sm text-slate-500">
            Monitor variant stock levels and audit every stock restock, sale, or return movement.
          </p>
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('stock')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              tab === 'stock' ? 'bg-slate-900 text-white' : 'text-slate-600'
            }`}
          >
            Variant Stock ({variants.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('ledger')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              tab === 'ledger' ? 'bg-slate-900 text-white' : 'text-slate-600'
            }`}
          >
            Movement Ledger
          </button>
        </div>
      </div>

      {tab === 'stock' && (
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, product name, or code..."
            className="pl-9"
          />
        </div>
      )}

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : tab === 'stock' ? (
        filteredVariants.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
            <Boxes className="h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm text-slate-500">No matching variants found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">SKU</th>
                  <th className="px-4 py-3 font-medium">Options</th>
                  <th className="px-4 py-3 font-medium">Available</th>
                  <th className="px-4 py-3 font-medium">Reserved</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVariants.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{v.product.name}</p>
                      <p className="font-mono text-xs text-slate-500">
                        {v.product.productCode}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">{v.sku}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {[v.size, v.colorName].filter(Boolean).join(' • ') || 'Default'}
                    </td>
                    <td className="px-4 py-3">
                      <StockBadge stock={v.stock} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{v.reservedStock}</td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setAdjustTarget(v);
                          setDelta('5');
                          setMoveType('RESTOCK');
                        }}
                      >
                        <ArrowDownUp className="h-3.5 w-3.5" />
                        Adjust Stock
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Time</th>
                <th className="px-4 py-3 font-medium">SKU</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Delta</th>
                <th className="px-4 py-3 font-medium">Stock Change</th>
                <th className="px-4 py-3 font-medium">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(m.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">
                    {m.variant.sku}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={m.delta > 0 ? 'success' : 'warning'}>{m.type}</Badge>
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    <span className={m.delta > 0 ? 'text-emerald-700' : 'text-red-700'}>
                      {m.delta > 0 ? `+${m.delta}` : m.delta}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {m.previousStock} &rarr; {m.newStock}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{m.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog
        open={Boolean(adjustTarget)}
        onOpenChange={(open) => !open && setAdjustTarget(null)}
        title={`Adjust Stock — ${adjustTarget?.sku ?? ''}`}
        description={`Current available stock: ${adjustTarget?.stock ?? 0}`}
      >
        <form onSubmit={submitAdjustment} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="adjType">Movement Type</Label>
              <NativeSelect
                id="adjType"
                value={moveType}
                onChange={(e) => setMoveType(e.target.value)}
              >
                {INVENTORY_MOVEMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adjDelta">Quantity Delta (+/-)</Label>
              <Input
                id="adjDelta"
                type="number"
                required
                value={delta}
                onChange={(e) => setDelta(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="adjReason">Reason *</Label>
            <Input
              id="adjReason"
              required
              placeholder="e.g. New Dhaka factory batch received"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAdjustTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primaryDark" disabled={saving}>
              {saving ? 'Applying...' : 'Apply Adjustment'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
