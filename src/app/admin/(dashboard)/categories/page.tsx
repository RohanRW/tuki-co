'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Edit, FolderTree, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { MediaPickerModal } from '@/components/admin/media-picker-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { slugify } from '@/lib/validation/common';

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  description: string;
  imageUrl: string | null;
  displayPosition: number;
  isActive: boolean;
  showInNav: boolean;
  productCount: number;
}

export default function AdminCategoriesPage() {
  const { toast } = useToast();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [parentId, setParentId] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [displayPosition, setDisplayPosition] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [showInNav, setShowInNav] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/categories');
      if (res.ok) {
        const data = (await res.json()) as { categories: CategoryItem[] };
        setCategories(data.categories);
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
    setSlug('');
    setParentId('');
    setDescription('');
    setImageUrl('');
    setDisplayPosition(categories.length + 1);
    setIsActive(true);
    setShowInNav(true);
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryItem) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setParentId(cat.parentId ?? '');
    setDescription(cat.description);
    setImageUrl(cat.imageUrl ?? '');
    setDisplayPosition(cat.displayPosition);
    setIsActive(cat.isActive);
    setShowInNav(cat.showInNav);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        slug: slug || slugify(name),
        parentId: parentId || null,
        description,
        imageUrl: imageUrl || null,
        displayPosition: Number(displayPosition),
        isActive,
        showInNav,
      };
      const res = await fetch(
        editing ? `/api/admin/categories/${editing.id}` : '/api/admin/categories',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({ title: 'Save failed', description: data.error, tone: 'error' });
        return;
      }
      toast({
        title: editing ? 'Category updated' : 'Category created',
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
      const res = await fetch(`/api/admin/categories/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({ title: 'Cannot delete', description: data.error, tone: 'error' });
        return;
      }
      toast({ title: 'Category deleted', tone: 'success' });
      setDeleteTarget(null);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const rootCategories = categories.filter((c) => !c.parentId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Categories</h1>
          <p className="text-sm text-slate-500">
            Organize main collections, subcategories, navigation visibility, and category imagery.
          </p>
        </div>
        <Button variant="primaryDark" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Category
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : categories.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <FolderTree className="h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm text-slate-600">No categories created yet.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Slug</th>
                <th className="px-4 py-3 font-medium">Parent</th>
                <th className="px-4 py-3 font-medium">Position</th>
                <th className="px-4 py-3 font-medium">Products</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((cat) => {
                const parent = categories.find((p) => p.id === cat.parentId);
                return (
                  <tr key={cat.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-slate-100">
                          {cat.imageUrl ? (
                            <Image
                              src={cat.imageUrl}
                              alt={cat.name}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          ) : null}
                        </div>
                        <span className="font-medium text-slate-900">
                          {cat.parentId ? `↳ ${cat.name}` : cat.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {cat.slug}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {parent ? parent.name : 'Top Level'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {cat.displayPosition}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {cat.productCount}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={cat.isActive ? 'success' : 'default'}>
                        {cat.isActive ? 'Active' : 'Hidden'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => openEdit(cat)}>
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTarget(cat)}
                          className="text-red-600 hover:bg-red-50"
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

      <Dialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? `Edit ${editing.name}` : 'Create Category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="catName">Name *</Label>
            <Input
              id="catName"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editing) setSlug(slugify(e.target.value));
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="catSlug">Slug *</Label>
            <Input
              id="catSlug"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="catParent">Parent Category</Label>
              <NativeSelect
                id="catParent"
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
              >
                <option value="">None (Main Category)</option>
                {rootCategories
                  .filter((c) => c.id !== editing?.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="catPos">Position</Label>
              <Input
                id="catPos"
                type="number"
                min={0}
                value={displayPosition}
                onChange={(e) => setDisplayPosition(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Category Image</Label>
            <div className="flex items-center gap-2">
              <Input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/api/media/categories/..."
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setPickerOpen(true)}
              >
                <ImagePlus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="catDesc">Description</Label>
            <Textarea
              id="catDesc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex gap-5">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={isActive} onCheckedChange={(c) => setIsActive(c === true)} />
              <span>Active</span>
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={showInNav} onCheckedChange={(c) => setShowInNav(c === true)} />
              <span>Show in Navbar</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primaryDark" disabled={saving}>
              {saving ? 'Saving...' : 'Save Category'}
            </Button>
          </div>
        </form>
      </Dialog>

      <MediaPickerModal
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        defaultFolder="categories"
        onSelect={(asset) => setImageUrl(asset.url)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Category?"
        description={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        destructive
        loading={saving}
        onConfirm={handleDelete}
      />
    </div>
  );
}
