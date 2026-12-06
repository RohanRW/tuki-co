import { NextRequest, NextResponse } from 'next/server';
import { apiError } from '@/lib/http';
import { updateCartShippingSchema } from '@/lib/validation/cart';
import {
  attachCartCookie,
  cartService,
  getCartTokenFromCookies,
} from '@/services/cart.service';

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = updateCartShippingSchema.parse(body);
    const existingToken = await getCartTokenFromCookies();
    const { token, cart } = await cartService.setShippingEstimate({
      token: existingToken,
      city: parsed.city,
      shippingZoneId: parsed.shippingZoneId,
    });
    const response = NextResponse.json({ cart });
    attachCartCookie(response, token);
    return response;
  } catch (err) {
    return apiError(err, 400);
  }
}
