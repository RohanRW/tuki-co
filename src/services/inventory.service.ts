import { prisma } from '@/lib/database/prisma';
import type { AdjustInventoryInput } from '@/lib/validation/inventory';
import { inventoryRepo } from '@/repositories/inventory.repo';
import { auditService } from './audit.service';
import { revalidateStorefront } from './revalidate.service';

export const inventoryService = {
  async listOverview() {
    const [variants, movements] = await Promise.all([
      inventoryRepo.listVariantsWithProduct(),
      inventoryRepo.listMovements(80),
    ]);
    return { variants, movements };
  },

  async listMovements(limit = 100) {
    return inventoryRepo.listMovements(limit);
  },

  async adjustStock(
    input: AdjustInventoryInput,
    actor: { id: string; email: string; ip?: string }
  ) {
    const result = await prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.findUnique({
        where: { id: input.variantId },
        include: { product: { select: { id: true, name: true, productCode: true } } },
      });
      if (!variant) {
        throw new Error('Product variant not found');
      }

      const newStock = variant.stock + input.delta;
      if (newStock < 0) {
        throw new Error(
          `Cannot reduce stock below 0 (current stock: ${variant.stock}, requested delta: ${input.delta})`
        );
      }

      const updated = await tx.productVariant.update({
        where: { id: variant.id },
        data: { stock: newStock },
      });

      const movement = await tx.inventoryMovement.create({
        data: {
          variantId: variant.id,
          delta: input.delta,
          previousStock: variant.stock,
          newStock,
          type: input.type,
          reason: input.reason,
          referenceType: 'ADMIN',
          referenceId: variant.productId,
          adminUserId: actor.id,
        },
      });

      return { updated, movement, product: variant.product, previousStock: variant.stock };
    });

    await auditService.log({
      adminUserId: actor.id,
      adminEmail: actor.email,
      action: 'STOCK_ADJUST',
      entityType: 'ProductVariant',
      entityId: input.variantId,
      summary: `Adjusted stock for ${result.product.productCode} (${result.updated.sku}): ${result.previousStock} -> ${result.updated.stock} (${input.reason})`,
      ipAddress: actor.ip,
    });

    revalidateStorefront();
    return result;
  },
};
