import fs from 'node:fs/promises';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import sharp from 'sharp';
import { buildOptionKey } from '../src/lib/database/query-helpers';

/**
 * Catalog manifest for the studio photos in `all product/Product Catelog`.
 *
 * Re-runnable and safe for live data:
 * - Prices, stock, gender and names are only set when a product is first created.
 *   `renamedFrom` applies a one-time rename (plus gender/description fix) only while the
 *   product still carries the old imported name, so admin edits are never overwritten.
 * - Colour options become variants (sizes × colours) and every colour gets its own photo.
 * - Importer-owned photos (/catalog/...) are replaced; admin-uploaded photos are kept.
 * - RETIRED_SLUGS are deleted (order lines keep their own name/code snapshot).
 */

const SOURCE_DIR = path.resolve('all product', 'Product Catelog');
/** Lookbook photos live next to the catalog folder; manifest entries reference them as `Looks/<file>`. */
const PRODUCT_ROOT = path.resolve('all product');
const sourcePath = (file: string) =>
  file.includes('/') ? path.join(PRODUCT_ROOT, file) : path.join(SOURCE_DIR, file);
const OUTPUT_DIR = path.resolve('public', 'catalog', 'products');
const PUBLIC_PREFIX = '/catalog/products';

type Gender = 'BOY' | 'GIRL' | 'UNISEX';
type Group = 'dress' | 'bag' | 'toy' | 'shoe';

interface Colour {
  name: string;
  hex: string;
  images: string[];
}

interface CatalogItem {
  slug: string;
  name: string;
  group: Group;
  price: number; // BDT, used on create only
  gender: Gender;
  /** One-time rename from the previous import's name (also applies `gender`). */
  renamedFrom?: string;
  sizes?: string[];
  /** For single-colour products. */
  images?: string[];
  colours?: Colour[];
}

const GROUPS: Record<Group, { category: string; label: string; parent: string; stock: number }> = {
  dress: { category: 'clothing-sets', label: 'Clothing Sets', parent: 'tuki-wear', stock: 8 },
  bag: { category: 'school-bags', label: 'School Bags', parent: 'tuki-wear', stock: 10 },
  toy: { category: 'toys-games', label: 'Toys & Games', parent: 'tuki-play', stock: 20 },
  shoe: { category: 'kids-shoes', label: 'Kids Shoes', parent: 'tuki-feet', stock: 8 },
};

const KID_SIZES = ['2–3Y', '4–5Y', '6–7Y'];
const SMALL_SHOES = ['EU 23', 'EU 24', 'EU 25'];
const LARGE_SHOES = ['EU 26', 'EU 28', 'EU 30'];

