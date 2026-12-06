import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { adminUserRepo } from '@/repositories/admin-user.repo';

export async function GET() {
  const auth = await requirePermission('users:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const roles = await adminUserRepo.listRoles();
    return NextResponse.json({ roles });
  } catch (err) {
    return apiError(err, 500);
  }
}
