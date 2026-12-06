import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { prisma } from '@/lib/database/prisma';
import { apiError } from '@/lib/http';
import { reorderHomepageSectionsSchema } from '@/lib/validation/content';
import { auditService } from '@/services/audit.service';
import { revalidateStorefront } from '@/services/revalidate.service';

export async function POST(request: NextRequest) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('content:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { orderedIds } = reorderHomepageSectionsSchema.parse(await request.json());
    await prisma.$transaction(
      orderedIds.map((id, idx) =>
        prisma.homepageSection.update({
          where: { id },
          data: { displayPosition: idx + 1 },
        })
      )
    );
    await auditService.log({
      adminUserId: auth.session.id,
      adminEmail: auth.session.email,
      action: 'REORDER',
      entityType: 'HomepageSection',
      summary: 'Reordered homepage sections',
      ipAddress: getClientIp(request),
    });
    revalidateStorefront();
    const sections = await prisma.homepageSection.findMany({
      orderBy: [{ displayPosition: 'asc' }],
    });
    return NextResponse.json({ sections });
  } catch (err) {
    return apiError(err, 400);
  }
}
