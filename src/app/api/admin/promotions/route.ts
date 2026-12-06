import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { prisma } from '@/lib/database/prisma';
import { apiError } from '@/lib/http';
import { promotionalBannerSchema } from '@/lib/validation/content';
import { contentRepo } from '@/repositories/content.repo';
import { auditService } from '@/services/audit.service';
import { revalidateStorefront } from '@/services/revalidate.service';

export async function GET() {
  const auth = await requirePermission('content:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const banners = await contentRepo.listPromotionalBanners(false);
    return NextResponse.json({ banners });
  } catch (err) {
    return apiError(err, 500);
  }
}

export async function POST(request: NextRequest) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('content:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const parsed = promotionalBannerSchema.parse(await request.json());
    const banner = await prisma.promotionalBanner.create({ data: parsed });
    await auditService.log({
      adminUserId: auth.session.id,
      adminEmail: auth.session.email,
      action: 'CREATE',
      entityType: 'PromotionalBanner',
      entityId: banner.id,
      summary: `Created promotion banner "${banner.title}"`,
      ipAddress: getClientIp(request),
    });
    revalidateStorefront();
    return NextResponse.json({ banner }, { status: 201 });
  } catch (err) {
    return apiError(err, 400);
  }
}
