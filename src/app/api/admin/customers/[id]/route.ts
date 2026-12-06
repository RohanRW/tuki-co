import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getClientIp, verifySameOrigin } from '@/lib/auth/csrf';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { customerRepo } from '@/repositories/customer.repo';
import { auditService } from '@/services/audit.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission('customers:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const customer = await customerRepo.findById(id);
    if (!customer) return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    return NextResponse.json({ customer });
  } catch (err) {
    return apiError(err, 500);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = verifySameOrigin(request);
  if (originErr) return originErr;

  const auth = await requirePermission('customers:write');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const { notes } = z.object({ notes: z.string().max(1000) }).parse(await request.json());
    const customer = await customerRepo.updateNotes(id, notes);
    await auditService.log({
      adminUserId: auth.session.id,
      adminEmail: auth.session.email,
      action: 'UPDATE',
      entityType: 'Customer',
      entityId: id,
      summary: `Updated internal notes for customer ${customer.fullName}`,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ customer });
  } catch (err) {
    return apiError(err, 400);
  }
}
