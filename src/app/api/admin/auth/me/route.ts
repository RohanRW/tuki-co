import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/session';

export async function GET() {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;
  return NextResponse.json({ user: auth.session });
}
