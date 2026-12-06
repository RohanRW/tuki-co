import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { auditRepo } from '@/repositories/audit.repo';

export async function GET(request: NextRequest) {
  const auth = await requirePermission('audit:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const entityType = request.nextUrl.searchParams.get('entityType') || undefined;
    const action = request.nextUrl.searchParams.get('action') || undefined;
    const page = Number(request.nextUrl.searchParams.get('page') ?? '1');
    const limit = Number(request.nextUrl.searchParams.get('limit') ?? '40');
    const data = await auditRepo.list({ entityType, action, page, limit });
    return NextResponse.json(data);
  } catch (err) {
    return apiError(err, 500);
  }
}
