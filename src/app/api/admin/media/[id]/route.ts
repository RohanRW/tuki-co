import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { getStorageAdapter } from '@/lib/storage';
import { mediaRepo } from '@/repositories/media.repo';
import { auditService } from '@/services/audit.service';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('media:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const { altText } = z.object({ altText: z.string().trim().max(200) }).parse(await request.json());
    const asset = await mediaRepo.updateAlt(id, altText);
    return NextResponse.json({ asset });
  } catch (err) {
    return apiError(err, 400);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('media:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const existing = await mediaRepo.findById(id);
    if (!existing) return NextResponse.json({ error: 'Media asset not found' }, { status: 404 });

    if (existing.folder === 'brand') {
      return NextResponse.json(
        { error: 'Brand logos are protected system assets and cannot be deleted here.' },
        { status: 400 }
      );
    }

    const storage = getStorageAdapter();
    await storage.delete(existing.storageKey).catch(() => {});
    if (existing.mediumUrl?.startsWith('/api/media/')) {
      await storage.delete(existing.mediumUrl.replace('/api/media/', '')).catch(() => {});
    }
    if (existing.thumbnailUrl?.startsWith('/api/media/')) {
      await storage.delete(existing.thumbnailUrl.replace('/api/media/', '')).catch(() => {});
    }

    await mediaRepo.remove(id);
    await auditService.log({
      adminUserId: auth.session.id,
      adminEmail: auth.session.email,
      action: 'DELETE',
      entityType: 'MediaAsset',
      entityId: id,
      summary: `Deleted media asset "${existing.fileName}"`,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, 400);
  }
}
