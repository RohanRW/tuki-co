import { notFound } from 'next/navigation';
import { ProductForm } from '@/features/admin/product-form';
import { productService } from '@/services/product.service';

export const dynamic = 'force-dynamic';

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await productService.getAdminById(id);
  if (!product) {
    notFound();
  }

  return <ProductForm initial={product} />;
}
