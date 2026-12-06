'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { formatBdt } from '@/lib/database/money';

interface AnalyticsData {
  summary: {
    totalOrders: number;
    activeOrders: number;
    grossRevenueMinor: number;
    deliveryRevenueMinor: number;
    avgOrderMinor: number;
    statusCounts: Record<string, number>;
  };
  topProducts: {
    productCode: string;
    productName: string;
    unitsSold: number;
    revenueMinor: number;
  }[];
  categoryBreakdown: {
    categoryName: string;
    unitsSold: number;
    revenueMinor: number;
  }[];
}

export default function AdminReportsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async (f = from, t = to) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (f) qs.set('from', f);
      if (t) qs.set('to', t);
      const res = await fetch(`/api/admin/reports?${qs.toString()}`);
      if (res.ok) {
        setData((await res.json()) as AnalyticsData);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Reports &amp; Exports</h1>
          <p className="text-sm text-slate-500">
            Sales analytics, top products, category revenue, and downloadable CSV exports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a href="/api/admin/reports/export?type=orders">
              <Download className="h-3.5 w-3.5" />
              Export Orders CSV
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href="/api/admin/reports/export?type=inventory">
              <Download className="h-3.5 w-3.5" />
              Export Inventory CSV
            </a>
          </Button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void load(from, to);
        }}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4"
      >
        <div className="space-y-1">
          <Label htmlFor="repFrom">From Date</Label>
          <Input
            id="repFrom"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="repTo">To Date</Label>
          <Input
            id="repTo"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <Button type="submit" variant="primaryDark">
          Filter Range
        </Button>
        {(from || to) && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setFrom('');
              setTo('');
              void load('', '');
            }}
          >
            Reset
          </Button>
        )}
      </form>

      {loading || !data ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs uppercase text-slate-500">Gross Revenue</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {formatBdt(data.summary.grossRevenueMinor)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs uppercase text-slate-500">Active Orders</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {data.summary.activeOrders} / {data.summary.totalOrders}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs uppercase text-slate-500">Average Order Value</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {formatBdt(data.summary.avgOrderMinor)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs uppercase text-slate-500">Delivery Fees Collected</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {formatBdt(data.summary.deliveryRevenueMinor)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <BarChart3 className="h-4 w-4 text-terracotta" />
                Top Performing Products
              </h2>
              <table className="mt-4 w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="pb-2 font-medium">Product</th>
                    <th className="pb-2 font-medium">Units</th>
                    <th className="pb-2 text-right font-medium">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.topProducts.map((p) => (
                    <tr key={p.productCode}>
                      <td className="py-2.5">
                        <p className="font-medium text-slate-900">{p.productName}</p>
                        <p className="font-mono text-[11px] text-slate-400">
                          {p.productCode}
                        </p>
                      </td>
                      <td className="py-2.5 text-slate-600">{p.unitsSold}</td>
                      <td className="py-2.5 text-right font-semibold text-slate-900">
                        {formatBdt(p.revenueMinor)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">Category Revenue</h2>
              <table className="mt-4 w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="pb-2 font-medium">Category</th>
                    <th className="pb-2 font-medium">Units</th>
                    <th className="pb-2 text-right font-medium">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.categoryBreakdown.map((c) => (
                    <tr key={c.categoryName}>
                      <td className="py-2.5 font-medium text-slate-900">{c.categoryName}</td>
                      <td className="py-2.5 text-slate-600">{c.unitsSold}</td>
                      <td className="py-2.5 text-right font-semibold text-slate-900">
                        {formatBdt(c.revenueMinor)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
