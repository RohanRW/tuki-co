import { NextRequest, NextResponse } from 'next/server';
import { apiError } from '@/lib/http';
import { checkoutService } from '@/services/checkout.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ reference: string }> }
) {
  try {
    const { reference } = await context.params;
    const order = await checkoutService.getConfirmationByReference(reference);
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    return NextResponse.json({ order });
  } catch (err) {
    return apiError(err, 500);
  }
}
