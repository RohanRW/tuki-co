import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { updateCategorySchema } from '@/lib/validation/category';
import { categoryService } from '@/services/category.service';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('categories:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const parsed = updateCategorySchema.parse(await request.json());
    const category = await categoryService.update(id, parsed, {
      id: auth.session.id,
      email: auth.session.email,
      ip: getClientIp(request),
    });
    return NextResponse.json({ category });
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

  const auth = await requirePermission('categories:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    await categoryService.remove(id, {
      id: auth.session.id,
      email: auth.session.email,
      ip: getClientIp(request),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, 400);
  }
}
