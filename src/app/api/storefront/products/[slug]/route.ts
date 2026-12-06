import { NextRequest, NextResponse } from 'next/server';
import { apiError } from '@/lib/http';
import { productService } from '@/services/product.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const data = await productService.getDetailBySlug(slug);
    if (!data) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch (err) {
    return apiError(err, 500);
  }
}
