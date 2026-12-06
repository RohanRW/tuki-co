import { NextResponse } from 'next/server';
import { apiError } from '@/lib/http';
import { contentService } from '@/services/content.service';

export async function GET() {
  try {
    const payload = await contentService.getHomepagePayload();
    return NextResponse.json(payload);
  } catch (err) {
    return apiError(err, 500);
  }
}
