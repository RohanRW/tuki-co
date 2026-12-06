import { prisma } from '@/lib/database/prisma';

export interface CreateMediaAssetInput {
  fileName: string;
  originalName: string;
  storageKey: string;
  provider: string;
  url: string;
  mediumUrl?: string | null;
  thumbnailUrl?: string | null;
  mimeType: string;
  sizeBytes: number;
  width?: number | null;
  height?: number | null;
  altText?: string;
  folder?: string;
  uploadedById?: string | null;
}

export const mediaRepo = {
  async list(folder?: string) {
    return prisma.mediaAsset.findMany({
      where: folder && folder !== 'all' ? { folder } : {},
      orderBy: { createdAt: 'desc' },
    });
  },

  async findById(id: string) {
    return prisma.mediaAsset.findUnique({ where: { id } });
  },

  async findByStorageKey(storageKey: string) {
    return prisma.mediaAsset.findUnique({ where: { storageKey } });
  },

  async create(data: CreateMediaAssetInput) {
    return prisma.mediaAsset.create({
      data: {
        fileName: data.fileName,
        originalName: data.originalName,
        storageKey: data.storageKey,
        provider: data.provider,
        url: data.url,
        mediumUrl: data.mediumUrl ?? null,
        thumbnailUrl: data.thumbnailUrl ?? null,
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
        width: data.width ?? null,
        height: data.height ?? null,
        altText: data.altText ?? '',
        folder: data.folder ?? 'general',
        uploadedById: data.uploadedById ?? null,
      },
    });
  },

  async updateAlt(id: string, altText: string) {
    return prisma.mediaAsset.update({
      where: { id },
      data: { altText },
    });
  },

  async remove(id: string) {
    return prisma.mediaAsset.delete({ where: { id } });
  },
};
