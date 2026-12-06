import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { shippingZoneSchema } from '@/lib/validation/shipping';
import { shippingService } from '@/services/shipping.service';

export async function GET() {
  const auth = await requirePermission('delivery:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const zones = await shippingService.listZones(false);
    return NextResponse.json({ zones });
  } catch (err) {
    return apiError(err, 500);
  }
}

export async function POST(request: NextRequest) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('delivery:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const parsed = shippingZoneSchema.parse(await request.json());
    const zone = await shippingService.create(parsed, {
      id: auth.session.id,
      email: auth.session.email,
      ip: getClientIp(request),
    });
    return NextResponse.json({ zone }, { status: 201 });
  } catch (err) {
    return apiError(err, 400);
  }
}