const CATALOG: CatalogItem[] = [
  // ---------- Tuki Wear · Clothing Sets ----------
  { slug: 'tuki-wear-dress-01', group: 'dress', price: 1490, gender: 'GIRL', sizes: KID_SIZES, images: ['dress_1.jpeg'],
    name: 'Cream Ruffle Blouse & Jeans Set' },
  { slug: 'tuki-wear-dress-02', group: 'dress', price: 1590, gender: 'GIRL', sizes: KID_SIZES, images: ['dress_2.jpeg'],
    name: 'Tulle Ruffle Top & Ribbed Flare Trousers Set', renamedFrom: 'Pink Bow Blouse & White Trousers Set' },
  { slug: 'tuki-wear-dress-03', group: 'dress', price: 1690, gender: 'GIRL', sizes: KID_SIZES, images: ['dress_3.jpeg'],
    name: 'Denim Cami Top & Wide-Leg Jeans Set', renamedFrom: 'Denim Bow Top & Shorts Set' },
  { slug: 'tuki-wear-dress-04', group: 'dress', price: 1790, gender: 'GIRL', sizes: KID_SIZES, images: ['dress_4.jpeg'],
    name: 'Pastel Floral Blouse & Tulle-Hem Jeans Set', renamedFrom: 'Pastel Floral Blouse & Denim Shorts Set' },
  { slug: 'tuki-wear-dress-05', group: 'dress', price: 1490, gender: 'GIRL', sizes: KID_SIZES, images: ['dress_5.jpeg'],
    name: 'Embroidered Collar Blouse & Flare Jeans Set', renamedFrom: 'White Ruffle Blouse & Denim Shorts Set' },
  { slug: 'tuki-wear-dress-07', group: 'dress', price: 1690, gender: 'GIRL', sizes: KID_SIZES, images: ['dress_6.jpeg'],
    name: 'White Ruffle Top & Blue Wide-Leg Trousers Set' },
  { slug: 'tuki-wear-dress-08', group: 'dress', price: 1790, gender: 'GIRL', sizes: KID_SIZES, images: ['dress_7.jpeg'],
    name: 'Cherry Print Collar Top & Flare Jeans Set', renamedFrom: 'Pink Collar Floral Top & Jeans Set' },
  // dress_10.jpeg is a byte-identical duplicate of dress_8.jpeg, so it is not used.
  { slug: 'tuki-wear-dress-09', group: 'dress', price: 1490, gender: 'GIRL', sizes: KID_SIZES, images: ['dress_8.jpeg'],
    name: 'Polka Dot Blouse, Flower Vest & Shorts Set', renamedFrom: 'Polka Dot Blouse & Black Bow Vest Set' },
  { slug: 'tuki-wear-dress-10', group: 'dress', price: 1590, gender: 'GIRL', sizes: KID_SIZES, images: ['dress_9.jpeg'],
    name: 'Floral Top & Coral Trousers Set' },

  // ---------- Tuki Wear · School Bags ----------
  { slug: 'tuki-wear-bag-06', group: 'bag', price: 1090, gender: 'GIRL',
    name: 'Unicorn Print School Backpack', renamedFrom: 'Printed School Backpack Collection 06',
    colours: [
      { name: 'Lavender', hex: '#B9A6E8', images: ['bag_1.jpeg'] },
      { name: 'Pink', hex: '#F4B6CF', images: ['bag_2.jpeg'] },
      { name: 'Sky Blue', hex: '#A9D6F2', images: ['bag_3.jpeg'] },
    ] },
  { slug: 'tuki-wear-bag-07', group: 'bag', price: 1190, gender: 'GIRL',
    name: 'Bunny Charm School Backpack', renamedFrom: 'Printed School Backpack Collection 07',
    colours: [
      { name: 'Navy', hex: '#26315E', images: ['bag_10.jpeg'] },
      { name: 'Pink', hex: '#F3B3BE', images: ['bag_11.jpeg'] },
    ] },
  { slug: 'tuki-wear-bag-08', group: 'bag', price: 1290, gender: 'BOY', images: ['bag_4.jpeg'],
    name: 'Character Patch School Backpack' },
  { slug: 'tuki-wear-bag-09', group: 'bag', price: 990, gender: 'UNISEX',
    name: 'Classic Multi-Pocket School Backpack',
    colours: [
      { name: 'White', hex: '#F2F2EF', images: ['bag_5.jpeg'] },
      { name: 'Sky Blue', hex: '#BFD9EA', images: ['bag_6.jpeg'] },
      { name: 'Lavender', hex: '#C9BEDD', images: ['bag_7.jpeg'] },
      { name: 'Maroon', hex: '#7A1F2B', images: ['bag_8.jpeg'] },
      { name: 'Black', hex: '#1F1F22', images: ['bag_9.jpeg'] },
    ] },
  { slug: 'tuki-wear-bag-10', group: 'bag', price: 1090, gender: 'BOY',
    name: 'Character Window School Backpack', renamedFrom: 'Colour Block School Backpack',
    colours: [
      { name: 'Teal', hex: '#1F8A85', images: ['bag_12.jpeg'] },
      { name: 'Navy Red', hex: '#C8303A', images: ['bag_13.jpeg'] },
    ] },
  { slug: 'tuki-wear-bag-11', group: 'bag', price: 1190, gender: 'GIRL',
    name: 'Pastel Buckle School Backpack',
    colours: [
      { name: 'Coral Mint', hex: '#F59A8A', images: ['bag_14.jpeg'] },
      { name: 'Lavender', hex: '#A99BEB', images: ['bag_16.jpeg'] },
    ] },

  // ---------- Tuki Play · Toys & Games ----------
  { slug: 'tuki-play-toys-01', group: 'toy', price: 990, gender: 'UNISEX', images: ['toy_1.jpeg'], name: 'Tabletop Football Game' },
  { slug: 'tuki-play-toys-03', group: 'toy', price: 890, gender: 'UNISEX', images: ['toy_2.jpeg'],
    name: 'Shut the Box Dice Game', renamedFrom: 'Domino Train Set' },
  { slug: 'tuki-play-toys-04', group: 'toy', price: 1290, gender: 'UNISEX', images: ['toy_3.jpeg'], name: 'Magnetic Building Sticks Set' },
  { slug: 'tuki-play-toys-05', group: 'toy', price: 790, gender: 'UNISEX', images: ['toy_4.jpeg'], name: 'Inflatable Boxing Toy' },
  { slug: 'tuki-play-toys-06', group: 'toy', price: 690, gender: 'UNISEX', images: ['toy_5.jpeg'], name: 'Colour Sorting Activity Board' },
  { slug: 'tuki-play-toys-07', group: 'toy', price: 1190, gender: 'UNISEX', images: ['toy_6.jpeg'], name: 'Learning Laptop Toy' },
  { slug: 'tuki-play-toys-08', group: 'toy', price: 790, gender: 'UNISEX', images: ['toy_7.jpeg'], name: 'Dancing Cactus Toy' },
  { slug: 'tuki-play-toys-09', group: 'toy', price: 990, gender: 'UNISEX', images: ['toy_8.jpeg'], name: 'Alphabet & Number Activity Board' },

  // ---------- Tuki Feet · Kids Shoes ----------
  { slug: 'tuki-feet-shoes-01', group: 'shoe', price: 1190, gender: 'GIRL', sizes: SMALL_SHOES,
    name: 'Everyday Mesh Kids Sneakers', renamedFrom: 'Bow Detail Kids Shoes',
    colours: [
      { name: 'Pink', hex: '#EBC3C8', images: ['shoe_1.jpeg'] },
      { name: 'Grey', hex: '#C9CACC', images: ['shoe_2.jpeg'] },
      { name: 'White', hex: '#F4F2EE', images: ['shoe_3.jpeg'] },
    ] },
  { slug: 'tuki-feet-shoes-02', group: 'shoe', price: 1290, gender: 'UNISEX', sizes: LARGE_SHOES,
    name: 'Leopard & Cream Kids Shoes',
    colours: [
      { name: 'Brown Leopard', hex: '#8A5A3B', images: ['shoe_4.jpeg'] },
      { name: 'Cream', hex: '#EFE6D6', images: ['shoe_5.jpeg'] },
      { name: 'Snow Leopard', hex: '#B9B1A6', images: ['shoe_6.jpeg'] },
    ] },
  { slug: 'tuki-feet-shoes-03', group: 'shoe', price: 1390, gender: 'UNISEX', sizes: LARGE_SHOES,
    name: 'Striped Runner Kids Sneakers', renamedFrom: 'Strap Detail Kids Sneakers',
    colours: [
      { name: 'Black', hex: '#1F1F22', images: ['shoe_7.jpeg'] },
      { name: 'Brown', hex: '#8B7560', images: ['shoe_8.jpeg'] },
    ] },

  // ---------- Homepage lookbook (photos in `all product/Looks`; see src/lib/lookbook.ts) ----------
  { slug: 'look-a-lace-pearl-set', group: 'dress', price: 1890, gender: 'GIRL', sizes: KID_SIZES, images: ['Looks/A-D.jpg'],
    name: 'Lace Ruffle Blouse & Pearl Bow Flare Jeans Set' },
  { slug: 'look-a-canvas-sandals', group: 'shoe', price: 1290, gender: 'UNISEX', sizes: SMALL_SHOES, images: ['Looks/A-F.jpeg'],
    name: 'Cream Canvas Closed-Toe Sandals' },
  { slug: 'look-a-kitty-backpack', group: 'bag', price: 1390, gender: 'GIRL', images: ['Looks/A-B.jpeg'],
    name: 'Kitty Gingham School Backpack' },

  { slug: 'look-b-floral-peplum-set', group: 'dress', price: 1990, gender: 'GIRL', sizes: KID_SIZES, images: ['Looks/B-D.jpg'],
    name: 'Floral Ruffle Peplum Top & Cherry Flare Jeans Set' },
  { slug: 'look-b-leopard-sneakers', group: 'shoe', price: 1490, gender: 'UNISEX', sizes: SMALL_SHOES, images: ['Looks/B-F.jpeg'],
    name: 'Leopard Print Strap Sneakers' },
  { slug: 'look-b-bunny-backpack', group: 'bag', price: 1290, gender: 'GIRL', images: ['Looks/B-B.jpeg'],
    name: 'Bunny Pom-Pom Mini Backpack' },

  { slug: 'look-c-monochrome-set', group: 'dress', price: 1890, gender: 'GIRL', sizes: KID_SIZES, images: ['Looks/C-D.jpg'],
    name: 'Ditsy Floral Bib Top & Navy Split-Hem Trousers Set' },
  { slug: 'look-c-jewel-sandals', group: 'shoe', price: 1190, gender: 'GIRL', sizes: SMALL_SHOES, images: ['Looks/C-F.jpeg'],
    name: 'Jewelled Flower Strap Sandals' },
  { slug: 'look-c-unicorn-backpack', group: 'bag', price: 1590, gender: 'GIRL', images: ['Looks/C-B.jpeg'],
    name: 'Magical Unicorn School Backpack' },

  { slug: 'look-d-rainbow-fur-set', group: 'dress', price: 2190, gender: 'GIRL', sizes: KID_SIZES, images: ['Looks/D-D.jpg'],
    name: 'Rainbow Faux-Fur Blouse & Ruffle Flare Jeans Set' },
  { slug: 'look-d-floral-maryjanes', group: 'shoe', price: 1390, gender: 'GIRL', sizes: SMALL_SHOES, images: ['Looks/D-F.jpeg'],
    name: 'Floral Print Bow Mary Jane Flats' },
  { slug: 'look-d-elephant-backpack', group: 'bag', price: 1590, gender: 'GIRL', images: ['Looks/D-B.jpeg'],
    name: 'Baby Elephant School Backpack' },
];

