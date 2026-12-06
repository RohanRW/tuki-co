import { NextResponse } from 'next/server';
import { apiError } from '@/lib/http';
import { shippingService } from '@/services/shipping.service';

export async function GET() {
  try {
    const zones = await shippingService.listZones(true);
    return NextResponse.json({ zones });
  } catch (err) {
    return apiError(err, 500);
  }
}
