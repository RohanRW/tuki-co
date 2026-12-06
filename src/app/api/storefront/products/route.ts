import { NextRequest, NextResponse } from 'next/server';
import { apiError } from '@/lib/http';
import { storefrontProductQuerySchema } from '@/lib/validation/product';
import { productService } from '@/services/product.service';

export async function GET(request: NextRequest) {
  try {
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = storefrontProductQuerySchema.parse(raw);
    const result = await productService.queryCatalog(parsed);
    return NextResponse.json(result);
  } catch (err) {
    return apiError(err, 400);
  }
}
