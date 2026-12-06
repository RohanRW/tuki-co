import fs from 'node:fs/promises';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import sharp from 'sharp';
import { importProducts } from './import-products';
import { hashPassword } from '../src/lib/auth/password';
import { bdtToMinor } from '../src/lib/database/money';
import { buildOptionKey } from '../src/lib/database/query-helpers';
import { BANGLADESH_DISTRICTS, PERMISSIONS } from '../src/types/enums';

const prisma = new PrismaClient();

async function ensureUploadFromSeed(
  seedFileName: string,
  folder: string,
  altText: string,
  adminUserId: string
): Promise<string> {
  const srcPath = path.resolve(process.cwd(), 'prisma', 'seed-assets', seedFileName);
  const baseSlug = seedFileName.replace(/\.[^.]+$/, '');
  const storageKey = `${folder}/${baseSlug}.webp`;

  const existing = await prisma.mediaAsset.findUnique({ where: { storageKey } });
  if (existing) {
    return existing.url;
  }

  const buffer = await fs.readFile(srcPath);
  const outDir = path.resolve(process.cwd(), 'public', 'uploads', folder);
  await fs.mkdir(outDir, { recursive: true });

  const largeBuf = await sharp(buffer)
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 86 })
    .toBuffer();
  const mediumBuf = await sharp(buffer)
    .rotate()
    .resize({ width: 800, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
  const thumbBuf = await sharp(buffer)
    .rotate()
    .resize({ width: 400, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();

  const meta = await sharp(largeBuf).metadata();

  await Promise.all([
    fs.writeFile(path.join(outDir, `${baseSlug}.webp`), largeBuf),
    fs.writeFile(path.join(outDir, `${baseSlug}-md.webp`), mediumBuf),
    fs.writeFile(path.join(outDir, `${baseSlug}-sm.webp`), thumbBuf),
  ]);

  const url = `/api/media/${storageKey}`;
  await prisma.mediaAsset.create({
    data: {
      fileName: `${baseSlug}.webp`,
      originalName: seedFileName,
      storageKey,
      provider: 'local',
      url,
      mediumUrl: `/api/media/${folder}/${baseSlug}-md.webp`,
      thumbnailUrl: `/api/media/${folder}/${baseSlug}-sm.webp`,
      mimeType: 'image/webp',
      sizeBytes: largeBuf.byteLength,
      width: meta.width ?? null,
      height: meta.height ?? null,
      altText,
      folder,
      uploadedById: adminUserId,
    },
  });

  return url;
}

async function registerBrandLogoAsset(
  fileName: string,
  altText: string,
  adminUserId: string
): Promise<string> {
  const storageKey = `brand/${fileName}`;
  const url = `/api/media/${storageKey}`;
  const existing = await prisma.mediaAsset.findUnique({ where: { storageKey } });
  if (existing) return existing.url;

  const fullPath = path.resolve(process.cwd(), 'public', 'uploads', 'brand', fileName);
  const buf = await fs.readFile(fullPath);
  const meta = await sharp(buf).metadata();

  await prisma.mediaAsset.create({
    data: {
      fileName,
      originalName: fileName,
      storageKey,
      provider: 'local',
      url,
      mediumUrl: url,
      thumbnailUrl: url,
      mimeType: 'image/png',
      sizeBytes: buf.byteLength,
      width: meta.width ?? null,
      height: meta.height ?? null,
      altText,
      folder: 'brand',
      uploadedById: adminUserId,
    },
  });
  return url;
}

async function main() {
  console.log('Seeding Tuki & Co. database...');

  // 1. Roles
  const rolesData = [
    {
      name: 'Super Admin',
      slug: 'super-admin',
      description: 'Full unrestricted access across storefront, catalog, orders, and system configuration.',
      permissions: JSON.stringify(PERMISSIONS),
      isSystem: true,
    },
    {
      name: 'Store Manager',
      slug: 'store-manager',
      description: 'Manages catalog, inventory, orders, customers, promotions, and reports.',
      permissions: JSON.stringify([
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
        'reports:read',
      ]),
      isSystem: true,
    },
    {
      name: 'Content Editor',
      slug: 'content-editor',
      description: 'Manages hero slides, homepage sections, promotions, categories, and media library.',
      permissions: JSON.stringify([
        'overview:read',
        'products:read',
        'categories:read',
        'categories:write',
        'content:read',
        'content:write',
        'media:read',
        'media:write',
      ]),
      isSystem: true,
    },
    {
      name: 'Order Operator',
      slug: 'order-operator',
      description: 'Processes orders, updates delivery statuses, and views customer profiles.',
      permissions: JSON.stringify([
        'overview:read',
        'orders:read',
        'orders:write',
        'customers:read',
        'inventory:read',
      ]),
      isSystem: true,
    },
  ];

  const rolesMap = new Map<string, string>();
  for (const r of rolesData) {
    const role = await prisma.role.upsert({
      where: { slug: r.slug },
      update: {
        name: r.name,
        description: r.description,
        permissions: r.permissions,
      },
      create: r,
    });
    rolesMap.set(r.slug, role.id);
  }

  // 2. Admin Users
  const superAdminPass = await hashPassword('TukiAdmin@2026!');
  const managerPass = await hashPassword('TukiManager@2026!');

  const superAdmin = await prisma.adminUser.upsert({
    where: { email: 'admin@tukiandco.com' },
    update: {},
    create: {
      name: 'Nadia Rahman',
      email: 'admin@tukiandco.com',
      passwordHash: superAdminPass,
      roleId: rolesMap.get('super-admin')!,
      isActive: true,
    },
  });

  await prisma.adminUser.upsert({
    where: { email: 'manager@tukiandco.com' },
    update: {},
    create: {
      name: 'Tariq Hasan',
      email: 'manager@tukiandco.com',
      passwordHash: managerPass,
      roleId: rolesMap.get('store-manager')!,
      isActive: true,
    },
  });

  // 3. Process Brand Logos & Studio Images into Sharp WebP MediaAssets
  const logoHorizUrl = await registerBrandLogoAsset(
    'logo-horizontal.png',
    'Tuki & Co. Horizontal Transparent Logo',
    superAdmin.id
  );
  const logoStackedUrl = await registerBrandLogoAsset(
    'logo-stacked.png',
    'Tuki & Co. Stacked Transparent Logo',
    superAdmin.id
  );
  const logoMarkUrl = await registerBrandLogoAsset(
    'logo-mark.png',
    'Tuki & Co. TC Monogram Mark',
    superAdmin.id
  );

  const imgHero1 = await ensureUploadFromSeed('hero-1.jpg', 'hero', 'Joyful Bangladeshi kids wearing Tuki & Co. linen shirt and embroidered dress', superAdmin.id);
  const imgHero2 = await ensureUploadFromSeed('hero-2.jpg', 'hero', 'Tuki & Co. embroidered dresses, chambray shirts, and kids sneakers', superAdmin.id);
  const imgHero3 = await ensureUploadFromSeed('hero-3.jpg', 'hero', 'Heirloom wooden Montessori blocks and toys from Tuki Play', superAdmin.id);

  const imgCatWear = await ensureUploadFromSeed('cat-wear.jpg', 'categories', 'Tuki Wear children clothing collection', superAdmin.id);
  const imgCatPlay = await ensureUploadFromSeed('cat-play.jpg', 'categories', 'Tuki Play wooden educational toys', superAdmin.id);
  const imgCatFeet = await ensureUploadFromSeed('cat-feet.jpg', 'categories', 'Tuki Feet comfortable kids footwear', superAdmin.id);

  const imgBrandStory = await ensureUploadFromSeed('brand-story.jpg', 'editorial', 'Two smiling children in Tuki & Co. everyday linen and embroidered cotton', superAdmin.id);
  const imgPromo = await ensureUploadFromSeed('promo-banner.jpg', 'promotions', 'Seasonal Tuki & Co. boutique wardrobe and footwear edit', superAdmin.id);

  const imgDressCream = await ensureUploadFromSeed('prod-dress-cream.jpg', 'products', 'Embroidered Cotton Dress in Cream', superAdmin.id);
  const imgDressTerra = await ensureUploadFromSeed('prod-dress-terracotta.jpg', 'products', 'Embroidered Cotton Dress in Terracotta', superAdmin.id);
  const imgFestiveDress = await ensureUploadFromSeed('prod-festive-dress.jpg', 'products', 'Garden Bloom Smocked Cotton Frock', superAdmin.id);
  const imgShirtBlue = await ensureUploadFromSeed('prod-shirt-blue.jpg', 'products', 'Chambray Linen Blend Shirt in Sky Blue', superAdmin.id);
  const imgShirtOat = await ensureUploadFromSeed('prod-shirt-oatmeal.jpg', 'products', 'Chambray Linen Blend Shirt in Oatmeal', superAdmin.id);
  const imgLinenSet = await ensureUploadFromSeed('prod-linen-set.jpg', 'products', 'Dhaka Breeze Linen Co-ord Set', superAdmin.id);
  const imgCardigan = await ensureUploadFromSeed('prod-cotton-cardigan.jpg', 'products', 'Heirloom Knit & Poplin Wardrobe Trio', superAdmin.id);
  const imgStacker = await ensureUploadFromSeed('prod-stacker.jpg', 'products', 'Natural Beechwood Stacking Ring Tower', superAdmin.id);
  const imgTrain = await ensureUploadFromSeed('prod-train.jpg', 'products', 'Pastel Wooden Pull-Along Explorer Train', superAdmin.id);
  const imgBlocks = await ensureUploadFromSeed('prod-blocks.jpg', 'products', 'Montessori Rainbow Arch & Building Blocks', superAdmin.id);
  const imgSneakers = await ensureUploadFromSeed('prod-sneakers.jpg', 'products', 'Kids Velcro Everyday Sneakers', superAdmin.id);
  const imgWalkers = await ensureUploadFromSeed('prod-walkers.jpg', 'products', 'Soft-Sole First Walker Sneakers', superAdmin.id);
  const imgMaryJanes = await ensureUploadFromSeed('prod-maryjanes.jpg', 'products', 'Terracotta Suede Velcro Sneakers', superAdmin.id);
  const imgSlipOns = await ensureUploadFromSeed('prod-slipons.jpg', 'products', 'CloudStep Breathable Canvas Slip-Ons', superAdmin.id);

  // 4. SiteSettings
  await prisma.siteSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      brandName: 'Tuki & Co.',
      tagline: 'Everyday essentials for little adventures.',
      logoUrl: logoHorizUrl,
      logoStackedUrl: logoStackedUrl,
      logoMarkUrl: logoMarkUrl,
      announcementText:
        'Complimentary Dhaka delivery on orders above ৳ 3,000 • Cash on Delivery across Bangladesh',
      announcementHref: '/shop',
      announcementActive: true,
      contactPhone: '+8801711004455',
      contactWhatsapp: '+8801711004455',
      contactEmail: 'hello@tukiandco.com',
      storeAddress: 'House 18, Road 11, Banani, Dhaka 1213, Bangladesh',
      openingHours: 'Saturday – Thursday, 10:00 AM – 8:00 PM BST',
      facebookUrl: 'https://facebook.com/tukiandcobd',
      instagramUrl: 'https://instagram.com/tukiandcobd',
      youtubeUrl: 'https://youtube.com/@tukiandco',
      footerDescription:
        'Everyday essentials for little adventures—thoughtfully designed in Dhaka for comfort, play and growing up.',
      brandStoryTitle: 'About Tuki & Co.',
      brandStoryBody:
        'Thoughtful clothing, comfortable footwear and timeless toys for growing little ones.',
      brandStoryFullContent:
        'Born in Dhaka, Tuki & Co. crafts breathable natural-fiber garments, supportive everyday shoes, and screen-free wooden toys designed for Bangladesh’s warm seasons and curious childhoods.\n\nEvery dress, linen shirt, soft-sole sneaker, and beechwood block is thoughtfully inspected for gentle seams, child-safe finishes, and lasting quality that passes gracefully from one sibling to the next.',
      brandStoryImageUrl: imgBrandStory,
      orderPrefix: 'TK',
      currencyCode: 'BDT',
      currencySymbol: '৳',
      privacyPolicyContent:
        'Tuki & Co. respects your family’s privacy. Customer contact details, addresses, and WhatsApp numbers collected during guest checkout are used exclusively to confirm, fulfill, and deliver your orders across Bangladesh.',
      termsPolicyContent:
        'All prices are listed in Bangladeshi Taka (BDT). Cash on Delivery orders are confirmed via WhatsApp or phone prior to dispatch. Unused items with original tags may be exchanged within 7 days of delivery.',
      shippingPolicyContent:
        'Inside Dhaka deliveries arrive within 24–48 hours (৳ 80, free above ৳ 3,000). Dhaka Suburbs (Gazipur, Narayanganj, Savar) arrive in 2–3 days (৳ 110). Outside Dhaka nationwide courier arrives in 3–5 business days (৳ 150).',
      defaultSizeGuideContent:
        '2–3Y: Chest 22 in / Dress Length 20 in • 3–4Y: Chest 23.5 in / Length 22 in • 4–5Y: Chest 25 in / Length 24 in • 5–6Y: Chest 26.5 in / Length 26 in.',
      seoDefaultTitle: "Tuki & Co. | Children's Clothing, Footwear & Wooden Toys in Bangladesh",
      seoDefaultDescription:
        "Thoughtful children's clothing, comfortable footwear and timeless wooden toys crafted for growing little ones across Bangladesh.",
    },
  });

  // 5. Shipping Zones
  const zoneDhaka = await prisma.shippingZone.upsert({
    where: { name: 'Inside Dhaka' },
    update: {},
    create: {
      name: 'Inside Dhaka',
      description: 'Same-day / next-day courier across Dhaka Metropolitan City',
      citiesJson: JSON.stringify(['Dhaka']),
      chargeMinor: bdtToMinor(80),
      freeShippingThreshold: bdtToMinor(3000),
      estimatedDays: '1–2 business days',
      displayPosition: 1,
      isActive: true,
    },
  });

  const zoneSuburbs = await prisma.shippingZone.upsert({
    where: { name: 'Dhaka Suburbs' },
    update: {},
    create: {
      name: 'Dhaka Suburbs',
      description: 'Gazipur, Narayanganj, Savar, Keraniganj & Munshiganj',
      citiesJson: JSON.stringify(['Gazipur', 'Narayanganj', 'Savar', 'Keraniganj', 'Munshiganj']),
      chargeMinor: bdtToMinor(110),
      freeShippingThreshold: bdtToMinor(4000),
      estimatedDays: '2–3 business days',
      displayPosition: 2,
      isActive: true,
    },
  });

  await prisma.shippingZone.upsert({
    where: { name: 'Outside Dhaka (Nationwide)' },
    update: {},
    create: {
      name: 'Outside Dhaka (Nationwide)',
      description: 'Nationwide Steadfast / Pathao courier delivery to all 64 districts',
      citiesJson: JSON.stringify(
        BANGLADESH_DISTRICTS.filter(
          (d) => !['Dhaka', 'Gazipur', 'Narayanganj', 'Savar', 'Keraniganj', 'Munshiganj'].includes(d)
        )
      ),
      chargeMinor: bdtToMinor(150),
      freeShippingThreshold: bdtToMinor(5000),
      estimatedDays: '3–5 business days',
      displayPosition: 3,
      isActive: true,
    },
  });

  // 6. Categories (Main: Tuki Wear, Tuki Play, Tuki Feet + Subcategories)
  const catWear = await prisma.category.upsert({
    where: { slug: 'tuki-wear' },
    update: {},
    create: {
      name: 'Tuki Wear',
      slug: 'tuki-wear',
      description: 'Breathable organic cotton dresses, handloom kurtas, and linen shirts.',
      imageUrl: imgCatWear,
      displayPosition: 1,
      isActive: true,
      showInNav: true,
    },
  });

  const catPlay = await prisma.category.upsert({
    where: { slug: 'tuki-play' },
    update: {},
    create: {
      name: 'Tuki Play',
      slug: 'tuki-play',
      description: 'Heirloom beechwood building blocks, stacking towers, and pull-along toys.',
      imageUrl: imgCatPlay,
      displayPosition: 2,
      isActive: true,
      showInNav: true,
    },
  });

  const catFeet = await prisma.category.upsert({
    where: { slug: 'tuki-feet' },
    update: {},
    create: {
      name: 'Tuki Feet',
      slug: 'tuki-feet',
      description: 'Cushioned soft-sole sneakers, strap walkers, and everyday sandals.',
      imageUrl: imgCatFeet,
      displayPosition: 3,
      isActive: true,
      showInNav: true,
    },
  });

  const subDresses = await prisma.category.upsert({
    where: { slug: 'dresses-frocks' },
    update: {},
    create: {
      name: 'Dresses & Frocks',
      slug: 'dresses-frocks',
      parentId: catWear.id,
      description: 'Embroidered floral dresses and festive frocks.',
      imageUrl: imgDressCream,
      displayPosition: 1,
      isActive: true,
      showInNav: true,
    },
  });

  const subShirts = await prisma.category.upsert({
    where: { slug: 'shirts-coords' },
    update: {},
    create: {
      name: 'Shirts & Co-ord Sets',
      slug: 'shirts-coords',
      parentId: catWear.id,
      description: 'Soft linen shirts and breathable everyday co-ord sets.',
      imageUrl: imgShirtBlue,
      displayPosition: 2,
      isActive: true,
      showInNav: true,
    },
  });

  const subWoodenToys = await prisma.category.upsert({
    where: { slug: 'wooden-toys' },
    update: {},
    create: {
      name: 'Wooden & Montessori Toys',
      slug: 'wooden-toys',
      parentId: catPlay.id,
      description: 'Non-toxic painted beechwood blocks and sensory stackers.',
      imageUrl: imgStacker,
      displayPosition: 1,
      isActive: true,
      showInNav: true,
    },
  });

  const subSneakers = await prisma.category.upsert({
    where: { slug: 'sneakers-walkers' },
    update: {},
    create: {
      name: 'Sneakers & First Walkers',
      slug: 'sneakers-walkers',
      parentId: catFeet.id,
      description: 'Easy hook-and-loop strap sneakers for active little feet.',
      imageUrl: imgSneakers,
      displayPosition: 1,
      isActive: true,
      showInNav: true,
    },
  });

  // 7. Products (12 curated products covering all 4 variant modes!)
  type SeedProductDef = {
    productCode: string;
    name: string;
    slug: string;
    description: string;
    categoryId: string;
    regularPriceBdt: number;
    salePriceBdt?: number | null;
    isNewArrival: boolean;
    isBestSeller: boolean;
    salesCount: number;
    sizeGuide?: string | null;
    images: { url: string; altText: string; colorName?: string | null; isPrimary: boolean }[];
    variants: {
      sku: string;
      size?: string | null;
      colorName?: string | null;
      colorHex?: string | null;
      stock: number;
      priceOverrideBdt?: number | null;
      isDefault?: boolean;
    }[];
  };

  const productsDef: SeedProductDef[] = [
    // Mode 1: Both Size AND Color (Embroidered Cotton Dress)
    {
      productCode: 'TK-WR-001',
      name: 'Embroidered Cotton Dress',
      slug: 'embroidered-cotton-dress',
      description:
        'Crafted from 100% breathable organic combed cotton with delicate hand-guided floral bodice embroidery, soft flutter sleeves, and coconut shell back buttons. Designed for warm Dhaka afternoons and family gatherings.',
      categoryId: subDresses.id,
      regularPriceBdt: 2490,
      salePriceBdt: 2190,
      isNewArrival: true,
      isBestSeller: true,
      salesCount: 68,
      sizeGuide:
        '2–3Y: Chest 56 cm, Length 52 cm | 4–5Y: Chest 61 cm, Length 58 cm | 6–7Y: Chest 66 cm, Length 65 cm',
      images: [
        { url: imgDressCream, altText: 'Embroidered Cotton Dress in Cream', colorName: 'Cream', isPrimary: true },
        { url: imgDressTerra, altText: 'Embroidered Cotton Dress in Terracotta', colorName: 'Terracotta', isPrimary: false },
        { url: imgFestiveDress, altText: 'Bodice floral embroidery detail', colorName: null, isPrimary: false },
      ],
      variants: [
        { sku: 'TK-WR-001-CRM-23Y', size: '2–3Y', colorName: 'Cream', colorHex: '#F3EAD8', stock: 12, isDefault: true },
        { sku: 'TK-WR-001-CRM-45Y', size: '4–5Y', colorName: 'Cream', colorHex: '#F3EAD8', stock: 8 },
        { sku: 'TK-WR-001-CRM-67Y', size: '6–7Y', colorName: 'Cream', colorHex: '#F3EAD8', stock: 0 }, // Unavailable combo test!
        { sku: 'TK-WR-001-TER-23Y', size: '2–3Y', colorName: 'Terracotta', colorHex: '#D66D5B', stock: 9 },
        { sku: 'TK-WR-001-TER-45Y', size: '4–5Y', colorName: 'Terracotta', colorHex: '#D66D5B', stock: 3 }, // Low stock
        { sku: 'TK-WR-001-TER-67Y', size: '6–7Y', colorName: 'Terracotta', colorHex: '#D66D5B', stock: 6 },
      ],
    },
    // Mode 1: Both Size AND Color (Linen Blend Shirt)
    {
      productCode: 'TK-WR-002',
      name: 'Linen Blend Shirt',
      slug: 'linen-blend-shirt',
      description:
        'Relaxed-fit woven linen-cotton shirt with rounded mandarin collar, natural corozo buttons, and breathable pre-washed softness for all-day play.',
      categoryId: subShirts.id,
      regularPriceBdt: 1990,
      salePriceBdt: null,
      isNewArrival: true,
      isBestSeller: true,
      salesCount: 54,
      sizeGuide: '2–3Y: Chest 60 cm, Length 40 cm | 4–5Y: Chest 65 cm, Length 44 cm | 6–7Y: Chest 70 cm, Length 48 cm',
      images: [
        { url: imgShirtBlue, altText: 'Chambray Blue Linen Blend Shirt', colorName: 'Sky Blue', isPrimary: true },
        { url: imgShirtOat, altText: 'Oatmeal Natural Linen Blend Shirt', colorName: 'Oatmeal', isPrimary: false },
      ],
      variants: [
        { sku: 'TK-WR-002-BLU-23Y', size: '2–3Y', colorName: 'Sky Blue', colorHex: '#93B4CE', stock: 14, isDefault: true },
        { sku: 'TK-WR-002-BLU-45Y', size: '4–5Y', colorName: 'Sky Blue', colorHex: '#93B4CE', stock: 10 },
        { sku: 'TK-WR-002-OAT-23Y', size: '2–3Y', colorName: 'Oatmeal', colorHex: '#DFD5C6', stock: 7 },
        { sku: 'TK-WR-002-OAT-45Y', size: '4–5Y', colorName: 'Oatmeal', colorHex: '#DFD5C6', stock: 0 },
      ],
    },
    // Mode 2: Size ONLY (Kids Velcro Sneakers)
    {
      productCode: 'TK-FT-001',
      name: 'Kids Velcro Sneakers',
      slug: 'kids-velcro-sneakers',
      description:
        'Lightweight breathable leather-and-canvas low-tops featuring dual hook-and-loop straps for independent dressing, cushioned cork footbed, and flexible non-slip gum sole.',
      categoryId: subSneakers.id,
      regularPriceBdt: 3150,
      salePriceBdt: 2890,
      isNewArrival: true,
      isBestSeller: true,
      salesCount: 61,
      sizeGuide: 'EU 22 (13.8 cm) | EU 24 (15.1 cm) | EU 26 (16.5 cm) | EU 28 (17.8 cm)',
      images: [
        { url: imgSneakers, altText: 'Kids Velcro Sneakers in Cream and Dusty Blue', colorName: null, isPrimary: true },
        { url: imgWalkers, altText: 'Side profile showing cushioned gum sole', colorName: null, isPrimary: false },
      ],
      variants: [
        { sku: 'TK-FT-001-EU22', size: 'EU 22', stock: 11, isDefault: true },
        { sku: 'TK-FT-001-EU24', size: 'EU 24', stock: 15 },
        { sku: 'TK-FT-001-EU26', size: 'EU 26', stock: 4 },
        { sku: 'TK-FT-001-EU28', size: 'EU 28', stock: 9 },
      ],
    },
    // Mode 4: Neither Size NOR Color -> Default Variant (Wooden Stacking Toy)
    {
      productCode: 'TK-PL-001',
      name: 'Wooden Stacking Toy',
      slug: 'wooden-stacking-toy',
      description:
        'Hand-turned solid beechwood sensory ring stacker finished with silky beeswax polish. Rounded child-safe edges support hand-eye coordination for ages 12 months and up.',
      categoryId: subWoodenToys.id,
      regularPriceBdt: 1490,
      salePriceBdt: null,
      isNewArrival: true,
      isBestSeller: true,
      salesCount: 72,
      images: [
        { url: imgStacker, altText: 'Natural Beechwood Wooden Stacking Toy', colorName: null, isPrimary: true },
      ],
      variants: [
        { sku: 'TK-PL-001-STD', stock: 22, isDefault: true },
      ],
    },
    // Mode 2: Size ONLY (Garden Bloom Smocked Frock)
    {
      productCode: 'TK-WR-003',
      name: 'Garden Bloom Smocked Frock',
      slug: 'garden-bloom-smocked-frock',
      description:
        'Heirloom puff-sleeve cotton frock adorned with botanical wildflower hand embroidery along the yoke. Fully lined in airy mulmul cotton.',
      categoryId: subDresses.id,
      regularPriceBdt: 2350,
      salePriceBdt: null,
      isNewArrival: false,
      isBestSeller: false,
      salesCount: 31,
      images: [
        { url: imgFestiveDress, altText: 'Garden Bloom Smocked Frock', colorName: null, isPrimary: true },
        { url: imgDressCream, altText: 'Natural organic cotton weave view', colorName: null, isPrimary: false },
      ],
      variants: [
        { sku: 'TK-WR-003-23Y', size: '2–3Y', stock: 10, isDefault: true },
        { sku: 'TK-WR-003-45Y', size: '4–5Y', stock: 12 },
        { sku: 'TK-WR-003-67Y', size: '6–7Y', stock: 5 },
      ],
    },
    // Mode 1: Both Size & Color (Dhaka Breeze Linen Co-ord Set)
    {
      productCode: 'TK-WR-004',
      name: 'Dhaka Breeze Linen Co-ord Set',
      slug: 'dhaka-breeze-linen-coord-set',
      description:
        'Two-piece breathable linen shirt and elasticated chino trouser set tailored for active movement from playground mornings to weekend brunches.',
      categoryId: subShirts.id,
      regularPriceBdt: 2790,
      salePriceBdt: 2490,
      isNewArrival: false,
      isBestSeller: true,
      salesCount: 44,
      images: [
        { url: imgLinenSet, altText: 'Dhaka Breeze Linen Co-ord Set', colorName: 'Sky Blue', isPrimary: true },
        { url: imgShirtOat, altText: 'Oatmeal linen texture option', colorName: 'Sand', isPrimary: false },
      ],
      variants: [
        { sku: 'TK-WR-004-SKY-23Y', size: '2–3Y', colorName: 'Sky Blue', colorHex: '#93B4CE', stock: 7, isDefault: true },
        { sku: 'TK-WR-004-SKY-45Y', size: '4–5Y', colorName: 'Sky Blue', colorHex: '#93B4CE', stock: 11 },
        { sku: 'TK-WR-004-SND-23Y', size: '2–3Y', colorName: 'Sand', colorHex: '#E8DEC8', stock: 6 },
      ],
    },
    // Mode 4: Default variant (Montessori Wooden House Blocks)
    {
      productCode: 'TK-PL-002',
      name: 'Montessori House & Arch Blocks',
      slug: 'montessori-house-arch-blocks',
      description:
        'Eight-piece pastel painted hardwood architectural block set colored with water-based child-safe pigments in terracotta, mustard, sage, and natural wood.',
      categoryId: subWoodenToys.id,
      regularPriceBdt: 1850,
      salePriceBdt: 1650,
      isNewArrival: false,
      isBestSeller: false,
      salesCount: 39,
      images: [
        { url: imgBlocks, altText: 'Pastel Montessori Wooden House Blocks', colorName: null, isPrimary: true },
      ],
      variants: [{ sku: 'TK-PL-002-STD', stock: 16, isDefault: true }],
    },
    // Mode 3: Color ONLY (Wooden Pull-Along Explorer Train)
    {
      productCode: 'TK-PL-003',
      name: 'Wooden Pull-Along Explorer Train',
      slug: 'wooden-pull-along-explorer-train',
      description:
        'Smooth rolling two-car wooden locomotive with detachable cargo carriage and braided cotton pull cord. Finished in calming coastal pastels.',
      categoryId: catPlay.id,
      regularPriceBdt: 1950,
      salePriceBdt: null,
      isNewArrival: true,
      isBestSeller: false,
      salesCount: 27,
      images: [
        { url: imgTrain, altText: 'Pastel Terracotta & Sky Pull-Along Train', colorName: 'Coastal Pastel', isPrimary: true },
      ],
      variants: [
        { sku: 'TK-PL-003-PAS', colorName: 'Coastal Pastel', colorHex: '#BFD8EB', stock: 14, isDefault: true },
        { sku: 'TK-PL-003-TER', colorName: 'Terracotta Wood', colorHex: '#D66D5B', stock: 6, priceOverrideBdt: 2050 },
      ],
    },
    // Mode 2: Size ONLY (Soft-Sole First Walkers)
    {
      productCode: 'TK-FT-002',
      name: 'Soft-Sole First Walkers',
      slug: 'soft-sole-first-walkers',
      description:
        'Ultra-flexible zero-drop toddler shoes with perforated breathable toe box and wide rounded forefoot for healthy arch development.',
      categoryId: subSneakers.id,
      regularPriceBdt: 2650,
      salePriceBdt: null,
      isNewArrival: false,
      isBestSeller: false,
      salesCount: 22,
      images: [
        { url: imgWalkers, altText: 'Soft-Sole First Walkers', colorName: null, isPrimary: true },
      ],
      variants: [
        { sku: 'TK-FT-002-EU20', size: 'EU 20', stock: 8, isDefault: true },
        { sku: 'TK-FT-002-EU21', size: 'EU 21', stock: 10 },
        { sku: 'TK-FT-002-EU22', size: 'EU 22', stock: 5 },
      ],
    },
    // Mode 1: Both Size & Color (Terracotta Suede Velcro Trainers)
    {
      productCode: 'TK-FT-003',
      name: 'Terracotta Suede Velcro Trainers',
      slug: 'terracotta-suede-velcro-trainers',
      description:
        'Warm sun-baked terracotta accent trainers with plush ankle padding and natural rubber traction outsole.',
      categoryId: catFeet.id,
      regularPriceBdt: 2990,
      salePriceBdt: 2690,
      isNewArrival: false,
      isBestSeller: false,
      salesCount: 19,
      images: [
        { url: imgMaryJanes, altText: 'Terracotta Suede Velcro Trainers', colorName: 'Terracotta', isPrimary: true },
        { url: imgSneakers, altText: 'Cream & Sky comparison view', colorName: 'Cream', isPrimary: false },
      ],
      variants: [
        { sku: 'TK-FT-003-TER-24', size: 'EU 24', colorName: 'Terracotta', colorHex: '#D66D5B', stock: 9, isDefault: true },
        { sku: 'TK-FT-003-TER-26', size: 'EU 26', colorName: 'Terracotta', colorHex: '#D66D5B', stock: 7 },
        { sku: 'TK-FT-003-CRM-24', size: 'EU 24', colorName: 'Cream', colorHex: '#F3EAD8', stock: 4 },
      ],
    },
    // Mode 2: Size ONLY (CloudStep Canvas Slip-Ons)
    {
      productCode: 'TK-FT-004',
      name: 'CloudStep Canvas Slip-Ons',
      slug: 'cloudstep-canvas-slip-ons',
      description:
        'Easy-on washable cotton canvas sneakers built for preschool mornings and effortless summer outings.',
      categoryId: catFeet.id,
      regularPriceBdt: 2150,
      salePriceBdt: null,
      isNewArrival: false,
      isBestSeller: false,
      salesCount: 16,
      images: [
        { url: imgSlipOns, altText: 'CloudStep Canvas Slip-Ons in Cream', colorName: null, isPrimary: true },
      ],
      variants: [
        { sku: 'TK-FT-004-EU23', size: 'EU 23', stock: 12, isDefault: true },
        { sku: 'TK-FT-004-EU25', size: 'EU 25', stock: 9 },
      ],
    },
    // Mode 3: Color ONLY (Handloom Everyday Wardrobe Gift Bundle)
    {
      productCode: 'TK-WR-005',
      name: 'Everyday Cotton Capsule Trio',
      slug: 'everyday-cotton-capsule-trio',
      description:
        'Curated sibling gift bundle pairing an embroidered floral tunic with two lightweight chambray and sunflower cotton tops on oak hangers.',
      categoryId: catWear.id,
      regularPriceBdt: 4200,
      salePriceBdt: 3750,
      isNewArrival: false,
      isBestSeller: false,
      salesCount: 14,
      images: [
        { url: imgCardigan, altText: 'Everyday Cotton Capsule Trio', colorName: 'Pastel Assortment', isPrimary: true },
      ],
      variants: [
        { sku: 'TK-WR-005-PAS', colorName: 'Pastel Assortment', colorHex: '#EED9B7', stock: 6, isDefault: true },
      ],
    },
  ];

  const createdProducts: { id: string; productCode: string; name: string; defaultVariantId: string; sku: string; regularPrice: number; unitPrice: number; imageUrl: string }[] = [];

  for (const def of productsDef) {
    const existing = await prisma.product.findUnique({
      where: { slug: def.slug },
      include: { variants: true, images: true },
    });

    if (existing) {
      const dv = existing.variants[0]!;
      createdProducts.push({
        id: existing.id,
        productCode: existing.productCode,
        name: existing.name,
        defaultVariantId: dv.id,
        sku: dv.sku,
        regularPrice: existing.regularPrice,
        unitPrice: existing.salePrice ?? existing.regularPrice,
        imageUrl: existing.images[0]?.url ?? imgDressCream,
      });
      continue;
    }

    const regularPrice = bdtToMinor(def.regularPriceBdt);
    const salePrice = def.salePriceBdt ? bdtToMinor(def.salePriceBdt) : null;

    const product = await prisma.product.create({
      data: {
        productCode: def.productCode,
        name: def.name,
        slug: def.slug,
        description: def.description,
        categoryId: def.categoryId,
        regularPrice,
        salePrice,
        isNewArrival: def.isNewArrival,
        isBestSeller: def.isBestSeller,
        isPublished: true,
        salesCount: def.salesCount,
        sizeGuide: def.sizeGuide ?? null,
        seoTitle: `${def.name} | Tuki & Co.`,
        seoDescription: def.description.slice(0, 155),
        images: {
          create: def.images.map((img, i) => ({
            url: img.url,
            altText: img.altText,
            colorName: img.colorName ?? null,
            displayPosition: i,
            isPrimary: img.isPrimary,
          })),
        },
      },
      include: { images: true },
    });

    let defaultVariantId = '';
    let defaultSku = '';
    for (let i = 0; i < def.variants.length; i++) {
      const v = def.variants[i]!;
      const variant = await prisma.productVariant.create({
        data: {
          productId: product.id,
          sku: v.sku,
          size: v.size ?? null,
          colorName: v.colorName ?? null,
          colorHex: v.colorHex ?? null,
          optionKey: buildOptionKey(v.size, v.colorName),
          stock: v.stock,
          reservedStock: 0,
          priceOverride: v.priceOverrideBdt ? bdtToMinor(v.priceOverrideBdt) : null,
          isDefault: v.isDefault ?? i === 0,
          isActive: true,
        },
      });
      if (i === 0) {
        defaultVariantId = variant.id;
        defaultSku = variant.sku;
      }
      if (v.stock > 0) {
        await prisma.inventoryMovement.create({
          data: {
            variantId: variant.id,
            delta: v.stock,
            previousStock: 0,
            newStock: v.stock,
            type: 'RESTOCK',
            reason: 'Initial catalog opening stock',
            referenceType: 'SEED',
            adminUserId: superAdmin.id,
          },
        });
      }
    }

    createdProducts.push({
      id: product.id,
      productCode: product.productCode,
      name: product.name,
      defaultVariantId,
      sku: defaultSku,
      regularPrice,
      unitPrice: salePrice ?? regularPrice,
      imageUrl: product.images[0]?.url ?? imgDressCream,
    });
  }

  // 8. Hero Slides
  const slideCount = await prisma.heroSlide.count();
  if (slideCount === 0) {
    await prisma.heroSlide.createMany({
      data: [
        {
          title: 'A Little Joy in Every Day',
          subtitle: 'Clothes to love. Shoes to explore. Toys to imagine.',
          ctaLabel: 'SHOP TUKI & CO.',
          ctaHref: '/shop',
          imageUrl: imgHero1,
          alignment: 'left',
          displayPosition: 1,
          isActive: true,
        },
        {
          title: 'Crafted in Gentle Natural Fibres',
          subtitle: 'Hand-embroidered cotton dresses & breathable linen essentials.',
          ctaLabel: 'EXPLORE TUKI WEAR',
          ctaHref: '/category/tuki-wear',
          imageUrl: imgHero2,
          alignment: 'left',
          displayPosition: 2,
          isActive: true,
        },
        {
          title: 'Heirloom Wooden Playthings',
          subtitle: 'Screen-free Montessori toys built for curious young minds.',
          ctaLabel: 'DISCOVER TUKI PLAY',
          ctaHref: '/category/tuki-play',
          imageUrl: imgHero3,
          alignment: 'left',
          displayPosition: 3,
          isActive: true,
        },
      ],
    });
  }

  // 9. Homepage Sections (All 7 configurable dynamic content blocks)
  const sectionsDef = [
    {
      key: 'announcement',
      title: 'Storefront Announcement Bar',
      subtitle: 'Top informational ribbon managed dynamically via Site Settings.',
      displayPosition: 1,
      isEnabled: true,
    },
    {
      key: 'hero',
      title: 'Hero Editorial Slider',
      subtitle: 'Full-width seasonal lookbook slides.',
      displayPosition: 2,
      isEnabled: true,
    },
    {
      key: 'categories',
      title: 'Shop by Collection',
      subtitle: 'Tuki Wear, Tuki Play, and Tuki Feet.',
      displayPosition: 3,
      isEnabled: true,
    },
    {
      key: 'new_arrivals',
      title: 'New Arrivals',
      subtitle: 'Freshly crafted pieces just added to our Dhaka studio.',
      ctaLabel: 'View All New Arrivals',
      ctaHref: '/shop?sort=newest',
      configJson: JSON.stringify({ limit: 4 }),
      displayPosition: 4,
      isEnabled: true,
    },
    {
      key: 'promo_banner',
      title: 'Seasonal Spotlight Banner',
      subtitle: 'Dynamic promotional banner highlight.',
      displayPosition: 5,
      isEnabled: true,
    },
    {
      key: 'best_sellers',
      title: 'Best Sellers',
      subtitle: 'Most cherished pieces across Bangladesh.',
      ctaLabel: 'Browse Best Sellers',
      ctaHref: '/shop?sort=best_selling',
      configJson: JSON.stringify({ limit: 4 }),
      displayPosition: 6,
      isEnabled: true,
    },
    {
      key: 'brand_intro',
      title: 'About Tuki & Co.',
      subtitle: 'Thoughtful clothing, comfortable footwear and timeless toys for growing little ones.',
      ctaLabel: 'OUR STORY',
      ctaHref: '/about',
      imageUrl: imgBrandStory,
      displayPosition: 7,
      isEnabled: true,
    },
  ];

  for (const s of sectionsDef) {
    await prisma.homepageSection.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  // 10. Promotional Banners
  const promoCount = await prisma.promotionalBanner.count();
  if (promoCount === 0) {
    await prisma.promotionalBanner.createMany({
      data: [
        {
          title: 'The Warm Season Edit',
          subtitle:
            'Pair any Embroidered Cotton Dress with Kids Velcro Sneakers and enjoy complimentary courier delivery inside Dhaka.',
          badgeText: 'DHAKA STUDIO OFFER',
          ctaLabel: 'SHOP THE EDIT',
          ctaHref: '/shop',
          imageUrl: imgPromo,
          placement: 'HOMEPAGE_MID',
          backgroundColor: '#F5EFE8',
          displayPosition: 1,
          isActive: true,
        },
        {
          title: 'Newborn & Toddler Gift Bundles',
          subtitle: 'Handcrafted wooden toys wrapped in signature Tuki & Co. linen pouches.',
          badgeText: 'GIFT READY',
          ctaLabel: 'EXPLORE TUKI PLAY',
          ctaHref: '/category/tuki-play',
          imageUrl: imgCatPlay,
          placement: 'SHOP_TOP',
          backgroundColor: '#F5EFE8',
          displayPosition: 2,
          isActive: true,
        },
      ],
    });
  }

  // 11. Sample Customers & Realistic Historical Orders
  const orderCount = await prisma.order.count();
  if (orderCount === 0 && createdProducts.length >= 4) {
    const cust1 = await prisma.customer.create({
      data: {
        fullName: 'Farhana Chowdhury',
        phone: '+8801712345678',
        whatsappNumber: '+8801712345678',
        email: 'farhana@example.com',
        defaultAddress: 'Apt 4B, House 22, Road 71, Gulshan 2',
        defaultCity: 'Dhaka',
        totalOrdersCount: 2,
        totalSpentMinor: bdtToMinor(7450),
      },
    });

    const cust2 = await prisma.customer.create({
      data: {
        fullName: 'Mahmudul Islam',
        phone: '+8801819223344',
        whatsappNumber: '+8801911223344',
        email: null,
        defaultAddress: '14 Nasirabad Housing Society, Lane 3',
        defaultCity: 'Chattogram',
        totalOrdersCount: 1,
        totalSpentMinor: bdtToMinor(3040),
      },
    });

    const p0 = createdProducts[0]!;
    const p1 = createdProducts[1]!;
    const p2 = createdProducts[2]!;
    const p3 = createdProducts[3]!;

    await prisma.order.create({
      data: {
        orderReference: 'TK-2026-000001',
        customerId: cust1.id,
        fullName: cust1.fullName,
        phone: cust1.phone,
        whatsappNumber: cust1.whatsappNumber!,
        whatsappSameAsPhone: true,
        address: cust1.defaultAddress!,
        city: 'Dhaka',
        email: cust1.email,
        shippingZoneId: zoneDhaka.id,
        shippingZoneName: zoneDhaka.name,
        subtotalMinor: p0.unitPrice + p3.unitPrice,
        deliveryChargeMinor: 0, // Above 3000 BDT free Dhaka threshold
        totalMinor: p0.unitPrice + p3.unitPrice,
        status: 'DELIVERED',
        paymentStatus: 'PAID',
        paymentMethod: 'CASH_ON_DELIVERY',
        trackingNumber: 'SF-DHK-90412',
        items: {
          create: [
            {
              productId: p0.id,
              variantId: p0.defaultVariantId,
              productName: p0.name,
              productCode: p0.productCode,
              variantSku: p0.sku,
              size: '2–3Y',
              colorName: 'Cream',
              colorHex: '#F3EAD8',
              imageUrl: p0.imageUrl,
              unitRegularPrice: p0.regularPrice,
              unitPrice: p0.unitPrice,
              quantity: 1,
              lineTotal: p0.unitPrice,
            },
            {
              productId: p3.id,
              variantId: p3.defaultVariantId,
              productName: p3.name,
              productCode: p3.productCode,
              variantSku: p3.sku,
              imageUrl: p3.imageUrl,
              unitRegularPrice: p3.regularPrice,
              unitPrice: p3.unitPrice,
              quantity: 1,
              lineTotal: p3.unitPrice,
            },
          ],
        },
        statusHistory: {
          create: [
            { previousStatus: null, newStatus: 'PENDING', note: 'Guest order placed' },
            { previousStatus: 'PENDING', newStatus: 'CONFIRMED', note: 'Verified via WhatsApp', changedById: superAdmin.id },
            { previousStatus: 'CONFIRMED', newStatus: 'DELIVERED', note: 'Cash collected by courier', changedById: superAdmin.id },
          ],
        },
        payments: {
          create: {
            method: 'CASH_ON_DELIVERY',
            status: 'PAID',
            amountMinor: p0.unitPrice + p3.unitPrice,
            reference: 'COD-DHK-90412',
            receivedById: superAdmin.id,
            paidAt: new Date(),
          },
        },
      },
    });

    await prisma.order.create({
      data: {
        orderReference: 'TK-2026-000002',
        customerId: cust2.id,
        fullName: cust2.fullName,
        phone: cust2.phone,
        whatsappNumber: cust2.whatsappNumber!,
        whatsappSameAsPhone: false,
        address: cust2.defaultAddress!,
        city: 'Chattogram',
        shippingZoneName: 'Outside Dhaka (Nationwide)',
        subtotalMinor: p2.unitPrice,
        deliveryChargeMinor: bdtToMinor(150),
        totalMinor: p2.unitPrice + bdtToMinor(150),
        status: 'PROCESSING',
        paymentStatus: 'PENDING',
        paymentMethod: 'CASH_ON_DELIVERY',
        note: 'Please call before delivery after 4 PM.',
        items: {
          create: [
            {
              productId: p2.id,
              variantId: p2.defaultVariantId,
              productName: p2.name,
              productCode: p2.productCode,
              variantSku: p2.sku,
              size: 'EU 22',
              imageUrl: p2.imageUrl,
              unitRegularPrice: p2.regularPrice,
              unitPrice: p2.unitPrice,
              quantity: 1,
              lineTotal: p2.unitPrice,
            },
          ],
        },
        statusHistory: {
          create: [
            { previousStatus: null, newStatus: 'PENDING', note: 'Guest order placed' },
            { previousStatus: 'PENDING', newStatus: 'PROCESSING', note: 'Packed at Banani studio', changedById: superAdmin.id },
          ],
        },
        payments: {
          create: {
            method: 'CASH_ON_DELIVERY',
            status: 'PENDING',
            amountMinor: p2.unitPrice + bdtToMinor(150),
          },
        },
      },
    });

    await prisma.order.create({
      data: {
        orderReference: 'TK-2026-000003',
        customerId: cust1.id,
        fullName: cust1.fullName,
        phone: cust1.phone,
        whatsappNumber: cust1.whatsappNumber!,
        whatsappSameAsPhone: true,
        address: cust1.defaultAddress!,
        city: 'Gazipur',
        shippingZoneId: zoneSuburbs.id,
        shippingZoneName: zoneSuburbs.name,
        subtotalMinor: p1.unitPrice,
        deliveryChargeMinor: bdtToMinor(110),
        totalMinor: p1.unitPrice + bdtToMinor(110),
        status: 'PENDING',
        paymentStatus: 'PENDING',
        paymentMethod: 'CASH_ON_DELIVERY',
        items: {
          create: [
            {
              productId: p1.id,
              variantId: p1.defaultVariantId,
              productName: p1.name,
              productCode: p1.productCode,
              variantSku: p1.sku,
              size: '2–3Y',
              colorName: 'Sky Blue',
              colorHex: '#93B4CE',
              imageUrl: p1.imageUrl,
              unitRegularPrice: p1.regularPrice,
              unitPrice: p1.unitPrice,
              quantity: 1,
              lineTotal: p1.unitPrice,
            },
          ],
        },
        statusHistory: {
          create: [{ previousStatus: null, newStatus: 'PENDING', note: 'Guest order placed' }],
        },
        payments: {
          create: {
            method: 'CASH_ON_DELIVERY',
            status: 'PENDING',
            amountMinor: p1.unitPrice + bdtToMinor(110),
          },
        },
      },
    });

    await prisma.orderCounter.upsert({
      where: { year: 2026 },
      update: { lastSeq: 3 },
      create: { year: 2026, lastSeq: 3 },
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: superAdmin.id,
        adminEmail: superAdmin.email,
        action: 'SYSTEM_SEED',
        entityType: 'System',
        summary: 'Initialized Tuki & Co. catalog, CMS blocks, shipping zones, and initial orders.',
      },
    });
  }

  await importProducts(prisma);
  console.log('Seed completed cleanly.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
