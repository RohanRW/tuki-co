import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasAnyPermission, hasPermission } from '@/lib/auth/permissions';
import { LocalStorageAdapter, resolveSafeLocalPath } from '@/lib/storage/local-adapter';
import { signCartToken, verifySignedCartToken } from '@/services/cart.service';

describe('RBAC, Cart Token Signing & Storage Safety', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('evaluates granular RBAC permissions accurately', () => {
    const editorPerms = ['products:read', 'content:write'];
    expect(hasPermission(editorPerms, 'content:write')).toBe(true);
    expect(hasPermission(editorPerms, 'orders:write')).toBe(false);
    expect(hasAnyPermission(editorPerms, ['orders:write', 'products:read'])).toBe(true);
    expect(hasPermission(['*'], 'users:write')).toBe(true);
  });

  it('signs and verifies cart cookie tokens and rejects tampering', () => {
    const raw = 'abcdef123456';
    const signed = signCartToken(raw);
    expect(verifySignedCartToken(signed)).toBe(raw);
    expect(verifySignedCartToken(`${raw}.tamperedhex`)).toBeNull();
    expect(verifySignedCartToken('missing-dot')).toBeNull();
  });

  it('prevents path traversal on local storage keys', () => {
    expect(() => resolveSafeLocalPath('../../.env')).toThrow();
    expect(() => resolveSafeLocalPath('../package.json')).toThrow();
    expect(resolveSafeLocalPath('products/sample.webp')).toContain('sample.webp');
  });

  it('blocks local filesystem writes in production unless explicitly enabled', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ALLOW_LOCAL_UPLOADS_IN_PROD', 'false');

    const adapter = new LocalStorageAdapter();
    await expect(
      adapter.put({
        key: 'test/blocked.webp',
        buffer: Buffer.from('test'),
        contentType: 'image/webp',
      })
    ).rejects.toThrow(/disabled in production/i);
  });
});
