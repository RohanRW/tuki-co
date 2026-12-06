'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { OrderStatusBadge } from '@/components/admin/status-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { formatBdt } from '@/lib/database/money';

interface CustomerDetail {
  id: string;
  fullName: string;
  phone: string;
  whatsappNumber: string | null;
  email: string | null;
  defaultAddress: string | null;
  defaultCity: string | null;
  notes: string;
  totalOrdersCount: number;
  totalSpentMinor: number;
  orders: {
    id: string;
    orderReference: string;
    status: string;
    totalMinor: number;
    createdAt: string;
  }[];
}

export default function AdminCustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch(`/api/admin/customers/${id}`);
        if (res.ok) {
          const data = (await res.json()) as { customer: CustomerDetail };
          setCustomer(data.customer);
          setNotes(data.customer.notes);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handleSaveNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/customers/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      });
      if (res.ok) {
        toast({ title: 'Customer notes saved', tone: 'success' });
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Skeleton className="h-72 w-full" />;
  if (!customer) return <p className="py-12 text-center text-sm text-slate-500">Customer not found.</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/customers">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{customer.fullName}</h1>
          <p className="text-xs text-slate-500">
            {customer.phone} • {customer.totalOrdersCount} orders •{' '}
            {formatBdt(customer.totalSpentMinor)} lifetime value
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm space-y-2">
            <h2 className="font-semibold text-slate-900">Contact &amp; Address</h2>
            <p className="text-xs text-slate-600">Phone: {customer.phone}</p>
            <p className="text-xs text-slate-600">
              WhatsApp: {customer.whatsappNumber || customer.phone}
            </p>
            {customer.email && (
              <p className="text-xs text-slate-600">Email: {customer.email}</p>
            )}
            <p className="text-xs text-slate-600">
              City: {customer.defaultCity || '—'}
            </p>
            <p className="text-xs text-slate-600">
              Address: {customer.defaultAddress || '—'}
            </p>
          </div>

          <form
            onSubmit={handleSaveNotes}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-slate-900">Internal Staff Notes</h2>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="VIP sizing notes, delivery preferences..."
            />
            <Button type="submit" variant="primaryDark" disabled={saving}>
              {saving ? 'Saving...' : 'Save Notes'}
            </Button>
          </form>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Order History</h2>
          <table className="mt-4 w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-2 font-medium">Reference</th>
                <th className="pb-2 font-medium">Date</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customer.orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 font-mono font-medium">
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="text-terracotta-ink hover:underline"
                    >
                      {o.orderReference}
                    </Link>
                  </td>
                  <td className="py-3 text-slate-500">
                    {new Date(o.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3">
                    <OrderStatusBadge status={o.status} />
                  </td>
                  <td className="py-3 text-right font-semibold text-slate-900">
                    {formatBdt(o.totalMinor)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
