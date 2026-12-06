import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { checkRateLimit } from '@/lib/auth/rate-limit';
import { apiError } from '@/lib/http';
import { checkoutSchema } from '@/lib/validation/checkout';
import { getCartTokenFromCookies } from '@/services/cart.service';
import { checkoutService } from '@/services/checkout.service';

export async function POST(request: NextRequest) {
  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const ip = getClientIp(request);
  const limit = checkRateLimit(`checkout:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many checkout requests. Please wait a moment and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = checkoutSchema.parse(body);
    const cartToken = await getCartTokenFromCookies();

    const { order, deduplicated } = await checkoutService.placeGuestOrder({
      cartToken,
      input: parsed,
    });

    return NextResponse.json(
      {
        orderReference: order.orderReference,
        order,
        deduplicated,
      },
      { status: deduplicated ? 200 : 201 }
    );
  } catch (err) {
    return apiError(err, 400);
  }
}
