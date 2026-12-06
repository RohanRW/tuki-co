import { prisma } from '@/lib/database/prisma';
import { cachedStorefrontRead } from '@/lib/database/storefront-cache';
import type { CreateCategoryInput } from '@/lib/validation/category';

export const categoryRepo = {
  async listAll(includeInactive = true) {
    const query = () =>
      prisma.category.findMany({
        where: includeInactive ? {} : { isActive: true },
        orderBy: [{ displayPosition: 'asc' }, { name: 'asc' }],
        include: {
          _count: {
            select: {
              products: includeInactive ? true : { where: { isPublished: true } },
            },
          },
        },
      });
    return includeInactive ? query() : cachedStorefrontRead('categories:active-all', query);
  },

  async listMainActive(navOnly = false) {
    return cachedStorefrontRead(`categories:main-active:${navOnly ? 'nav' : 'all'}`, () =>
      prisma.category.findMany({
        where: {
          parentId: null,
          isActive: true,
          ...(navOnly ? { showInNav: true } : {}),
        },
        orderBy: [{ displayPosition: 'asc' }, { name: 'asc' }],
        include: {
          children: {
            where: { isActive: true },
            orderBy: [{ displayPosition: 'asc' }, { name: 'asc' }],
            include: {
              _count: { select: { products: { where: { isPublished: true } } } },
            },
          },
          _count: { select: { products: { where: { isPublished: true } } } },
        },
      })
    );
  },

  async findById(id: string) {
    return prisma.category.findUnique({
      where: { id },
      include: {
        children: true,
        _count: { select: { products: true } },
      },
    });
  },

  async findBySlug(slug: string) {
    return prisma.category.findUnique({
      where: { slug },
      include: {
        parent: true,
        children: {
          where: { isActive: true },
          orderBy: [{ displayPosition: 'asc' }, { name: 'asc' }],
        },
      },
    });
  },

  async create(data: CreateCategoryInput) {
    return prisma.category.create({ data });
  },

  async update(id: string, data: CreateCategoryInput) {
    return prisma.category.update({ where: { id }, data });
  },

  async remove(id: string) {
    return prisma.category.delete({ where: { id } });
  },
};
