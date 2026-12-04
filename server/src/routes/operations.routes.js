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
import { ROLES } from '../constants/roles.js';

const router = Router();
const opsManagers = [
  ROLES.SUPER_ADMIN,
  ROLES.AIRPORT_ADMIN,
  ROLES.AIRLINE_OPERATOR,
  ROLES.FLIGHT_OPS_MANAGER,
];

router.use(protect);

// Conflict Center
router.get('/conflicts', listConflicts);
router.patch('/conflicts/:id', authorizeRoles(...opsManagers), updateConflictStatus);

// Airport Capacity Monitor
router.get('/capacity/:airportId', getAirportCapacityReport);

// Notifications
router.get('/notifications', listNotifications);
router.patch('/notifications/:id/read', markNotificationRead);

export default router;