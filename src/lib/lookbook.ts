/**
 * Homepage lookbook: each look is a front/back photo pair plus the three products worn in it.
 * Photos are produced by `pnpm db:import-products` (prisma/import-products.ts → /catalog/looks),
 * which also creates the products below. A product that is missing or unpublished is simply
 * left out of its look, and a look with no products left is skipped.
 */

/** `extra` marks the Tuki Plus add-ons shown under the looks. */
export type LookItemKind = 'outfit' | 'shoes' | 'bag' | 'extra';

export interface LookDefinition {
  id: string;
  code: string;
  title: string;
  tagline: string;
  /** Soft background tint behind the stage. */
  accent: string;
  /** Stronger shade of the same tint for small details. */
  accentInk: string;
  frontImage: string;
  backImage: string;
  items: { kind: LookItemKind; slug: string }[];
}

export const LOOKS: LookDefinition[] = [
  {
    id: 'a',
    code: 'A',
    title: 'Lace & Pearls',
    tagline: 'Frilled lace, pearl-trimmed denim and a kitty backpack for the first day back.',
    accent: '#F6E3E3',
    accentInk: '#C9787E',
    frontImage: '/catalog/looks/look-a-front.webp',
    backImage: '/catalog/looks/look-a-back.webp',
    items: [
      { kind: 'outfit', slug: 'look-a-lace-pearl-set' },
      { kind: 'shoes', slug: 'look-a-canvas-sandals' },
      { kind: 'bag', slug: 'look-a-kitty-backpack' },
    ],
  },
  {
    id: 'b',
    code: 'B',
    title: 'Garden Party',
    tagline: 'A peach floral peplum, cherry-stitched flares and leopard sneakers made for twirling.',
    accent: '#F8E6D9',
    accentInk: '#C98256',
    frontImage: '/catalog/looks/look-b-front.webp',
    backImage: '/catalog/looks/look-b-back.webp',
    items: [
      { kind: 'outfit', slug: 'look-b-floral-peplum-set' },
      { kind: 'shoes', slug: 'look-b-leopard-sneakers' },
      { kind: 'bag', slug: 'look-b-bunny-backpack' },
    ],
  },
  {
    id: 'c',
    code: 'C',
    title: 'Little Monochrome',
    tagline: 'Ink-dot florals, a crisp navy flare and a unicorn backpack with a splash of magic.',
    accent: '#E7E5F3',
    accentInk: '#6F6AA8',
    frontImage: '/catalog/looks/look-c-front.webp',
    backImage: '/catalog/looks/look-c-back.webp',
    items: [
      { kind: 'outfit', slug: 'look-c-monochrome-set' },
      { kind: 'shoes', slug: 'look-c-jewel-sandals' },
      { kind: 'bag', slug: 'look-c-unicorn-backpack' },
    ],
  },
  {
    id: 'd',
    code: 'D',
    title: 'Rainbow Fluff',
    tagline: 'Candy-pink blouse, a rainbow faux-fur hem and the sweetest elephant backpack.',
    accent: '#F3E4F0',
    accentInk: '#B06FA4',
    frontImage: '/catalog/looks/look-d-front.webp',
    backImage: '/catalog/looks/look-d-back.webp',
    items: [
      { kind: 'outfit', slug: 'look-d-rainbow-fur-set' },
      { kind: 'shoes', slug: 'look-d-floral-maryjanes' },
      { kind: 'bag', slug: 'look-d-elephant-backpack' },
    ],
  },
];

export const LOOK_ITEM_LABELS: Record<LookItemKind, string> = {
  outfit: 'The Outfit',
  shoes: 'The Shoes',
  bag: 'The Bag',
  extra: 'Tuki Plus',
};

/** How many Tuki Plus add-ons to show under the looks. */
export const TUKI_PLUS_LIMIT = 8;

export interface LookItemOption {
  variantId: string;
  label: string;
  unitPrice: number;
  available: boolean;
}

export interface LookItemDTO {
  kind: LookItemKind;
  productId: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  regularPrice: number;
  effectivePrice: number;
  inStock: boolean;
  defaultVariantId: string | null;
  /** Size / colour choices; empty when the product has a single option. */
  options: LookItemOption[];
}

export interface LookDTO extends Omit<LookDefinition, 'items'> {
  items: LookItemDTO[];
}
