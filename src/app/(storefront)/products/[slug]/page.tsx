import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductDetailView } from '@/features/products/product-detail-view';
import { settingsRepo } from '@/repositories/settings.repo';
import { productService } from '@/services/product.service';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await productService.getDetailBySlug(slug);
  if (!data) return { title: 'Product Not Found' };

  return {
    title: data.product.seoTitle || data.product.name,
    description: data.product.seoDescription || data.product.description.slice(0, 155),
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [data, settings] = await Promise.all([
    productService.getDetailBySlug(slug),
    settingsRepo.get(),
  ]);

  if (!data) {
    notFound();
  }

  return (
    <ProductDetailView
      product={data.product}
      relatedProducts={data.relatedProducts}
      defaultSizeGuide={settings.defaultSizeGuideContent}
      currencySymbol={settings.currencySymbol}
    />
  );
}