/** Products removed from the catalog because they have no studio photo. */
const RETIRED_SLUGS = [
  'tuki-wear-dress-06', 'tuki-wear-dress-11', 'tuki-wear-dress-12', 'tuki-wear-dress-13',
  'tuki-wear-dress-14', 'tuki-wear-dress-15',
  'tuki-wear-bag-01', 'tuki-wear-bag-05', 'tuki-wear-bag-12', 'tuki-wear-bag-13',
  'tuki-play-toys-02',
];

const ROOT_CATEGORIES = [
  { slug: 'tuki-wear', name: 'Tuki Wear', description: 'Clothing sets and school bags.', cover: 'tuki main (2).jpeg' },
  { slug: 'tuki-play', name: 'Tuki Play', description: 'Toys, games and playful activities.', cover: 'tuki main (3).jpeg' },
  { slug: 'tuki-feet', name: 'Tuki Feet', description: 'Shoes for little feet.', cover: 'tuki main (1).jpeg' },
];
const SUB_COVERS: Record<string, string> = {
  'clothing-sets': 'dress_1.jpeg',
  'school-bags': 'bag_1.jpeg',
  'toys-games': 'toy_1.jpeg',
  'kids-shoes': 'shoe_1.jpeg',
};

const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const collectionName = (group: Group) => GROUPS[group].parent.replace('tuki-', 'Tuki ').replace(/ ./, (c) => c.toUpperCase());
const descriptionFor = (item: CatalogItem) =>
  `${item.name} from the ${collectionName(item.group)} collection. See the product photo for the design and select from the available options.`;

