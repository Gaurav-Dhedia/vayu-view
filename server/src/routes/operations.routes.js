import { Router } from 'express';
import {
  listConflicts,
  updateConflictStatus,
  getAirportCapacityReport,
  listNotifications,
  markNotificationRead,
} from '../controllers/operations.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { updateConflictStatusSchema } from '../validators/operations.validator.js';
import { ROLES } from '../constants/roles.js';

const router = Router();
const conflictResolvers = [ROLES.SUPER_ADMIN, ROLES.AIRPORT_ADMIN, ROLES.FLIGHT_OPS_MANAGER];

router.use(protect);

// Conflict Center
router.get('/conflicts', listConflicts);
router.patch('/conflicts/:id/status', authorizeRoles(...conflictResolvers), validate(updateConflictStatusSchema), updateConflictStatus);

// Capacity Monitor
router.get('/capacity/:airportId', getAirportCapacityReport);

// Notifications
router.get('/notifications', listNotifications);
router.patch('/notifications/:id/read', markNotificationRead);

export default router;