import { CloudinaryStorageAdapter } from './cloudinary-adapter';
import { LocalStorageAdapter } from './local-adapter';
import { S3StorageAdapter } from './s3-adapter';
import type { StorageAdapter } from './types';

export type { StorageAdapter, StoragePutInput, StoragePutResult } from './types';

export function getStorageAdapter(): StorageAdapter {
  const provider = (process.env.STORAGE_PROVIDER ?? 'local').toLowerCase();

  if (provider === 'cloudinary') {
    return new CloudinaryStorageAdapter();
  }
  if (provider === 's3') {
    return new S3StorageAdapter();
  }
  return new LocalStorageAdapter();
}
