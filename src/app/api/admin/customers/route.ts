import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { customerRepo } from '@/repositories/customer.repo';

export async function GET() {
  const auth = await requirePermission('customers:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const customers = await customerRepo.list();
    return NextResponse.json({ customers });
  } catch (err) {
    return apiError(err, 500);
  }
}
