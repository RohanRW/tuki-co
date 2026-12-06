export interface StoragePutInput {
  key: string;
  buffer: Buffer;
  contentType: string;
}

export interface StoragePutResult {
  key: string;
  url: string;
  provider: 'local' | 'cloudinary' | 's3';
}

export interface StorageAdapter {
  readonly provider: 'local' | 'cloudinary' | 's3';
  put(input: StoragePutInput): Promise<StoragePutResult>;
  delete(key: string): Promise<void>;
  getPublicUrl(key: string): string;
}
