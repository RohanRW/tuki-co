import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { updateOrderDetailsSchema } from '@/lib/validation/order';
import { orderService } from '@/services/order.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission('orders:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const order = await orderService.getOrderById(id);
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    return NextResponse.json({ order });
  } catch (err) {
    return apiError(err, 500);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('orders:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const parsed = updateOrderDetailsSchema.parse(await request.json());
    const order = await orderService.updateDetails({
      orderId: id,
      adminNote: parsed.adminNote,
      trackingNumber: parsed.trackingNumber,
      actor: {
        id: auth.session.id,
        email: auth.session.email,
        ip: getClientIp(request),
      },
    });
    return NextResponse.json({ order });
  } catch (err) {
    return apiError(err, 400);
  }
}
