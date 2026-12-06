import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { contactSettingsPatchSchema } from '@/lib/validation/settings';
import { settingsRepo } from '@/repositories/settings.repo';
import { auditService } from '@/services/audit.service';
import { revalidateStorefront } from '@/services/revalidate.service';

export async function GET() {
  const auth = await requirePermission('settings:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const settings = await settingsRepo.get();
    return NextResponse.json({ settings });
  } catch (err) {
    return apiError(err, 500);
  }
}

export async function PATCH(request: NextRequest) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('settings:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const parsed = contactSettingsPatchSchema.parse(await request.json());
    const settings = await settingsRepo.update(parsed);
    await auditService.log({
      adminUserId: auth.session.id,
      adminEmail: auth.session.email,
      action: 'UPDATE',
      entityType: 'SiteSettings',
      entityId: 'default',
      summary: 'Updated site & contact settings',
      ipAddress: getClientIp(request),
    });
    revalidateStorefront();
    return NextResponse.json({ settings });
  } catch (err) {
    return apiError(err, 400);
  }
}
