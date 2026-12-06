import { prisma } from '@/lib/database/prisma';

export interface CreateAuditLogInput {
  adminUserId?: string | null;
  adminEmail?: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  beforeJson?: string | null;
  afterJson?: string | null;
  ipAddress?: string | null;
}

export const auditRepo = {
  async create(data: CreateAuditLogInput) {
    return prisma.auditLog.create({
      data: {
        adminUserId: data.adminUserId ?? null,
        adminEmail: data.adminEmail ?? 'system',
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId ?? null,
        summary: data.summary,
        beforeJson: data.beforeJson ?? null,
        afterJson: data.afterJson ?? null,
        ipAddress: data.ipAddress ?? null,
      },
    });
  },

  async list(params: {
    entityType?: string;
    action?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(100, Math.max(1, params.limit ?? 30));
    const where = {
      ...(params.entityType ? { entityType: params.entityType } : {}),
      ...(params.action ? { action: params.action } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.auditLog.count({ where }),
    ]);
    return { items, total, page, limit };
  },
};
