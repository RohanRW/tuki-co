import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { clearAdminSessionCookie, getAdminSession } from '@/lib/auth/session';
import { auditService } from '@/services/audit.service';

export async function POST(request: NextRequest) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const session = await getAdminSession();
  if (session) {
    await auditService.log({
      adminUserId: session.id,
      adminEmail: session.email,
      action: 'LOGOUT',
      entityType: 'AdminUser',
      entityId: session.id,
      summary: `Admin signed out: ${session.email}`,
      ipAddress: getClientIp(request),
    });
  }

  const response = NextResponse.json({ ok: true });
  clearAdminSessionCookie(response);
  return response;
}
