import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { inventoryService } from '@/services/inventory.service';

export async function GET(request: NextRequest) {
  const auth = await requirePermission('inventory:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const limit = Number(request.nextUrl.searchParams.get('limit') ?? '100');
    const movements = await inventoryService.listMovements(Math.min(300, Math.max(10, limit)));
    return NextResponse.json({ movements });
  } catch (err) {
    return apiError(err, 500);
  }
}