/** Converts a source photo to an optimized square WebP once and returns its public URL. */
const processed = new Map<string, string>();
async function processImage(file: string): Promise<string> {
  const cached = processed.get(file);
  if (cached) return cached;
  const outName = `${slugify(file.replace(/\.[^.]+$/, ''))}.webp`;
  await sharp(sourcePath(file))
    .rotate()
    .flatten({ background: '#ffffff' })
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 86 })
    .toFile(path.join(OUTPUT_DIR, outName));
  const url = `${PUBLIC_PREFIX}/${outName}`;
  processed.set(file, url);
  return url;
}

/** Old starter covers from prisma/seed.ts — the studio photos replace them. */
const SEED_COVER_URLS = new Set([
  '/api/media/categories/cat-wear.webp',
  '/api/media/categories/cat-play.webp',
  '/api/media/categories/cat-feet.webp',
]);
const isImporterUrl = (url: string | null) => !url || url.startsWith('/catalog/') || SEED_COVER_URLS.has(url);

export async function importProducts(prisma: PrismaClient) {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  // 1. Optimize every photo up front (outside the DB transaction).
  const photoUrls = new Map<string, string>();
  const allFiles = new Set<string>([
    ...CATALOG.flatMap((i) => [...(i.images ?? []), ...(i.colours ?? []).flatMap((c) => c.images)]),
    ...ROOT_CATEGORIES.map((c) => c.cover),
    ...Object.values(SUB_COVERS),
  ]);
  for (const file of allFiles) photoUrls.set(file, await processImage(file));
  const urlOf = (file: string) => photoUrls.get(file)!;

  const summary = { created: 0, updated: 0, renamed: [] as string[], deleted: 0, variantsAdded: 0 };

  await prisma.$transaction(
    async (tx) => {
      // 2. Categories (create if missing; only replace importer-owned cover images).
      const categoryIds = new Map<string, string>();
      for (const [index, root] of ROOT_CATEGORIES.entries()) {
        const existing = await tx.category.findUnique({ where: { slug: root.slug } });
        const imageUrl = isImporterUrl(existing?.imageUrl ?? null) ? urlOf(root.cover) : existing!.imageUrl;
        const category = existing
          ? await tx.category.update({ where: { id: existing.id }, data: { imageUrl, isActive: true } })
          : await tx.category.create({
              data: { slug: root.slug, name: root.name, description: root.description, imageUrl,
                parentId: null, isActive: true, showInNav: true, displayPosition: index + 1 },
            });
        categoryIds.set(root.slug, category.id);
      }
      for (const group of Object.values(GROUPS)) {
        const existing = await tx.category.findUnique({ where: { slug: group.category } });
        const imageUrl = isImporterUrl(existing?.imageUrl ?? null) ? urlOf(SUB_COVERS[group.category]!) : existing!.imageUrl;
        const category = existing
          ? await tx.category.update({
              where: { id: existing.id },
              data: { imageUrl, isActive: true, parentId: categoryIds.get(group.parent)! },
            })
          : await tx.category.create({
              data: { slug: group.category, name: group.label, imageUrl, isActive: true, showInNav: true,
                parentId: categoryIds.get(group.parent)! },
            });
        categoryIds.set(group.category, category.id);
      }

      // 3. Remove retired products (cascades variants, images, stock history and cart lines;
      //    order lines keep their product name/code snapshot).
      const removed = await tx.product.deleteMany({ where: { slug: { in: RETIRED_SLUGS } } });
      summary.deleted = removed.count;

      // 4. Upsert catalog products.
      for (const item of CATALOG) {
        const group = GROUPS[item.group];
        const categoryId = categoryIds.get(group.category)!;
        const baseSku = item.slug.toUpperCase();

        let product = await tx.product.findUnique({ where: { slug: item.slug }, include: { variants: true } });
        if (!product) {
          product = await tx.product.create({
            data: {
              slug: item.slug, productCode: baseSku, name: item.name, description: descriptionFor(item),
              categoryId, regularPrice: item.price * 100, gender: item.gender,
              isPublished: true, isNewArrival: true,
            },
            include: { variants: true },
          });
          summary.created += 1;
        } else {
          const rename = item.renamedFrom && product.name === item.renamedFrom;
          await tx.product.update({
            where: { id: product.id },
            data: {
              categoryId,
              isPublished: true,
              ...(rename
                ? {
                    name: item.name,
                    gender: item.gender,
                    description: product.description.includes(item.renamedFrom!)
                      ? product.description.replace(item.renamedFrom!, item.name)
                      : product.description,
                  }
                : {}),
            },
          });
          if (rename) summary.renamed.push(`${item.renamedFrom} → ${item.name}`);
          summary.updated += 1;
        }

        // 4a. Photos: replace importer-owned photos, keep any admin uploads after them.
        await tx.productImage.deleteMany({ where: { productId: product.id, url: { startsWith: '/catalog/' } } });
        const keptUploads = await tx.productImage.findMany({ where: { productId: product.id }, orderBy: { displayPosition: 'asc' } });
        const photos = item.colours
          ? item.colours.flatMap((c) => c.images.map((file) => ({ file, colorName: c.name as string | null })))
          : (item.images ?? []).map((file) => ({ file, colorName: null as string | null }));
        for (const [position, photo] of photos.entries()) {
          await tx.productImage.create({
            data: {
              productId: product.id, url: urlOf(photo.file), altText: photo.colorName ? `${item.name} – ${photo.colorName}` : item.name,
              colorName: photo.colorName, displayPosition: position, isPrimary: position === 0,
            },
          });
        }
        for (const [offset, upload] of keptUploads.entries()) {
          await tx.productImage.update({
            where: { id: upload.id },
            data: { displayPosition: photos.length + offset, isPrimary: false },
          });
        }

        // 4b. Variants: every size × colour combination.
        const sizes: (string | null)[] = item.sizes?.length ? item.sizes : [null];
        const colours: (Colour | null)[] = item.colours?.length ? item.colours : [null];
        const wanted = new Set<string>();
        let first = true;
        for (const colour of colours) {
          for (const size of sizes) {
            const optionKey = buildOptionKey(size, colour?.name ?? null);
            wanted.add(optionKey);
            const exact = product.variants.find((v) => v.optionKey === optionKey);
            // A pre-colour variant with the same size becomes the first colour, keeping its stock & history.
            const legacy = !exact && first === true && colour
              ? product.variants.find((v) => !v.colorName && (v.size ?? null) === size)
              : undefined;
            const target = exact ?? legacy;
            if (target) {
              await tx.productVariant.update({
                where: { id: target.id },
                data: { optionKey, colorName: colour?.name ?? null, colorHex: colour?.hex ?? null, isActive: true },
              });
              continue;
            }
            const skuParts = [baseSku, size && slugify(size).toUpperCase(), colour && slugify(colour.name).toUpperCase()].filter(Boolean);
            const sku = skuParts.join('-');
            const variant = await tx.productVariant.create({
              data: {
                productId: product.id, sku, optionKey, size, colorName: colour?.name ?? null, colorHex: colour?.hex ?? null,
                stock: group.stock, isActive: true, isDefault: product.variants.length === 0 && wanted.size === 1,
              },
            });
            await tx.inventoryMovement.create({
              data: {
                variantId: variant.id, delta: group.stock, previousStock: 0, newStock: group.stock, type: 'RESTOCK',
                reason: 'Catalog photo import: new colour/size option', referenceType: 'SEED', referenceId: product.id,
              },
            });
            summary.variantsAdded += 1;
          }
          first = false;
        }
        // Options that no longer exist are deactivated (not deleted, so carts/orders stay valid).
        await tx.productVariant.updateMany({
          where: { productId: product.id, optionKey: { notIn: Array.from(wanted) } },
          data: { isActive: false },
        });
      }

      // 5. Anything else is hidden from the storefront (not deleted).
      await tx.product.updateMany({
        where: { slug: { notIn: CATALOG.map((i) => i.slug) } },
        data: { isPublished: false, isNewArrival: false, isBestSeller: false },
      });

      // Hide sub-collections that no longer contain visible products.
      await tx.category.updateMany({
        where: {
          parentId: { in: ROOT_CATEGORIES.map((root) => categoryIds.get(root.slug)!) },
          slug: { notIn: Object.values(GROUPS).map((g) => g.category) },
          products: { none: { isPublished: true } },
        },
        data: { isActive: false, showInNav: false },
      });
    },
    { timeout: 60000 }
  );

  await importSiteImages(prisma);
  await importLookPhotos();

  const counts = (Object.keys(GROUPS) as Group[]).map((g) => `${GROUPS[g].label}: ${CATALOG.filter((i) => i.group === g).length}`);
  console.log(`Catalog import complete — ${CATALOG.length} products (${counts.join(', ')}).`);
  console.log(`Created ${summary.created}, updated ${summary.updated}, deleted ${summary.deleted}, new variants ${summary.variantsAdded}.`);
  if (summary.renamed.length) console.log(`Renamed:\n  ${summary.renamed.join('\n  ')}`);
}

