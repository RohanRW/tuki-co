import type {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Permission,
  ProductGender,
} from './enums';

export interface AdminSessionUser {
  id: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  roleSlug: string;
  permissions: Permission[];
}

export interface ProductVariantDTO {
  id: string;
  sku: string;
  size: string | null;
  colorName: string | null;
  colorHex: string | null;
  optionKey: string;
  stock: number;
  reservedStock: number;
  priceOverride: number | null;
  effectivePrice: number;
  isDefault: boolean;
  isActive: boolean;
}

export interface ProductImageDTO {
  id: string;
  url: string;
  altText: string;
  colorName: string | null;
  displayPosition: number;
  isPrimary: boolean;
}

export interface ProductCardDTO {
  id: string;
  productCode: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  regularPrice: number;
  salePrice: number | null;
  effectivePrice: number;
  gender: ProductGender;
  isNewArrival: boolean;
  isBestSeller: boolean;
  primaryImage: string | null;
  primaryAlt: string;
  totalStock: number;
  inStock: boolean;
  defaultVariantId: string | null;
  hasMultipleVariants: boolean;
}

export interface ProductDetailDTO extends ProductCardDTO {
  description: string;
  sizeGuide: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  parentCategoryName: string | null;
  parentCategorySlug: string | null;
  variants: ProductVariantDTO[];
  images: ProductImageDTO[];
  availableSizes: string[];
  availableColors: { name: string; hex: string | null }[];
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  description: string;
  imageUrl: string | null;
  displayPosition: number;
  isActive: boolean;
  showInNav: boolean;
  productCount?: number;
  children?: CategoryDTO[];
}

export interface CartItemDTO {
  id: string;
  productId: string;
  variantId: string;
  productCode: string;
  productName: string;
  productSlug: string;
  variantSku: string;
  size: string | null;
  colorName: string | null;
  colorHex: string | null;
  imageUrl: string | null;
  unitRegularPrice: number;
  unitPrice: number;
  quantity: number;
  maxAvailableStock: number;
  lineTotal: number;
}

export interface CartDTO {
  id: string;
  items: CartItemDTO[];
  itemCount: number;
  subtotalMinor: number;
  deliveryChargeMinor: number;
  totalMinor: number;
  shippingZoneId: string | null;
  shippingZoneName: string | null;
  city: string | null;
  freeShippingRemainingMinor: number | null;
}

export interface OrderDTO {
  id: string;
  orderReference: string;
  fullName: string;
  phone: string;
  whatsappNumber: string;
  whatsappSameAsPhone: boolean;
  address: string;
  city: string;
  email: string | null;
  note: string | null;
  shippingZoneName: string;
  subtotalMinor: number;
  deliveryChargeMinor: number;
  discountMinor: number;
  totalMinor: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  trackingNumber: string | null;
  createdAt: string;
  items: {
    id: string;
    productName: string;
    productCode: string;
    variantSku: string;
    size: string | null;
    colorName: string | null;
    colorHex: string | null;
    imageUrl: string | null;
    unitRegularPrice: number;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
  statusHistory: {
    id: string;
    previousStatus: string | null;
    newStatus: string;
    note: string;
    createdAt: string;
  }[];
}
