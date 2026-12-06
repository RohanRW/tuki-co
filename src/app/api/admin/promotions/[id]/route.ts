import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { prisma } from '@/lib/database/prisma';
import { apiError } from '@/lib/http';
import { promotionalBannerSchema } from '@/lib/validation/content';
import { auditService } from '@/services/audit.service';
import { revalidateStorefront } from '@/services/revalidate.service';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('content:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const parsed = promotionalBannerSchema.parse(await request.json());
    const banner = await prisma.promotionalBanner.update({ where: { id }, data: parsed });
    await auditService.log({
      adminUserId: auth.session.id,
      adminEmail: auth.session.email,
      action: 'UPDATE',
      entityType: 'PromotionalBanner',
      entityId: id,
      summary: `Updated promotion banner "${banner.title}"`,
      ipAddress: getClientIp(request),
    });
    revalidateStorefront();
    return NextResponse.json({ banner });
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

  const auth = await requirePermission('content:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const deleted = await prisma.promotionalBanner.delete({ where: { id } });
    await auditService.log({
      adminUserId: auth.session.id,
      adminEmail: auth.session.email,
      action: 'DELETE',
      entityType: 'PromotionalBanner',
      entityId: id,
      summary: `Deleted promotion banner "${deleted.title}"`,
      ipAddress: getClientIp(request),
    });
    revalidateStorefront();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, 400);
  }
}
