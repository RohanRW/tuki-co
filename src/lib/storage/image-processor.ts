import crypto from 'node:crypto';
import sharp from 'sharp';
import { getStorageAdapter } from './index';

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
]);
const ALLOWED_SHARP_FORMATS = new Set(['jpeg', 'png', 'webp', 'avif']);

/** Folders whose images are always center-cropped to a 1:1 square on upload. */
const SQUARE_CROP_FOLDERS = new Set(['products']);

export interface ProcessedImageResult {
  fileName: string;
  originalName: string;
  storageKey: string;
  provider: 'local' | 'cloudinary' | 's3';
  url: string;
  mediumUrl: string;
  thumbnailUrl: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
}

export function sanitizeFolderName(folder?: string | null): string {
  const clean = (folder ?? 'general')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  return clean || 'general';
}

export async function processAndStoreImage(params: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  folder?: string;
}): Promise<ProcessedImageResult> {
  const { buffer, originalName, mimeType } = params;
  const folder = sanitizeFolderName(params.folder);
  const normalizedMime = mimeType.trim().toLowerCase();

  if (normalizedMime && !ALLOWED_MIME_TYPES.has(normalizedMime)) {
    throw new Error(
      `Unsupported image format (${mimeType}). Allowed: JPEG, PNG, WebP, AVIF.`
    );
  }
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error('Image file must be between 1 byte and 8 MB.');
  }

  // Validate actual image binary using Sharp (magic-byte + decode check)
  const metadata = await sharp(buffer).metadata();
  if (
    !metadata.format ||
    !ALLOWED_SHARP_FORMATS.has(metadata.format) ||
    !metadata.width ||
    !metadata.height
  ) {
    throw new Error(
      `Uploaded file is not a supported image format (${metadata.format ?? 'unknown'}). Allowed: JPEG, PNG, WebP, AVIF.`
    );
  }

  const isPngWithAlpha = metadata.format === 'png' && Boolean(metadata.hasAlpha);
  const id = `${Date.now()}-${crypto.randomBytes(5).toString('hex')}`;
  const baseName =
    originalName
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'image';

  const ext = isPngWithAlpha ? 'png' : 'webp';
  const outMime = isPngWithAlpha ? 'image/png' : 'image/webp';

  const squareCrop = SQUARE_CROP_FOLDERS.has(folder);

  const createVariant = async (width: number, quality: number) => {
    const base = sharp(buffer).rotate().toColorspace('srgb');
    let pipeline: ReturnType<typeof sharp>;

    if (squareCrop) {
      // Any uploaded size/ratio becomes a centered 1:1 square.
      // .rotate() above applies EXIF orientation, so use the oriented dimensions.
      const swap = (metadata.orientation ?? 1) >= 5;
      const srcW = swap ? metadata.height! : metadata.width!;
      const srcH = swap ? metadata.width! : metadata.height!;
      const side = Math.min(width, srcW, srcH);
      pipeline = base.resize({
        width: side,
        height: side,
        fit: 'cover',
        position: 'centre',
      });
    } else {
      pipeline = base.resize({ width, withoutEnlargement: true });
    }

    return isPngWithAlpha
      ? pipeline.png({ compressionLevel: 9 }).toBuffer()
      : pipeline.webp({ quality }).toBuffer();
  };

  const [largeBuffer, mediumBuffer, thumbBuffer] = await Promise.all([
    createVariant(1600, 86),
    createVariant(800, 82),
    createVariant(400, 78),
  ]);

  const largeMeta = await sharp(largeBuffer).metadata();

  const storage = getStorageAdapter();
  const largeKey = `${folder}/${baseName}-${id}.${ext}`;
  const mediumKey = `${folder}/${baseName}-${id}-md.${ext}`;
  const thumbKey = `${folder}/${baseName}-${id}-sm.${ext}`;

  const [largePut, mediumPut, thumbPut] = await Promise.all([
    storage.put({ key: largeKey, buffer: largeBuffer, contentType: outMime }),
    storage.put({ key: mediumKey, buffer: mediumBuffer, contentType: outMime }),
    storage.put({ key: thumbKey, buffer: thumbBuffer, contentType: outMime }),
  ]);

  return {
    fileName: `${baseName}-${id}.${ext}`,
    originalName,
    storageKey: largePut.key,
    provider: largePut.provider,
    url: largePut.url,
    mediumUrl: mediumPut.url,
    thumbnailUrl: thumbPut.url,
    mimeType: outMime,
    sizeBytes: largeBuffer.byteLength,
    width: largeMeta.width ?? metadata.width,
    height: largeMeta.height ?? metadata.height,
  };
}
