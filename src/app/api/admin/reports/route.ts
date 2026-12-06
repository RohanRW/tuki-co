import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { reportService } from '@/services/report.service';

export async function GET(request: NextRequest) {
  const auth = await requirePermission('reports:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const fromParam = request.nextUrl.searchParams.get('from');
    const toParam = request.nextUrl.searchParams.get('to');
    const from = fromParam ? new Date(fromParam) : undefined;
    const to = toParam ? new Date(`${toParam}T23:59:59.999Z`) : undefined;

    const report = await reportService.getAnalyticsReport(
      from && !Number.isNaN(from.getTime()) ? from : undefined,
      to && !Number.isNaN(to.getTime()) ? to : undefined
    );
    return NextResponse.json(report);
  } catch (err) {
    return apiError(err, 500);
  }
}
