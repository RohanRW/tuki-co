import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { mediaRepo } from '@/repositories/media.repo';

export async function GET(request: NextRequest) {
  const auth = await requirePermission('media:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const folder = request.nextUrl.searchParams.get('folder') ?? 'all';
    const assets = await mediaRepo.list(folder);
    return NextResponse.json({ assets });
  } catch (err) {
    return apiError(err, 500);
  }
}
