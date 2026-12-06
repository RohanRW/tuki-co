import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { hashPassword } from '@/lib/auth/password';
import { requirePermission } from '@/lib/auth/session';
import { prisma } from '@/lib/database/prisma';
import { apiError } from '@/lib/http';
import { updateAdminUserSchema } from '@/lib/validation/admin-user';
import { auditService } from '@/services/audit.service';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('users:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const parsed = updateAdminUserSchema.parse(await request.json());

    if (id === auth.session.id && !parsed.isActive) {
      return NextResponse.json(
        { error: 'You cannot deactivate your own active administrator session.' },
        { status: 400 }
      );
    }

    const passwordHash = parsed.password ? await hashPassword(parsed.password) : undefined;
    const updated = await prisma.adminUser.update({
      where: { id },
      data: {
        name: parsed.name,
        email: parsed.email,
        roleId: parsed.roleId,
        isActive: parsed.isActive,
        ...(passwordHash ? { passwordHash } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        roleId: true,
        isActive: true,
        role: { select: { id: true, name: true, slug: true } },
      },
    });

    await auditService.log({
      adminUserId: auth.session.id,
      adminEmail: auth.session.email,
      action: 'UPDATE',
      entityType: 'AdminUser',
      entityId: id,
      summary: `Updated admin user ${updated.email} (${updated.role.name})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    return apiError(err, 400);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('users:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    if (id === auth.session.id) {
      return NextResponse.json(
        { error: 'You cannot delete your own account.' },
        { status: 400 }
      );
    }
    const deleted = await prisma.adminUser.delete({ where: { id } });
    await auditService.log({
      adminUserId: auth.session.id,
      adminEmail: auth.session.email,
      action: 'DELETE',
      entityType: 'AdminUser',
      entityId: id,
      summary: `Deleted admin user ${deleted.email}`,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, 400);
  }
}
