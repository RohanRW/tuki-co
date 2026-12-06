import { prisma } from '@/lib/database/prisma';
import { buildOptionKey } from '@/lib/database/query-helpers';
import { cachedStorefrontRead } from '@/lib/database/storefront-cache';
import type { CreateProductInput } from '@/lib/validation/product';

export const productRepo = {
  async findPublishedWithDetails() {
    return cachedStorefrontRead('published-products-with-details', () =>
      prisma.product.findMany({
        where: { isPublished: true },
        include: {
          category: { include: { parent: true } },
          variants: { where: { isActive: true }, orderBy: { createdAt: 'asc' } },
          images: { orderBy: [{ isPrimary: 'desc' }, { displayPosition: 'asc' }] },
        },
        orderBy: { createdAt: 'desc' },
      })
    );
  },

  async findBySlug(slug: string, includeUnpublished = false) {
    return prisma.product.findFirst({
      where: {
        slug,
        ...(includeUnpublished ? {} : { isPublished: true }),
      },
      include: {
        category: { include: { parent: true } },
        variants: { where: { isActive: true }, orderBy: { createdAt: 'asc' } },
        images: { orderBy: [{ isPrimary: 'desc' }, { displayPosition: 'asc' }] },
      },
    });
  },

  async findByIdForAdmin(id: string) {
    return prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        variants: { orderBy: { createdAt: 'asc' } },
        images: { orderBy: [{ isPrimary: 'desc' }, { displayPosition: 'asc' }] },
      },
    });
  },

  async listForAdmin() {
    return prisma.product.findMany({
      include: {
        category: true,
        variants: { orderBy: { createdAt: 'asc' } },
        images: { orderBy: [{ isPrimary: 'desc' }, { displayPosition: 'asc' }] },
      },
      orderBy: { updatedAt: 'desc' },
    });
  },

  async create(input: CreateProductInput, adminUserId?: string) {
    return prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          productCode: input.productCode,
          name: input.name,
          slug: input.slug,
          description: input.description,
          categoryId: input.categoryId,
          regularPrice: input.regularPrice,
          salePrice: input.salePrice ?? null,
          isNewArrival: input.isNewArrival,
          isBestSeller: input.isBestSeller,
          isPublished: input.isPublished,
          gender: input.gender,
          sizeGuide: input.sizeGuide ?? null,
          seoTitle: input.seoTitle ?? null,
          seoDescription: input.seoDescription ?? null,
        },
      });

      const hasDefaultFlag = input.variants.some((v) => v.isDefault);
      for (let i = 0; i < input.variants.length; i++) {
        const v = input.variants[i]!;
        const variant = await tx.productVariant.create({
          data: {
            productId: product.id,
            sku: v.sku,
            size: v.size,
            colorName: v.colorName,
            colorHex: v.colorHex,
            optionKey: buildOptionKey(v.size, v.colorName),
            stock: v.stock,
            reservedStock: v.reservedStock,
            priceOverride: v.priceOverride ?? null,
            isDefault: hasDefaultFlag ? v.isDefault : i === 0,
            isActive: v.isActive,
          },
        });

        if (v.stock > 0) {
          await tx.inventoryMovement.create({
            data: {
              variantId: variant.id,
              delta: v.stock,
              previousStock: 0,
              newStock: v.stock,
              type: 'RESTOCK',
              reason: 'Initial product variant stock',
              referenceType: 'ADMIN',
              referenceId: product.id,
              adminUserId: adminUserId ?? null,
            },
          });
        }
      }

      if (input.images.length > 0) {
        const hasPrimary = input.images.some((img) => img.isPrimary);
        await tx.productImage.createMany({
          data: input.images.map((img, idx) => ({
            productId: product.id,
            url: img.url,
            altText: img.altText || input.name,
            colorName: img.colorName,
            displayPosition: img.displayPosition ?? idx,
            isPrimary: hasPrimary ? img.isPrimary : idx === 0,
          })),
        });
      }

      return tx.product.findUniqueOrThrow({
        where: { id: product.id },
        include: { category: true, variants: true, images: true },
      });
    });
  },

  async update(id: string, input: CreateProductInput, adminUserId?: string) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUniqueOrThrow({
        where: { id },
        include: { variants: true, images: true },
      });

      await tx.product.update({
        where: { id },
        data: {
          productCode: input.productCode,
          name: input.name,
          slug: input.slug,
          description: input.description,
          categoryId: input.categoryId,
          regularPrice: input.regularPrice,
          salePrice: input.salePrice ?? null,
          isNewArrival: input.isNewArrival,
          isBestSeller: input.isBestSeller,
          isPublished: input.isPublished,
          gender: input.gender,
          sizeGuide: input.sizeGuide ?? null,
          seoTitle: input.seoTitle ?? null,
          seoDescription: input.seoDescription ?? null,
        },
      });

      const incomingIds = new Set(input.variants.map((v) => v.id).filter(Boolean) as string[]);
      for (const oldVariant of existing.variants) {
        if (!incomingIds.has(oldVariant.id)) {
          // Soft-deactivate if linked to historical orders, otherwise delete cleanly
          const orderCount = await tx.orderItem.count({ where: { variantId: oldVariant.id } });
          if (orderCount > 0) {
            await tx.productVariant.update({
              where: { id: oldVariant.id },
              data: { isActive: false },
            });
          } else {
            await tx.productVariant.delete({ where: { id: oldVariant.id } });
          }
        }
      }

      const hasDefaultFlag = input.variants.some((v) => v.isDefault);
      for (let i = 0; i < input.variants.length; i++) {
        const v = input.variants[i]!;
        const optionKey = buildOptionKey(v.size, v.colorName);
        const isDefault = hasDefaultFlag ? v.isDefault : i === 0;

        if (v.id) {
          const prev = existing.variants.find((ev) => ev.id === v.id);
          await tx.productVariant.update({
            where: { id: v.id },
            data: {
              sku: v.sku,
              size: v.size,
              colorName: v.colorName,
              colorHex: v.colorHex,
              optionKey,
              stock: v.stock,
              reservedStock: v.reservedStock,
              priceOverride: v.priceOverride ?? null,
              isDefault,
              isActive: v.isActive,
            },
          });
          if (prev && prev.stock !== v.stock) {
            await tx.inventoryMovement.create({
              data: {
                variantId: v.id,
                delta: v.stock - prev.stock,
                previousStock: prev.stock,
                newStock: v.stock,
                type: 'ADJUSTMENT',
                reason: 'Updated via Product Editor',
                referenceType: 'ADMIN',
                referenceId: id,
                adminUserId: adminUserId ?? null,
              },
            });
          }
        } else {
          const created = await tx.productVariant.create({
            data: {
              productId: id,
              sku: v.sku,
              size: v.size,
              colorName: v.colorName,
              colorHex: v.colorHex,
              optionKey,
              stock: v.stock,
              reservedStock: v.reservedStock,
              priceOverride: v.priceOverride ?? null,
              isDefault,
              isActive: v.isActive,
            },
          });
          if (v.stock > 0) {
            await tx.inventoryMovement.create({
              data: {
                variantId: created.id,
                delta: v.stock,
                previousStock: 0,
                newStock: v.stock,
                type: 'RESTOCK',
                reason: 'Added variant in Product Editor',
                referenceType: 'ADMIN',
                referenceId: id,
                adminUserId: adminUserId ?? null,
              },
            });
          }
        }
      }

      await tx.productImage.deleteMany({ where: { productId: id } });
      if (input.images.length > 0) {
        const hasPrimary = input.images.some((img) => img.isPrimary);
        await tx.productImage.createMany({
          data: input.images.map((img, idx) => ({
            productId: id,
            url: img.url,
            altText: img.altText || input.name,
            colorName: img.colorName,
            displayPosition: img.displayPosition ?? idx,
            isPrimary: hasPrimary ? img.isPrimary : idx === 0,
          })),
        });
      }

      return tx.product.findUniqueOrThrow({
        where: { id },
        include: { category: true, variants: true, images: true },
      });
    });
  },

  async remove(id: string) {
    return prisma.product.delete({ where: { id } });
  },
};
