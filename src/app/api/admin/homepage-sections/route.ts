import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { contentService } from '@/services/content.service';

export async function GET() {
  const auth = await requirePermission('content:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const sections = await contentService.listAllSections();
    return NextResponse.json({ sections });
  } catch (err) {
    return apiError(err, 500);
  }
}
