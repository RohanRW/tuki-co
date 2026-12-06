'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Edit, Package, Plus, Search, Trash2 } from 'lucide-react';
import { StockBadge } from '@/components/admin/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { formatBdt } from '@/lib/database/money';

interface AdminProductItem {
  id: string;
  productCode: string;
  name: string;
  slug: string;
  regularPrice: number;
  salePrice: number | null;
  isPublished: boolean;
  gender?: string;
  category: { id: string; name: string };
  variants: { id: string; stock: number }[];
  images: { id: string; url: string }[];
}

export default function AdminProductsPage() {
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [products, setProducts] = useState<AdminProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [deleteTarget, setDeleteTarget] = useState<AdminProductItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/products');
      if (res.ok) {
        const data = (await res.json()) as { products: AdminProductItem[] };
        setProducts(data.products);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.productCode.toLowerCase().includes(q) ||
        p.category.name.toLowerCase().includes(q)
    );
  }, [products, search]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/products/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        toast({ title: 'Delete failed', description: err.error, tone: 'error' });
        return;
      }
      toast({ title: 'Product deleted', tone: 'success' });
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Products</h1>
          <p className="text-sm text-slate-500">
            Manage product codes, pricing, variants, size guides, and gallery photos.
          </p>
        </div>
        <Button asChild variant="primaryDark">
          <Link href="/admin/products/new">
            <Plus className="h-4 w-4" />
            Add Product
          </Link>
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search product name, code, or category..."
          className="pl-9"
        />
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16 text-center">
          <Package className="h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-800">No products found</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Audience</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Total Stock</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => {
                const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded bg-slate-100">
                          {p.images[0] ? (
                            <Image
                              src={p.images[0].url}
                              alt={p.name}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          ) : null}
                        </div>
                        <span className="font-medium text-slate-900">{p.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {p.productCode}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{p.category.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <Badge variant="default">
                        {p.gender === 'BOY' ? 'Boy' : p.gender === 'GIRL' ? 'Girl' : 'Unisex'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-900">
                      {p.salePrice ? (
                        <div>
                          <span className="text-terracotta-ink">{formatBdt(p.salePrice)}</span>
                          <span className="ml-1.5 text-slate-400 line-through">
                            {formatBdt(p.regularPrice)}
                          </span>
                        </div>
                      ) : (
                        formatBdt(p.regularPrice)
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StockBadge stock={totalStock} />
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={p.isPublished ? 'success' : 'default'}>
                        {p.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/admin/products/${p.id}`}>
                            <Edit className="h-3.5 w-3.5" />
                            Edit
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTarget(p)}
                          aria-label={`Delete ${p.name}`}
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Product?"
        description={`Delete "${deleteTarget?.name}" (${deleteTarget?.productCode})? Historical orders will retain their product snapshot.`}
        confirmLabel="Delete Product"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