/* ------------------------------------------------------------------------------------------------
 * Site imagery: hero slides, promotion banner and the About / brand-story photo.
 * A slot is only filled when it is empty, importer-owned, an old seed image, or points at a file
 * that no longer exists — so anything an admin uploads later is kept.
 * ---------------------------------------------------------------------------------------------- */

const SITE_DIR = path.resolve('public', 'catalog', 'site');
const SITE_PREFIX = '/catalog/site';

const LEGACY_SITE_URLS = new Set([
  '/api/media/hero/hero-1.webp',
  '/api/media/hero/hero-2.webp',
  '/api/media/hero/hero-3.webp',
  '/api/media/promotions/promo-banner.webp',
  '/api/media/editorial/brand-story.webp',
  '/api/media/categories/cat-play.webp',
]);

/** Slides by display position. Copy is only rewritten while the slide still has its old seed title. */
const HERO_SLIDES = [
  { position: 1, file: 'Tuki and co.jpeg' },
  {
    position: 2,
    file: 'Tuki Wear.jpeg',
    seedTitle: 'Crafted in Gentle Natural Fibres',
    copy: {
      title: 'Everyday Wear, Made to Move',
      subtitle: 'Soft dresses, cosy sets and school bags for little adventures.',
      ctaLabel: 'EXPLORE TUKI WEAR',
      ctaHref: '/category/tuki-wear',
    },
  },
  {
    position: 3,
    file: 'Tuki Feet.jpeg',
    seedTitle: 'Heirloom Wooden Playthings',
    copy: {
      title: 'Little Feet, Big Adventures',
      subtitle: 'Comfortable, supportive shoes for running, jumping and exploring.',
      ctaLabel: 'EXPLORE TUKI FEET',
      ctaHref: '/category/tuki-feet',
    },
  },
];
const PROMO_FILE = 'promotion banner.jpeg';
const ABOUT_FILE = 'about us.jpeg';

