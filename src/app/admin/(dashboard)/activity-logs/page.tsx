'use client';

import React, { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { NativeSelect } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

interface AuditRow {
  id: string;
  adminEmail: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  ipAddress: string | null;
  createdAt: string;
}

export default function AdminActivityLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [entityType, setEntityType] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const qs = entityType ? `?entityType=${encodeURIComponent(entityType)}` : '';
        const res = await fetch(`/api/admin/audit-logs${qs}`);
        if (res.ok) {
          const data = (await res.json()) as { items: AuditRow[] };
          setLogs(data.items);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [entityType]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Activity Logs</h1>
          <p className="text-sm text-slate-500">
            Immutable audit trail of admin logins, catalog edits, order transitions, and setting updates.
          </p>
        </div>

        <div className="w-52">
          <NativeSelect
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
            aria-label="Filter entity type"
          >
            <option value="">All Entities</option>
            <option value="Order">Order</option>
            <option value="Product">Product</option>
            <option value="ProductVariant">ProductVariant</option>
            <option value="Category">Category</option>
            <option value="SiteSettings">SiteSettings</option>
            <option value="AdminUser">AdminUser</option>
            <option value="MediaAsset">MediaAsset</option>
          </NativeSelect>
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : logs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <Activity className="h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">No activity logs found.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Timestamp</th>
                <th className="px-4 py-3 font-medium">Actor</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Entity</th>
                <th className="px-4 py-3 font-medium">Summary</th>
                <th className="px-4 py-3 font-medium">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">{log.adminEmail}</td>
                  <td className="px-4 py-3">
                    <Badge>{log.action}</Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600">{log.entityType}</td>
                  <td className="px-4 py-3 text-slate-700">{log.summary}</td>
                  <td className="px-4 py-3 font-mono text-slate-400">
                    {log.ipAddress || '—'}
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
