import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, describe, expect, it } from 'vitest';
import { processAndStoreImage } from '@/lib/storage/image-processor';
import { getStorageAdapter } from '@/lib/storage';

describe('Image Processor (Sharp 0.35.5)', () => {
  const createdKeys: string[] = [];

  afterAll(async () => {
    const storage = getStorageAdapter();
    for (const key of createdKeys) {
      await storage.delete(key).catch(() => {});
    }
  });

  const trackResult = (res: Awaited<ReturnType<typeof processAndStoreImage>>) => {
    createdKeys.push(res.storageKey);
    if (res.mediumUrl.startsWith('/api/media/')) {
      createdKeys.push(res.mediumUrl.replace('/api/media/', ''));
    }
    if (res.thumbnailUrl.startsWith('/api/media/')) {
      createdKeys.push(res.thumbnailUrl.replace('/api/media/', ''));
    }
  };

  it('processes a real JPEG into responsive WebP variants', async () => {
    const jpegBuf = await fs.readFile(
      path.resolve(process.cwd(), 'prisma', 'seed-assets', 'hero-1.jpg')
    );

    const result = await processAndStoreImage({
      buffer: jpegBuf,
      originalName: 'Hero Upload.jpg',
      mimeType: 'image/jpeg',
      folder: 'test-uploads',
    });
    trackResult(result);

    expect(result.mimeType).toBe('image/webp');
    expect(result.storageKey).toMatch(/^test-uploads\/hero-upload-.*\.webp$/);
    expect(result.width).toBeGreaterThan(0);
    expect(result.height).toBeGreaterThan(0);
  });

  it('preserves alpha transparency for PNG uploads', async () => {
    const pngBuf = await fs.readFile(
      path.resolve(process.cwd(), 'public', 'uploads', 'brand', 'logo-mark.png')
    );

    const result = await processAndStoreImage({
      buffer: pngBuf,
      originalName: 'logo-mark.png',
      mimeType: 'image/png',
      folder: 'test-uploads',
    });
    trackResult(result);

    expect(result.mimeType).toBe('image/png');
    const saved = await fs.readFile(
      path.resolve(process.cwd(), 'public', 'uploads', result.storageKey)
    );
    const meta = await sharp(saved).metadata();
    expect(meta.hasAlpha).toBe(true);
  });

  it('supports empty browser MIME type when buffer is a valid JPEG and rejects non-image bytes', async () => {
    const jpegBuf = await fs.readFile(
      path.resolve(process.cwd(), 'prisma', 'seed-assets', 'hero-1.jpg')
    );

    const ok = await processAndStoreImage({
      buffer: jpegBuf,
      originalName: 'no-mime.jpg',
      mimeType: '',
      folder: 'test-uploads',
    });
    trackResult(ok);
    expect(ok.mimeType).toBe('image/webp');

    await expect(
      processAndStoreImage({
        buffer: Buffer.from('<svg><script>alert(1)</script></svg>'),
        originalName: 'bad.svg',
        mimeType: 'image/svg+xml',
        folder: 'test-uploads',
      })
    ).rejects.toThrow(/Unsupported image format/i);

    await expect(
      processAndStoreImage({
        buffer: Buffer.from('<svg></svg>'),
        originalName: 'bad-empty-mime.svg',
        mimeType: '',
        folder: 'test-uploads',
      })
    ).rejects.toThrow();
  });
});
