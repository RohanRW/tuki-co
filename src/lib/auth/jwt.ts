import { SignJWT, jwtVerify } from 'jose';

export interface AdminTokenPayload {
  sub: string;
  email: string;
  roleSlug: string;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('AUTH_SECRET must be configured with at least 16 characters in production');
    }
    return new TextEncoder().encode('tuki-dev-fallback-secret-change-me');
  }
  return new TextEncoder().encode(secret);
}

export async function signAdminToken(payload: AdminTokenPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    roleSlug: payload.roleSlug,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(getSecretKey());
}

export async function verifyAdminToken(token: string): Promise<AdminTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      roleSlug: typeof payload.roleSlug === 'string' ? payload.roleSlug : 'staff',
    };
  } catch {
    return null;
  }
}
