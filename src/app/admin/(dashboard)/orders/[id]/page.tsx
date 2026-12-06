'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/admin/status-badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { formatBdt } from '@/lib/database/money';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '@/types/enums';

interface AdminOrderDetail {
  id: string;
  orderReference: string;
  fullName: string;
  phone: string;
  whatsappNumber: string;
  whatsappSameAsPhone: boolean;
  address: string;
  city: string;
  email: string | null;
  note: string | null;
  shippingZoneName: string;
  subtotalMinor: number;
  deliveryChargeMinor: number;
  totalMinor: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  trackingNumber: string | null;
  adminNote: string | null;
  createdAt: string;
  items: {
    id: string;
    productName: string;
    productCode: string;
    variantSku: string;
    size: string | null;
    colorName: string | null;
    imageUrl: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
  statusHistory: {
    id: string;
    previousStatus: string | null;
    newStatus: string;
    note: string;
    createdAt: string;
    changedBy?: { name: string; email: string } | null;
  }[];
}

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();

  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const [newStatus, setNewStatus] = useState('PENDING');
  const [statusNote, setStatusNote] = useState('');
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const [newPaymentStatus, setNewPaymentStatus] = useState('PENDING');
  const [paymentRef, setPaymentRef] = useState('');

  const [trackingNumber, setTrackingNumber] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${id}`);
      if (res.ok) {
        const data = (await res.json()) as { order: AdminOrderDetail };
        setOrder(data.order);
        setNewStatus(data.order.status);
        setNewPaymentStatus(data.order.paymentStatus);
        setTrackingNumber(data.order.trackingNumber ?? '');
        setAdminNote(data.order.adminNote ?? '');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const submitStatusUpdate = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, note: statusNote }),
      });
      const data = (await res.json()) as { order?: AdminOrderDetail; error?: string };
      if (!res.ok || !data.order) {
        toast({ title: 'Update failed', description: data.error, tone: 'error' });
        return;
      }
      setOrder(data.order);
      setStatusNote('');
      setConfirmCancelOpen(false);
      toast({
        title: `Order marked ${newStatus}`,
        description:
          newStatus === 'CANCELLED' || newStatus === 'RETURNED'
            ? 'Variant inventory was automatically restored.'
            : undefined,
        tone: 'success',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      (newStatus === 'CANCELLED' || newStatus === 'RETURNED') &&
      order?.status !== newStatus
    ) {
      setConfirmCancelOpen(true);
      return;
    }
    void submitStatusUpdate();
  };

  const handlePaymentUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newPaymentStatus, reference: paymentRef }),
      });
      const data = (await res.json()) as { order?: AdminOrderDetail; error?: string };
      if (!res.ok || !data.order) {
        toast({ title: 'Payment update failed', description: data.error, tone: 'error' });
        return;
      }
      setOrder(data.order);
      toast({ title: 'Payment record updated', tone: 'success' });
    } finally {
      setSaving(false);
    }
  };

  const handleLogisticsSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackingNumber, adminNote }),
      });
      const data = (await res.json()) as { order?: AdminOrderDetail; error?: string };
      if (!res.ok || !data.order) {
        toast({ title: 'Save failed', description: data.error, tone: 'error' });
        return;
      }
      setOrder(data.order);
      toast({ title: 'Logistics details saved', tone: 'success' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Skeleton className="h-96 w-full" />;
  }

  if (!order) {
    return (
      <div className="text-center py-16">
        <p className="text-slate-600">Order not found.</p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/admin/orders">Back to Orders</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/orders">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-mono text-xl font-semibold text-slate-900">
                {order.orderReference}
              </h1>
              <OrderStatusBadge status={order.status} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>
            <p className="text-xs text-slate-500">
              Placed on {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => window.print()}
        >
          <Printer className="h-4 w-4" />
          Print Packing Slip
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Items & Customer */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Order Items</h2>
            <ul className="mt-4 divide-y divide-slate-100">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-4 py-3.5 text-sm">
                  <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={item.productName}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900">{item.productName}</p>
                    <p className="text-xs text-slate-500">
                      Code: <span className="font-mono">{item.productCode}</span> • SKU:{' '}
                      <span className="font-mono">{item.variantSku}</span>
                    </p>
                    {(item.size || item.colorName) && (
                      <p className="text-xs text-slate-500">
                        {[item.size, item.colorName].filter(Boolean).join(' • ')}
                      </p>
                    )}
                  </div>
                  <div className="text-right text-xs">
                    <p className="text-slate-500">
                      {item.quantity} × {formatBdt(item.unitPrice)}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">
                      {formatBdt(item.lineTotal)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatBdt(order.subtotalMinor)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery ({order.shippingZoneName})</span>
                <span>
                  {order.deliveryChargeMinor === 0
                    ? 'Free'
                    : formatBdt(order.deliveryChargeMinor)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
                <span>Total</span>
                <span>{formatBdt(order.totalMinor)}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm">
              <h2 className="text-sm font-semibold text-slate-900">Customer &amp; Delivery</h2>
              <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                <p className="text-sm font-medium text-slate-900">{order.fullName}</p>
                <p>Phone: {order.phone}</p>
                <p>WhatsApp: {order.whatsappNumber}</p>
                {order.email && <p>Email: {order.email}</p>}
                <p className="pt-2 font-medium text-slate-800">{order.city}</p>
                <p>{order.address}</p>
                {order.note && (
                  <p className="mt-2 rounded-lg bg-amber-50 p-2.5 text-amber-900">
                    Customer note: {order.note}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">Status Timeline</h2>
              <ul className="mt-3 space-y-3 text-xs">
                {order.statusHistory.map((h) => (
                  <li key={h.id} className="border-l-2 border-terracotta/50 pl-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">{h.newStatus}</span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(h.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-0.5 text-slate-600">{h.note}</p>
                    {h.changedBy && (
                      <p className="text-[11px] text-slate-400">By {h.changedBy.name}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="lg:col-span-4 space-y-5 print:hidden">
          <form
            onSubmit={handleStatusForm}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-slate-900">Update Order Status</h2>
            <div className="space-y-1.5">
              <Label htmlFor="orderStatus">Status</Label>
              <NativeSelect
                id="orderStatus"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="statusNote">Timeline Note</Label>
              <Input
                id="statusNote"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="e.g. Dispatched via Steadfast Courier"
              />
            </div>
            <Button
              type="submit"
              variant="primaryDark"
              disabled={saving}
              className="w-full"
            >
              Update Status
            </Button>
          </form>

          <form
            onSubmit={handlePaymentUpdate}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-slate-900">Payment Tracking</h2>
            <div className="space-y-1.5">
              <Label htmlFor="paymentStatus">Payment Status</Label>
              <NativeSelect
                id="paymentStatus"
                value={newPaymentStatus}
                onChange={(e) => setNewPaymentStatus(e.target.value)}
              >
                {PAYMENT_STATUSES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="paymentRef">COD / Transaction Reference</Label>
              <Input
                id="paymentRef"
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="Receipt or rider ref"
              />
            </div>
            <Button type="submit" variant="outline" disabled={saving} className="w-full">
              Save Payment Status
            </Button>
          </form>

          <form
            onSubmit={handleLogisticsSave}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-slate-900">Courier &amp; Internal Note</h2>
            <div className="space-y-1.5">
              <Label htmlFor="trackingNumber">Courier Tracking Code</Label>
              <Input
                id="trackingNumber"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="e.g. SF-DHK-90412"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adminNote">Internal Note</Label>
              <Textarea
                id="adminNote"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                className="min-h-[75px]"
              />
            </div>
            <Button type="submit" variant="outline" disabled={saving} className="w-full">
              Save Logistics Notes
            </Button>
          </form>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancelOpen}
        onOpenChange={setConfirmCancelOpen}
        title={`Mark Order as ${newStatus}?`}
        description="Changing an active order to Cancelled or Returned will automatically restore all item quantities back to variant inventory."
        confirmLabel={`Confirm ${newStatus}`}
        destructive
        loading={saving}
        onConfirm={submitStatusUpdate}
      />
    </div>
  );
}
