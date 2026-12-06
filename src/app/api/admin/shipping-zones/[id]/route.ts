import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { shippingZoneSchema } from '@/lib/validation/shipping';
import { shippingService } from '@/services/shipping.service';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('delivery:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const parsed = shippingZoneSchema.parse(await request.json());
    const zone = await shippingService.update(id, parsed, {
      id: auth.session.id,
      email: auth.session.email,
      ip: getClientIp(request),
    });
    return NextResponse.json({ zone });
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

  const auth = await requirePermission('delivery:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    await shippingService.remove(id, {
      id: auth.session.id,
      email: auth.session.email,
      ip: getClientIp(request),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, 400);
  }
}
