import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { createCategorySchema } from '@/lib/validation/category';
import { categoryService } from '@/services/category.service';

export async function GET() {
  const auth = await requirePermission('categories:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const categories = await categoryService.listFlat(true);
    return NextResponse.json({ categories });
  } catch (err) {
    return apiError(err, 500);
  }
}

export async function POST(request: NextRequest) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('categories:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const parsed = createCategorySchema.parse(await request.json());
    const category = await categoryService.create(parsed, {
      id: auth.session.id,
      email: auth.session.email,
      ip: getClientIp(request),
    });
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    return apiError(err, 400);
  }
}
