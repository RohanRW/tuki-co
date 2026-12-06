import fs from 'node:fs/promises';
import path from 'node:path';
import type { StorageAdapter, StoragePutInput, StoragePutResult } from './types';

export function getLocalUploadsRoot(): string {
  return path.resolve(process.cwd(), 'public', 'uploads');
}

export function resolveSafeLocalPath(key: string): string {
  const root = getLocalUploadsRoot();
  const normalized = key.replace(/\\/g, '/').replace(/^\/+/, '');
  const target = path.resolve(root, normalized);
  if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
    throw new Error('Invalid storage key path traversal attempt');
  }
  return target;
}

export class LocalStorageAdapter implements StorageAdapter {
  readonly provider = 'local' as const;

  async put(input: StoragePutInput): Promise<StoragePutResult> {
    if (
      process.env.NODE_ENV === 'production' &&
      process.env.ALLOW_LOCAL_UPLOADS_IN_PROD !== 'true'
    ) {
      throw new Error(
        'Local filesystem storage is disabled in production. Configure STORAGE_PROVIDER=cloudinary or s3.'
      );
    }

    const fullPath = resolveSafeLocalPath(input.key);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, input.buffer);

    return {
      key: input.key,
      url: this.getPublicUrl(input.key),
      provider: this.provider,
    };
  }

  async delete(key: string): Promise<void> {
    try {
      const fullPath = resolveSafeLocalPath(key);
      await fs.unlink(fullPath);
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      if (code !== 'ENOENT') {
        throw err;
      }
    }
  }

  getPublicUrl(key: string): string {
    const cleanKey = key.replace(/\\/g, '/').replace(/^\/+/, '');
    // Serve via /api/media/... so newly uploaded runtime files work seamlessly in both `next dev` and `next start`.
    return `/api/media/${cleanKey}`;
  }
}