async function processSiteImage(file: string): Promise<string> {
  const outName = `${slugify(file.replace(/\.[^.]+$/, ''))}.webp`;
  await sharp(path.join(SOURCE_DIR, file))
    .rotate()
    .resize({ width: 2400, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(path.join(SITE_DIR, outName));
  return `${SITE_PREFIX}/${outName}`;
}

async function localFileExists(url: string): Promise<boolean> {
  const rel = url.startsWith('/api/media/') ? path.join('uploads', url.slice('/api/media/'.length)) : url.slice(1);
  return fs.access(path.resolve('public', rel)).then(() => true, () => false);
}

async function isReplaceable(url: string | null | undefined): Promise<boolean> {
  if (!url || url.startsWith('/catalog/') || LEGACY_SITE_URLS.has(url)) return true;
  if (/^https?:\/\//.test(url)) return false;
  return !(await localFileExists(url));
}

export async function importSiteImages(prisma: PrismaClient) {
  await fs.mkdir(SITE_DIR, { recursive: true });
  const urls = new Map<string, string>();
  for (const file of [...HERO_SLIDES.map((s) => s.file), PROMO_FILE, ABOUT_FILE]) {
    urls.set(file, await processSiteImage(file));
  }
  const urlOf = (file: string) => urls.get(file)!;
  const changed: string[] = [];

  for (const slide of HERO_SLIDES) {
    const existing = await prisma.heroSlide.findFirst({ where: { displayPosition: slide.position } });
    if (!existing || !(await isReplaceable(existing.imageUrl))) continue;
    const copy = slide.copy && existing.title === slide.seedTitle ? slide.copy : {};
    await prisma.heroSlide.update({
      where: { id: existing.id },
      data: { imageUrl: urlOf(slide.file), mobileImageUrl: null, ...copy },
    });
    changed.push(`hero slide ${slide.position}`);
  }

  for (const banner of await prisma.promotionalBanner.findMany()) {
    if (!(await isReplaceable(banner.imageUrl))) continue;
    await prisma.promotionalBanner.update({ where: { id: banner.id }, data: { imageUrl: urlOf(PROMO_FILE) } });
    changed.push(`banner "${banner.title}"`);
  }

  const settings = await prisma.siteSettings.findFirst();
  if (settings && (await isReplaceable(settings.brandStoryImageUrl))) {
    await prisma.siteSettings.update({ where: { id: settings.id }, data: { brandStoryImageUrl: urlOf(ABOUT_FILE) } });
    changed.push('brand story image');
  }
  const brandIntro = await prisma.homepageSection.findFirst({ where: { key: 'brand_intro' } });
  if (brandIntro && (await isReplaceable(brandIntro.imageUrl))) {
    await prisma.homepageSection.update({ where: { id: brandIntro.id }, data: { imageUrl: urlOf(ABOUT_FILE) } });
    changed.push('homepage brand intro');
  }

  console.log(changed.length ? `Site images updated: ${changed.join(', ')}.` : 'Site images: nothing to replace.');
}

/* ------------------------------------------------------------------------------------------------
 * Lookbook photos: the front (`A1.png`) and back (`A2.png`) of each look on the homepage hero.
 * They are page imagery, not product photos, so they are only resized to WebP here; the looks
 * themselves are listed in src/lib/lookbook.ts.
 * ---------------------------------------------------------------------------------------------- */

const LOOK_SOURCE_DIR = path.resolve('all product', 'Looks');
const LOOK_OUTPUT_DIR = path.resolve('public', 'catalog', 'looks');
const LOOK_IDS = ['a', 'b', 'c', 'd'];

export async function importLookPhotos() {
  await fs.mkdir(LOOK_OUTPUT_DIR, { recursive: true });
  for (const id of LOOK_IDS) {
    for (const [side, suffix] of [['front', '1'], ['back', '2']] as const) {
      await sharp(path.join(LOOK_SOURCE_DIR, `${id.toUpperCase()}${suffix}.png`))
        .rotate()
        .resize({ width: 1200, height: 1600, fit: 'cover', position: 'top', withoutEnlargement: true })
        .webp({ quality: 84 })
        .toFile(path.join(LOOK_OUTPUT_DIR, `look-${id}-${side}.webp`));
    }
  }
  console.log(`Lookbook photos: ${LOOK_IDS.length * 2} written to /catalog/looks.`);
}
