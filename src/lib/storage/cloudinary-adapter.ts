import crypto from 'node:crypto';
import type { StorageAdapter, StoragePutInput, StoragePutResult } from './types';

export class CloudinaryStorageAdapter implements StorageAdapter {
  readonly provider = 'cloudinary' as const;
  private readonly cloudName: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;
  private readonly folderPrefix: string;

  constructor() {
    this.cloudName = process.env.CLOUDINARY_CLOUD_NAME ?? '';
    this.apiKey = process.env.CLOUDINARY_API_KEY ?? '';
    this.apiSecret = process.env.CLOUDINARY_API_SECRET ?? '';
    this.folderPrefix = process.env.CLOUDINARY_FOLDER ?? 'tuki-and-co';

    if (!this.cloudName || !this.apiKey || !this.apiSecret) {
      throw new Error(
        'Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET'
      );
    }
  }

  private sign(params: Record<string, string>): string {
    const toSign = Object.keys(params)
      .sort()
      .map((k) => `${k}=${params[k]}`)
      .join('&');
    return crypto
      .createHash('sha1')
      .update(`${toSign}${this.apiSecret}`)
      .digest('hex');
  }

  async put(input: StoragePutInput): Promise<StoragePutResult> {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const publicId = `${this.folderPrefix}/${input.key.replace(/\.[^.]+$/, '')}`;
    const signature = this.sign({ public_id: publicId, timestamp });

    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(input.buffer)], { type: input.contentType }));
    form.append('api_key', this.apiKey);
    form.append('timestamp', timestamp);
    form.append('public_id', publicId);
    form.append('signature', signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`,
      { method: 'POST', body: form }
    );

    if (!res.ok) {
      throw new Error(`Cloudinary upload failed (${res.status}): ${await res.text()}`);
    }

    const data = (await res.json()) as { secure_url: string; public_id: string };
    return {
      key: data.public_id,
      url: data.secure_url,
      provider: this.provider,
    };
  }

  async delete(key: string): Promise<void> {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const publicId = key.startsWith(this.folderPrefix)
      ? key
      : `${this.folderPrefix}/${key.replace(/\.[^.]+$/, '')}`;
    const signature = this.sign({ public_id: publicId, timestamp });

    const form = new FormData();
    form.append('public_id', publicId);
    form.append('api_key', this.apiKey);
    form.append('timestamp', timestamp);
    form.append('signature', signature);

    await fetch(`https://api.cloudinary.com/v1_1/${this.cloudName}/image/destroy`, {
      method: 'POST',
      body: form,
    });
  }

  getPublicUrl(key: string): string {
    return `https://res.cloudinary.com/${this.cloudName}/image/upload/${key}`;
  }
}
