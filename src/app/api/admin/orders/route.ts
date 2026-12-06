import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { orderService } from '@/services/order.service';

export async function GET(request: NextRequest) {
  const auth = await requirePermission('orders:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const status = request.nextUrl.searchParams.get('status') || undefined;
    const paymentStatus = request.nextUrl.searchParams.get('paymentStatus') || undefined;
    const orders = await orderService.listOrders({ status, paymentStatus });
    return NextResponse.json({ orders });
  } catch (err) {
    return apiError(err, 500);
  }
}
