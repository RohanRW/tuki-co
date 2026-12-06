import { Badge } from '@/components/ui/badge';

const ORDER_VARIANT_MAP: Record<
  string,
  'warning' | 'softTerracotta' | 'default' | 'success' | 'danger' | 'dark'
> = {
  PENDING: 'warning',
  CONFIRMED: 'softTerracotta',
  PROCESSING: 'default',
  SHIPPED: 'softTerracotta',
  DELIVERED: 'success',
  CANCELLED: 'danger',
  RETURNED: 'dark',
};

const PAYMENT_VARIANT_MAP: Record<string, 'warning' | 'success' | 'danger' | 'dark'> = {
  PENDING: 'warning',
  PAID: 'success',
  FAILED: 'danger',
  REFUNDED: 'dark',
};

export function OrderStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={ORDER_VARIANT_MAP[status] ?? 'default'}>
      {status}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={PAYMENT_VARIANT_MAP[status] ?? 'default'}>
      {status}
    </Badge>
  );
}

export function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) return <Badge variant="danger">Out of Stock</Badge>;
  if (stock <= 5) return <Badge variant="warning">Low ({stock})</Badge>;
  return <Badge variant="success">In Stock ({stock})</Badge>;
}
