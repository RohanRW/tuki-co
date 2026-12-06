import crypto from 'node:crypto';
import type { StorageAdapter, StoragePutInput, StoragePutResult } from './types';

/**
 * S3 / Cloudflare R2 compatible StorageAdapter using AWS Signature Version 4 (no extra SDK dependency required).
 * Configure via: S3_BUCKET, S3_REGION, S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_BASE_URL
 */
export class S3StorageAdapter implements StorageAdapter {
  readonly provider = 's3' as const;
  private readonly bucket: string;
  private readonly region: string;
  private readonly endpoint: string;
  private readonly accessKeyId: string;
  private readonly secretAccessKey: string;
  private readonly publicBaseUrl: string;

  constructor() {
    this.bucket = process.env.S3_BUCKET ?? '';
    this.region = process.env.S3_REGION ?? 'auto';
    this.endpoint = (process.env.S3_ENDPOINT ?? '').replace(/\/+$/, '');
    this.accessKeyId = process.env.S3_ACCESS_KEY_ID ?? '';
    this.secretAccessKey = process.env.S3_SECRET_ACCESS_KEY ?? '';
    this.publicBaseUrl = (process.env.S3_PUBLIC_BASE_URL ?? '').replace(/\/+$/, '');

    if (!this.bucket || !this.endpoint || !this.accessKeyId || !this.secretAccessKey) {
      throw new Error('Missing S3_BUCKET, S3_ENDPOINT, S3_ACCESS_KEY_ID, or S3_SECRET_ACCESS_KEY');
    }
  }

  private signRequest(method: string, key: string, payloadHash: string, contentType?: string) {
    const cleanKey = key.replace(/^\/+/, '');
    const url = new URL(`${this.endpoint}/${this.bucket}/${cleanKey}`);
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);

    const headers: Record<string, string> = {
      host: url.host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
    };
    if (contentType) headers['content-type'] = contentType;

    const sortedKeys = Object.keys(headers).sort();
    const canonicalHeaders = sortedKeys.map((k) => `${k}:${headers[k]}\n`).join('');
    const signedHeaders = sortedKeys.join(';');

    const canonicalRequest = [
      method,
      url.pathname,
      '',
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join('\n');

    const scope = `${dateStamp}/${this.region}/s3/aws4_request`;
    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      scope,
      crypto.createHash('sha256').update(canonicalRequest).digest('hex'),
    ].join('\n');

    const kDate = crypto.createHmac('sha256', `AWS4${this.secretAccessKey}`).update(dateStamp).digest();
    const kRegion = crypto.createHmac('sha256', kDate).update(this.region).digest();
    const kService = crypto.createHmac('sha256', kRegion).update('s3').digest();
    const kSigning = crypto.createHmac('sha256', kService).update('aws4_request').digest();
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

    headers.authorization = `AWS4-HMAC-SHA256 Credential=${this.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
    return { url: url.toString(), headers };
  }

  async put(input: StoragePutInput): Promise<StoragePutResult> {
    const payloadHash = crypto.createHash('sha256').update(input.buffer).digest('hex');
    const { url, headers } = this.signRequest('PUT', input.key, payloadHash, input.contentType);
    const res = await fetch(url, {
      method: 'PUT',
      headers,
      body: new Uint8Array(input.buffer),
    });
    if (!res.ok) {
      throw new Error(`S3 upload failed (${res.status}): ${await res.text()}`);
    }
    return {
      key: input.key,
      url: this.getPublicUrl(input.key),
      provider: this.provider,
    };
  }

  async delete(key: string): Promise<void> {
    const emptyHash = crypto.createHash('sha256').update('').digest('hex');
    const { url, headers } = this.signRequest('DELETE', key, emptyHash);
    await fetch(url, { method: 'DELETE', headers });
  }

  getPublicUrl(key: string): string {
    const cleanKey = key.replace(/^\/+/, '');
    if (this.publicBaseUrl) {
      return `${this.publicBaseUrl}/${cleanKey}`;
    }
    return `${this.endpoint}/${this.bucket}/${cleanKey}`;
  }
}
