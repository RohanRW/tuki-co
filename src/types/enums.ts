export const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ['CASH_ON_DELIVERY'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PRODUCT_GENDERS = ['BOY', 'GIRL', 'UNISEX'] as const;
export type ProductGender = (typeof PRODUCT_GENDERS)[number];

export const INVENTORY_MOVEMENT_TYPES = [
  'RESTOCK',
  'SALE',
  'RETURN',
  'ADJUSTMENT',
  'MANUAL',
] as const;
export type InventoryMovementType = (typeof INVENTORY_MOVEMENT_TYPES)[number];

export const BANNER_PLACEMENTS = [
  'HOMEPAGE_MID',
  'SHOP_TOP',
  'CATEGORY_TOP',
] as const;
export type BannerPlacement = (typeof BANNER_PLACEMENTS)[number];

export const HOMEPAGE_SECTION_KEYS = [
  'announcement',
  'hero',
  'categories',
  'new_arrivals',
  'promo_banner',
  'best_sellers',
  'brand_intro',
] as const;
export type HomepageSectionKey = (typeof HOMEPAGE_SECTION_KEYS)[number];

export const PERMISSIONS = [
  'overview:read',
  'orders:read',
  'orders:write',
  'products:read',
  'products:write',
  'categories:read',
  'categories:write',
  'inventory:read',
  'inventory:write',
  'customers:read',
  'customers:write',
  'content:read',
  'content:write',
  'media:read',
  'media:write',
  'delivery:read',
  'delivery:write',
  'reports:read',
  'settings:read',
  'settings:write',
  'users:read',
  'users:write',
  'audit:read',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const BANGLADESH_DISTRICTS = [
  'Dhaka',
  'Gazipur',
  'Narayanganj',
  'Savar',
  'Keraniganj',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
  'Cumilla',
  'Cox\'s Bazar',
  'Bogura',
  'Jessore',
  'Narsingdi',
  'Tangail',
  'Faridpur',
  'Munshiganj',
  'Manikganj',
  'Brahmanbaria',
  'Feni',
  'Noakhali',
  'Dinajpur',
  'Kushtia',
  'Pabna',
  'Sirajganj',
  'Jamalpur',
  'Kishoreganj',
] as const;
