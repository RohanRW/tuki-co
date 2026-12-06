import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/session';
import { apiError } from '@/lib/http';
import { reportService } from '@/services/report.service';

export async function GET(request: NextRequest) {
  const auth = await requirePermission('reports:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const type = request.nextUrl.searchParams.get('type') ?? 'orders';
    const csv =
      type === 'inventory'
        ? await reportService.exportInventoryCsv()
        : await reportService.exportOrdersCsv();

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="tuki-${type}-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (err) {
    return apiError(err, 500);
  }
}
