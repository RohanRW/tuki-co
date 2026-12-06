import { NextResponse } from 'next/server';
import { apiError } from '@/lib/http';
import { cartService, getCartTokenFromCookies } from '@/services/cart.service';

export async function GET() {
  try {
    const token = await getCartTokenFromCookies();
    const cart = await cartService.getCart(token);
    return NextResponse.json({ cart });
  } catch (err) {
    return apiError(err, 500);
  }
}
