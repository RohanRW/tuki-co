'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Copy, ImageIcon, Trash2, Upload } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { NativeSelect } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';

interface MediaRow {
  id: string;
  fileName: string;
  url: string;
  thumbnailUrl: string | null;
  altText: string;
  folder: string;
  width: number | null;
  height: number | null;
  sizeBytes: number;
}

export default function AdminMediaLibraryPage() {
  const { toast } = useToast();
  const [assets, setAssets] = useState<MediaRow[]>([]);
  const [folder, setFolder] = useState('all');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MediaRow | null>(null);

  const load = async (targetFolder: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/media?folder=${encodeURIComponent(targetFolder)}`);
      if (res.ok) {
        const data = (await res.json()) as { assets: MediaRow[] };
        setAssets(data.assets);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(folder);
  }, [folder]);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    let successCount = 0;
    try {
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append('file', file);
        form.append('folder', folder === 'all' ? 'general' : folder);
        const res = await fetch('/api/admin/media/upload', {
          method: 'POST',
          body: form,
        });
        if (res.ok) successCount += 1;
      }
      toast({
        title: `Uploaded ${successCount} optimized image${successCount === 1 ? '' : 's'}`,
        description: 'Processed server-side with Sharp into WebP variants.',
        tone: 'success',
      });
      await load(folder);
    } finally {
      setUploading(false);
    }
  };

  const handleCopy = async (url: string) => {
    await navigator.clipboard.writeText(url);
    toast({ title: 'Image URL copied', tone: 'info' });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/media/${deleteTarget.id}`, { method: 'DELETE' });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast({ title: 'Cannot delete', description: data.error, tone: 'error' });
      setDeleteTarget(null);
      return;
    }
    toast({ title: 'Media asset deleted', tone: 'success' });
    setDeleteTarget(null);
    await load(folder);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Media Library</h1>
          <p className="text-sm text-slate-500">
            All uploads are automatically validated, stripped of EXIF metadata, and converted to responsive WebP via Sharp.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800">
          <Upload className="h-4 w-4" />
          <span>{uploading ? 'Optimizing...' : 'Upload Images'}</span>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif"
            disabled={uploading}
            onChange={handleUploadFiles}
            className="hidden"
          />
        </label>
      </div>

      <div className="w-48">
        <NativeSelect
          value={folder}
          onChange={(e) => setFolder(e.target.value)}
          aria-label="Filter media folder"
        >
          <option value="all">All Folders</option>
          <option value="products">Products</option>
          <option value="hero">Hero Slider</option>
          <option value="categories">Categories</option>
          <option value="promotions">Promotions</option>
          <option value="editorial">Editorial</option>
          <option value="brand">Brand Logos</option>
          <option value="general">General</option>
        </NativeSelect>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : assets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <ImageIcon className="h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">No media assets in this folder.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white flex flex-col"
            >
              <div className="relative aspect-square w-full bg-slate-50">
                <Image
                  src={asset.thumbnailUrl || asset.url}
                  alt={asset.altText || asset.fileName}
                  fill
                  sizes="220px"
                  className="object-cover"
                />
                <Badge className="absolute left-2 top-2">{asset.folder}</Badge>
              </div>
              <div className="p-3 text-xs space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <p className="font-medium text-slate-800 truncate">{asset.fileName}</p>
                  <p className="text-[11px] text-slate-400">
                    {asset.width && asset.height ? `${asset.width}×${asset.height} • ` : ''}
                    {Math.round(asset.sizeBytes / 1024)} KB
                  </p>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleCopy(asset.url)}
                  >
                    <Copy className="h-3 w-3" />
                    URL
                  </Button>
                  {asset.folder !== 'brand' && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(asset)}
                      aria-label={`Delete ${asset.fileName}`}
                      className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Media Asset?"
        description={`Remove "${deleteTarget?.fileName}" from storage and the media library?`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
