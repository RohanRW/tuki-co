import { auditRepo, type CreateAuditLogInput } from '@/repositories/audit.repo';

export const auditService = {
  async log(input: CreateAuditLogInput) {
    try {
      await auditRepo.create(input);
    } catch (err) {
      console.error('[AuditLog] failed to persist log:', err);
    }
  },
};
