import { NextRequest, NextResponse } from 'next/server';
import { apiError } from '@/lib/http';
import { updateCartItemSchema } from '@/lib/validation/cart';
import { cartService, getCartTokenFromCookies } from '@/services/cart.service';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ itemId: string }> }
) {
  try {
    const token = await getCartTokenFromCookies();
    if (!token) {
      return NextResponse.json({ error: 'Shopping bag not found' }, { status: 404 });
    }
    const { itemId } = await context.params;
    const body = await request.json();
    const parsed = updateCartItemSchema.parse(body);
    const cart = await cartService.updateItemQuantity({
      token,
      itemId,
      quantity: parsed.quantity,
    });
    return NextResponse.json({ cart });
  } catch (err) {
    return apiError(err, 400);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ itemId: string }> }
) {
  try {
    const token = await getCartTokenFromCookies();
    if (!token) {
      return NextResponse.json({ error: 'Shopping bag not found' }, { status: 404 });
    }
    const { itemId } = await context.params;
    const cart = await cartService.removeItem({ token, itemId });
    return NextResponse.json({ cart });
  } catch (err) {
    return apiError(err, 400);
  }
}
