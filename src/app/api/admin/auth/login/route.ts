import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { verifyPassword } from '@/lib/auth/password';
import { checkRateLimit } from '@/lib/auth/rate-limit';
import { createAdminSessionCookie } from '@/lib/auth/session';
import { parseJsonString } from '@/lib/database/json';
import { prisma } from '@/lib/database/prisma';
import { apiError } from '@/lib/http';
import { adminLoginSchema } from '@/lib/validation/admin-user';
import { adminUserRepo } from '@/repositories/admin-user.repo';
import { auditService } from '@/services/audit.service';

export async function POST(request: NextRequest) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const ip = getClientIp(request);
  const rl = checkRateLimit(`admin-login:${ip}`, 10, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many login attempts. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const { email, password } = adminLoginSchema.parse(body);

    const user = await adminUserRepo.findByEmail(email);
    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    await prisma.adminUser.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await auditService.log({
      adminUserId: user.id,
      adminEmail: user.email,
      action: 'LOGIN',
      entityType: 'AdminUser',
      entityId: user.id,
      summary: `Admin signed in: ${user.email}`,
      ipAddress: ip,
    });

    const response = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        roleId: user.roleId,
        roleName: user.role.name,
        roleSlug: user.role.slug,
        permissions: parseJsonString<string[]>(user.role.permissions, []),
      },
    });

    await createAdminSessionCookie(response, {
      id: user.id,
      email: user.email,
      roleSlug: user.role.slug,
    });

    return response;
  } catch (err) {
    return apiError(err, 400);
  }
}
