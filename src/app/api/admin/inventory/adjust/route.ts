import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { adjustInventorySchema } from '@/lib/validation/inventory';
import { inventoryService } from '@/services/inventory.service';

export async function POST(request: NextRequest) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('inventory:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const parsed = adjustInventorySchema.parse(await request.json());
    const result = await inventoryService.adjustStock(parsed, {
      id: auth.session.id,
      email: auth.session.email,
      ip: getClientIp(request),
    });
    return NextResponse.json(result);
  } catch (err) {
    return apiError(err, 400);
  }
}
