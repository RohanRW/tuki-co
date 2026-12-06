import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  PackageCheck,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { OrderStatusBadge, StockBadge } from '@/components/admin/status-badge';
import { formatBdt, minorToBdt } from '@/lib/database/money';
import { reportService } from '@/services/report.service';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const data = await reportService.getOverviewDashboard();
  const maxDayRev = Math.max(
    1,
    ...data.revenueSeries.map((d) => d.revenueMinor)
  );

  const cards = [
    {
      label: 'Total Revenue',
      value: formatBdt(data.kpis.totalRevenueMinor),
      sub: `Today: ${formatBdt(data.kpis.todayRevenueMinor)}`,
      icon: Banknote,
    },
    {
      label: 'Orders',
      value: String(data.kpis.totalOrdersCount),
      sub: `${data.kpis.pendingOrdersCount} pending confirmation`,
      icon: ShoppingCart,
    },
    {
      label: 'Catalog Products',
      value: String(data.kpis.totalProducts),
      sub: `${data.kpis.outOfStockCount} out-of-stock variants`,
      icon: PackageCheck,
    },
    {
      label: 'Customers',
      value: String(data.kpis.totalCustomers),
      sub: `${data.kpis.todayOrdersCount} orders placed today`,
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Store Overview</h1>
          <p className="text-sm text-slate-500">
            Live storefront metrics, pending orders, and inventory health.
          </p>
        </div>
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
        >
          Manage Orders
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  {c.label}
                </span>
                <Icon className="h-4 w-4 text-terracotta" />
              </div>
              <p className="mt-2.5 text-2xl font-semibold text-slate-900">
                {c.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{c.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 14-Day Revenue Bar Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              14-Day Revenue Trend (BDT)
            </h2>
            <Link
              href="/admin/reports"
              className="text-xs font-medium text-terracotta-ink hover:underline"
            >
              Full Reports
            </Link>
          </div>
          <div className="mt-6 flex h-44 items-end gap-1.5">
            {data.revenueSeries.map((day) => {
              const pct = Math.max(4, Math.round((day.revenueMinor / maxDayRev) * 100));
              return (
                <div
                  key={day.date}
                  className="group relative flex flex-1 flex-col items-center justify-end h-full"
                  title={`${day.date}: ${formatBdt(day.revenueMinor)} (${day.orders} orders)`}
                >
                  <div
                    className="w-full rounded-t-md bg-terracotta/85 transition-colors group-hover:bg-terracotta"
                    style={{ height: `${pct}%` }}
                  />
                  <span className="mt-1.5 text-[10px] text-slate-400 hidden sm:block">
                    {day.date.slice(8)}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-right text-[11px] text-slate-400">
            Peak day: ৳ {minorToBdt(maxDayRev).toLocaleString('en-BD')}
          </p>
        </div>

        {/* Low Stock Alerts */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Low &amp; Out-of-Stock Alerts
            </h2>
            <Link
              href="/admin/inventory"
              className="text-xs font-medium text-terracotta-ink hover:underline"
            >
              Restock
            </Link>
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {data.lowStockVariants.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                All active variants have healthy inventory.
              </p>
            ) : (
              data.lowStockVariants.slice(0, 6).map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <p className="font-medium text-slate-800 truncate">
                      {v.product.name}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {v.sku} {[v.size, v.colorName].filter(Boolean).join(' • ')}
                    </p>
                  </div>
                  <StockBadge stock={v.stock} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders & Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Orders</h2>
            <Link
              href="/admin/orders"
              className="text-xs font-medium text-terracotta-ink hover:underline"
            >
              View All
            </Link>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="pb-2.5 font-medium">Reference</th>
                  <th className="pb-2.5 font-medium">Customer</th>
                  <th className="pb-2.5 font-medium">Status</th>
                  <th className="pb-2.5 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="py-3 font-mono font-medium">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="text-terracotta-ink hover:underline"
                      >
                        {o.orderReference}
                      </Link>
                    </td>
                    <td className="py-3">
                      <p className="font-medium text-slate-800">{o.fullName}</p>
                      <p className="text-slate-500">{o.city}</p>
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

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Activity</h2>
            <Link
              href="/admin/activity-logs"
              className="text-xs font-medium text-terracotta-ink hover:underline"
            >
              Audit Logs
            </Link>
          </div>
          <ul className="mt-4 space-y-3 text-xs">
            {data.recentActivity.map((log) => (
              <li
                key={log.id}
                className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5 last:border-0"
              >
                <div>
                  <p className="font-medium text-slate-800">{log.summary}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {log.adminEmail} • {log.action}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-slate-400">
                  {new Date(log.createdAt).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
