'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Check, ImagePlus, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { NativeSelect } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';

export interface MediaAssetItem {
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

interface MediaPickerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultFolder?: string;
  onSelect: (asset: MediaAssetItem) => void;
}

export function MediaPickerModal({
  open,
  onOpenChange,
  defaultFolder = 'all',
  onSelect,
}: MediaPickerModalProps) {
  const { toast } = useToast();
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [folder, setFolder] = useState(defaultFolder);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadAssets = async (targetFolder: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/media?folder=${encodeURIComponent(targetFolder)}`
      );
      if (res.ok) {
        const data = (await res.json()) as { assets: MediaAssetItem[] };
        setAssets(data.assets);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      void loadAssets(folder);
    }
  }, [open, folder]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('folder', folder === 'all' ? 'general' : folder);
      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        body: form,
      });
      const data = (await res.json()) as { asset?: MediaAssetItem; error?: string };
      if (!res.ok || !data.asset) {
        toast({
          title: 'Upload failed',
          description: data.error || 'Could not process image.',
          tone: 'error',
        });
        return;
      }
      toast({
        title: 'Image uploaded & optimized',
        description: 'Converted to responsive WebP automatically.',
        tone: 'success',
      });
      setAssets((prev) => [data.asset!, ...prev]);
      onSelect(data.asset);
      onOpenChange(false);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Media Library Picker"
      description="Choose an existing studio asset or upload a new image (auto-optimized with Sharp)."
      className="max-w-3xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="w-44">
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

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800">
          <Upload className="h-3.5 w-3.5" />
          <span>{uploading ? 'Processing...' : 'Upload New Image'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            disabled={uploading}
            onChange={handleUpload}
            className="hidden"
          />
        </label>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">
          Loading media assets...
        </div>
      ) : assets.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <ImagePlus className="h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">No images in this folder yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 pt-2">
          {assets.map((asset) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => {
                onSelect(asset);
                onOpenChange(false);
              }}
              className={cn(
                'group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-left transition hover:border-terracotta'
              )}
            >
              <Image
                src={asset.thumbnailUrl || asset.url}
                alt={asset.altText || asset.fileName}
                fill
                sizes="160px"
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-slate-900/75 px-2 py-1 text-[10px] text-white opacity-0 transition group-hover:opacity-100 truncate">
                {asset.fileName}
              </div>
              <span className="absolute right-1.5 top-1.5 rounded-full bg-terracotta p-1 text-white opacity-0 transition group-hover:opacity-100">
                <Check className="h-3 w-3" />
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 flex justify-end">
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
      </div>
    </Dialog>
  );
}
