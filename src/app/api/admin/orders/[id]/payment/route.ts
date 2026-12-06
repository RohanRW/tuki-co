import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { updateOrderPaymentSchema } from '@/lib/validation/order';
import { orderService } from '@/services/order.service';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('orders:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const parsed = updateOrderPaymentSchema.parse(await request.json());
    const order = await orderService.recordPaymentUpdate({
      orderId: id,
      status: parsed.status,
      reference: parsed.reference,
      note: parsed.note,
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
