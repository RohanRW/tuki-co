import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { processAndStoreImage, sanitizeFolderName } from '@/lib/storage/image-processor';
import { mediaRepo } from '@/repositories/media.repo';
import { auditService } from '@/services/audit.service';

export async function POST(request: NextRequest) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('media:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'File is required' }, { status: 400 });
    }
    const folder = sanitizeFolderName(String(formData.get('folder') ?? 'general'));
    const altText = String(formData.get('altText') ?? '').trim().slice(0, 200);

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const processed = await processAndStoreImage({
      buffer,
      originalName: file.name,
      mimeType: file.type,
      folder,
    });

    const asset = await mediaRepo.create({
      ...processed,
      altText: altText || file.name.replace(/\.[^.]+$/, ''),
      folder,
      uploadedById: auth.session.id,
    });

    await auditService.log({
      adminUserId: auth.session.id,
      adminEmail: auth.session.email,
      action: 'UPLOAD',
      entityType: 'MediaAsset',
      entityId: asset.id,
      summary: `Uploaded optimized image "${asset.fileName}" to ${folder}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    return apiError(err, 400);
  }
}
