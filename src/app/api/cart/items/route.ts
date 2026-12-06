import { NextRequest, NextResponse } from 'next/server';
import { apiError } from '@/lib/http';
import { addCartItemSchema } from '@/lib/validation/cart';
import {
  attachCartCookie,
  cartService,
  getCartTokenFromCookies,
} from '@/services/cart.service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = addCartItemSchema.parse(body);
    const existingToken = await getCartTokenFromCookies();
    const { token, cart } = await cartService.addItem({
      token: existingToken,
      productId: parsed.productId,
      variantId: parsed.variantId,
      quantity: parsed.quantity,
    });
    const response = NextResponse.json({ cart });
    attachCartCookie(response, token);
    return response;
  } catch (err) {
    return apiError(err, 400);
  }
}
