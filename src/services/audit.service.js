import { VALIDATION_LIMITS } from '../constants/index.js';
import { auditRepository } from '../repositories/audit.repository.js';

export const auditService = {
  // Never store letter bodies, passwords, contact details, or secret codes in audit logs.
  log(userId, action, targetId, detail) {
    return auditRepository.insert({
      userId: userId || null,
      action,
      targetId: targetId || null,
      detail: detail ? String(detail).slice(0, VALIDATION_LIMITS.AUDIT_DETAIL_MAX) : null,
      createdAt: new Date().toISOString()
    });
  }
};
