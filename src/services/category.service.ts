import { prisma } from '@/lib/database/prisma';
import { categoryRepo } from '@/repositories/category.repo';
import type { CreateCategoryInput } from '@/lib/validation/category';
import type { CategoryDTO } from '@/types/domain';
import { auditService } from './audit.service';
import { revalidateStorefront } from './revalidate.service';

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  description: string;
  imageUrl: string | null;
  displayPosition: number;
  isActive: boolean;
  showInNav: boolean;
  _count: { products: number };
}

function toCategoryDTO(row: CategoryRow): CategoryDTO {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    parentId: row.parentId,
    description: row.description,
    imageUrl: row.imageUrl,
    displayPosition: row.displayPosition,
    isActive: row.isActive,
    showInNav: row.showInNav,
    productCount: row._count.products,
  };
}

/** Adds the products of direct sub-collections to a root collection's own count. */
function rollUpProductCount(root: CategoryDTO): CategoryDTO {
  const childSum = (root.children ?? []).reduce((sum, sub) => sum + (sub.productCount ?? 0), 0);
  root.productCount = (root.productCount ?? 0) + childSum;
  return root;
}

/** Maps a root category row (with its children included) to a tree DTO with rolled-up counts. */
export function toCategoryTreeDTO(row: CategoryRow & { children: CategoryRow[] }): CategoryDTO {
  return rollUpProductCount({
    ...toCategoryDTO(row),
    children: row.children.map(toCategoryDTO),
  });
}

export const categoryService = {
  async listTree(includeInactive = false): Promise<CategoryDTO[]> {
    const all = await categoryRepo.listAll(includeInactive);
    const byId = new Map<string, CategoryDTO>();
    const roots: CategoryDTO[] = [];

    for (const row of all) {
      byId.set(row.id, { ...toCategoryDTO(row), children: [] });
    }

    for (const dto of byId.values()) {
      if (dto.parentId && byId.has(dto.parentId)) {
        byId.get(dto.parentId)!.children!.push(dto);
      } else {
        roots.push(dto);
      }
    }

    return roots.map(rollUpProductCount);
  },

  async listFlat(includeInactive = true) {
    const all = await categoryRepo.listAll(includeInactive);
    return all.map(toCategoryDTO);
  },

  async create(
    input: CreateCategoryInput,
    actor: { id: string; email: string; ip?: string }
  ) {
    if (input.parentId) {
      const parent = await categoryRepo.findById(input.parentId);
      if (!parent) throw new Error('Parent category not found');
    }
    const created = await categoryRepo.create(input);
    await auditService.log({
      adminUserId: actor.id,
      adminEmail: actor.email,
      action: 'CREATE',
      entityType: 'Category',
      entityId: created.id,
      summary: `Created category "${created.name}" (${created.slug})`,
      afterJson: JSON.stringify(created),
      ipAddress: actor.ip,
    });
    revalidateStorefront();
    return created;
  },

  async update(
    id: string,
    input: CreateCategoryInput,
    actor: { id: string; email: string; ip?: string }
  ) {
    if (input.parentId === id) {
      throw new Error('A category cannot be its own parent');
    }
    const existing = await categoryRepo.findById(id);
    if (!existing) throw new Error('Category not found');

    const updated = await categoryRepo.update(id, input);
    await auditService.log({
      adminUserId: actor.id,
      adminEmail: actor.email,
      action: 'UPDATE',
      entityType: 'Category',
      entityId: id,
      summary: `Updated category "${updated.name}"`,
      beforeJson: JSON.stringify(existing),
      afterJson: JSON.stringify(updated),
      ipAddress: actor.ip,
    });
    revalidateStorefront();
    return updated;
  },

  async remove(id: string, actor: { id: string; email: string; ip?: string }) {
    const existing = await categoryRepo.findById(id);
    if (!existing) throw new Error('Category not found');

    const childCount = await prisma.category.count({ where: { parentId: id } });
    if (childCount > 0) {
      throw new Error('Delete or reassign child subcategories before deleting this category.');
    }
    if (existing._count.products > 0) {
      throw new Error('Cannot delete a category that still contains products. Reassign products first.');
    }

    await categoryRepo.remove(id);
    await auditService.log({
      adminUserId: actor.id,
      adminEmail: actor.email,
      action: 'DELETE',
      entityType: 'Category',
      entityId: id,
      summary: `Deleted category "${existing.name}"`,
      beforeJson: JSON.stringify(existing),
      ipAddress: actor.ip,
    });
    revalidateStorefront();
  },
};
