import { NextResponse } from 'next/server';
import { apiError } from '@/lib/http';
import { settingsRepo } from '@/repositories/settings.repo';

export async function GET() {
  try {
    const settings = await settingsRepo.get();
    return NextResponse.json({ settings });
  } catch (err) {
    return apiError(err, 500);
  }
}
