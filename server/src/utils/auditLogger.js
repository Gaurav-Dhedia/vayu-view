import { AuditLog } from '../models/AuditLog.js';

export const recordAudit = async ({ actorId, action, entityType, entityId, details = {} }, session = null) => {
  try {
    const payload = { actorId, action, entityType, entityId, details };
    if (session) {
      await AuditLog.create([payload], { session });
    } else {
      await AuditLog.create(payload);
    }
  } catch (err) {
    console.error('Audit log write failed:', err.message);
  }
};