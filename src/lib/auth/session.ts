import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/database/prisma';
import { parseJsonString } from '@/lib/database/json';
import type { AdminSessionUser } from '@/types/domain';
import type { Permission } from '@/types/enums';
import { signAdminToken, verifyAdminToken } from './jwt';
import { hasPermission } from './permissions';

export const ADMIN_COOKIE_NAME = 'tuki_admin_session';

export async function getAdminSession(): Promise<AdminSessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifyAdminToken(token);
    if (!payload) return null;

    const user = await prisma.adminUser.findUnique({
      where: { id: payload.sub },
      include: { role: true },
    });

    if (!user || !user.isActive) return null;

    const permissions = parseJsonString<Permission[]>(user.role.permissions, []);
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      roleId: user.roleId,
      roleName: user.role.name,
      roleSlug: user.role.slug,
      permissions,
    };
  } catch {
    return null;
  }
}

export async function createAdminSessionCookie(
  response: NextResponse,
  user: { id: string; email: string; roleSlug: string }
): Promise<void> {
  const token = await signAdminToken({
    sub: user.id,
    email: user.email,
    roleSlug: user.roleSlug,
  });

  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 12,
  });
}

export function clearAdminSessionCookie(response: NextResponse): void {
  response.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export async function requireAdmin(): Promise<
  | { session: AdminSessionUser; errorResponse: null }
  | { session: null; errorResponse: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json({ error: 'Authentication required' }, { status: 401 }),
    };
  }
  return { session, errorResponse: null };
}

export async function requirePermission(permission: Permission): Promise<
  | { session: AdminSessionUser; errorResponse: null }
  | { session: null; errorResponse: NextResponse }
> {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth;

  if (!hasPermission(auth.session.permissions, permission)) {
    return {
      session: null,
      errorResponse: NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 }),
    };
  }
  return auth;
}
