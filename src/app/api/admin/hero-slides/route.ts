import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { prisma } from '@/lib/database/prisma';
import { apiError } from '@/lib/http';
import { heroSlideSchema } from '@/lib/validation/content';
import { contentRepo } from '@/repositories/content.repo';
import { auditService } from '@/services/audit.service';
import { revalidateStorefront } from '@/services/revalidate.service';

export async function GET() {
  const auth = await requirePermission('content:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const slides = await contentRepo.listHeroSlides(false);
    return NextResponse.json({ slides });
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
    const parsed = heroSlideSchema.parse(await request.json());
    const slide = await prisma.heroSlide.create({ data: parsed });
    await auditService.log({
      adminUserId: auth.session.id,
      adminEmail: auth.session.email,
      action: 'CREATE',
      entityType: 'HeroSlide',
      entityId: slide.id,
      summary: `Created hero slide "${slide.title}"`,
      ipAddress: getClientIp(request),
    });
    revalidateStorefront();
    return NextResponse.json({ slide }, { status: 201 });
  } catch (err) {
    return apiError(err, 400);
  }
}
