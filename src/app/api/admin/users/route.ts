import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { hashPassword } from '@/lib/auth/password';
import { requirePermission } from '@/lib/auth/session';
import { prisma } from '@/lib/database/prisma';
import { apiError } from '@/lib/http';
import { createAdminUserSchema } from '@/lib/validation/admin-user';
import { adminUserRepo } from '@/repositories/admin-user.repo';
import { auditService } from '@/services/audit.service';

export async function GET() {
  const auth = await requirePermission('users:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const [users, roles] = await Promise.all([
      adminUserRepo.listUsers(),
      adminUserRepo.listRoles(),
    ]);
    return NextResponse.json({ users, roles });
  } catch (err) {
    return apiError(err, 500);
  }
}

export async function POST(request: NextRequest) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('users:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const parsed = createAdminUserSchema.parse(await request.json());
    const passwordHash = await hashPassword(parsed.password);
    const created = await prisma.adminUser.create({
      data: {
        name: parsed.name,
        email: parsed.email,
        passwordHash,
        roleId: parsed.roleId,
        isActive: parsed.isActive,
      },
      select: {
        id: true,
        name: true,
        email: true,
        roleId: true,
        isActive: true,
        createdAt: true,
        role: { select: { id: true, name: true, slug: true } },
      },
    });

    await auditService.log({
      adminUserId: auth.session.id,
      adminEmail: auth.session.email,
      action: 'CREATE',
      entityType: 'AdminUser',
      entityId: created.id,
      summary: `Created admin user ${created.email} (${created.role.name})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    return apiError(err, 400);
  }
}
