import { AuditLog } from '../models/AuditLog.js';

export const recordAudit = async (
  { actorId = null, action, entityType, entityId = null, details = {} },
  session = null
) => {
  const payload = [{ actorId, action, entityType, entityId, details }];
  if (session) {
    await AuditLog.create(payload, { session });
  } else {
    await AuditLog.create(payload[0]);
  }
};