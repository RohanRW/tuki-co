import { prisma } from '@/lib/database/prisma';

export const adminUserRepo = {
  async listUsers() {
    return prisma.adminUser.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        roleId: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        role: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  },

  async findById(id: string) {
    return prisma.adminUser.findUnique({
      where: { id },
      include: { role: true },
    });
  },

  async findByEmail(email: string) {
    return prisma.adminUser.findUnique({
      where: { email: email.toLowerCase() },
      include: { role: true },
    });
  },

  async listRoles() {
    return prisma.role.findMany({
      orderBy: { name: 'asc' },
    });
  },
};
