import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { inventoryService } from '@/services/inventory.service';

export async function GET() {
  const auth = await requirePermission('inventory:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = await inventoryService.listOverview();
    return NextResponse.json(data);
  } catch (err) {
    return apiError(err, 500);
  }
}
