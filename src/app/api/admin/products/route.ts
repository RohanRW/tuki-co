import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { createProductSchema } from '@/lib/validation/product';
import { productService } from '@/services/product.service';

export async function GET() {
  const auth = await requirePermission('products:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const products = await productService.listAdmin();
    return NextResponse.json({ products });
  } catch (err) {
    return apiError(err, 500);
  }
}

export async function POST(request: NextRequest) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('products:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = createProductSchema.parse(body);
    const created = await productService.create(parsed, {
      id: auth.session.id,
      email: auth.session.email,
      ip: getClientIp(request),
    });
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    return apiError(err, 400);
  }
}
