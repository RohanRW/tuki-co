import { NextResponse } from 'next/server';
import { apiError } from '@/lib/http';
import { categoryService } from '@/services/category.service';

export async function GET() {
  try {
    const categories = await categoryService.listTree(false);
    return NextResponse.json({ categories });
  } catch (err) {
    return apiError(err, 500);
  }
}
