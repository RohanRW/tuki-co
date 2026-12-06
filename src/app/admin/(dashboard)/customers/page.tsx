'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Eye, Search, Users } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { formatBdt } from '@/lib/database/money';

interface CustomerRow {
  id: string;
  fullName: string;
  phone: string;
  whatsappNumber: string | null;
  email: string | null;
  defaultCity: string | null;
  totalOrdersCount: number;
  totalSpentMinor: number;
  updatedAt: string;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/admin/customers');
        if (res.ok) {
          const data = (await res.json()) as { customers: CustomerRow[] };
          setCustomers(data.customers);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.defaultCity ?? '').toLowerCase().includes(q)
    );
  }, [customers, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Customers</h1>
        <p className="text-sm text-slate-500">
          Guest shoppers recognized automatically by normalized Bangladesh mobile numbers.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer name, phone, or district..."
          className="pl-9"
        />
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <Users className="h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">No customers found.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Phone &amp; WhatsApp</th>
                <th className="px-4 py-3 font-medium">City</th>
                <th className="px-4 py-3 font-medium">Orders</th>
                <th className="px-4 py-3 text-right font-medium">Total Spent</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-slate-900">{c.fullName}</p>
                    {c.email && <p className="text-xs text-slate-500">{c.email}</p>}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">
                    <p>{c.phone}</p>
                    {c.whatsappNumber && c.whatsappNumber !== c.phone && (
                      <p className="text-slate-400">WA: {c.whatsappNumber}</p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">
                    {c.defaultCity || '—'}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium text-slate-800">
                    {c.totalOrdersCount}
                  </td>
                  <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                    {formatBdt(c.totalSpentMinor)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Link
                      href={`/admin/customers/${c.id}`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Profile
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
