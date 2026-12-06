import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { prisma } from '@/lib/database/prisma';
import { apiError } from '@/lib/http';
import { updateHomepageSectionSchema } from '@/lib/validation/content';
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
    const parsed = updateHomepageSectionSchema.parse(await request.json());
    const section = await prisma.homepageSection.update({
      where: { id },
      data: parsed,
    });
    await auditService.log({
      adminUserId: auth.session.id,
      adminEmail: auth.session.email,
      action: 'UPDATE',
      entityType: 'HomepageSection',
      entityId: id,
      summary: `Updated homepage section "${section.key}" (enabled: ${section.isEnabled})`,
      ipAddress: getClientIp(request),
    });
    revalidateStorefront();
    return NextResponse.json({ section });
  } catch (err) {
    return apiError(err, 400);
  }
}
