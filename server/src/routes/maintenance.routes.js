import { Router } from 'express';
import {
  listMaintenance,
  createMaintenance,
  patchMaintenanceStatus,
} from '../controllers/maintenance.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createMaintenanceSchema, updateMaintenanceStatusSchema } from '../validators/operations.validator.js';
import { ROLES } from '../constants/roles.js';

const router = Router();
const maintRoles = [ROLES.SUPER_ADMIN, ROLES.AIRPORT_ADMIN, ROLES.MAINTENANCE_MANAGER];

router.use(protect);

router.get('/', listMaintenance);
router.post('/', authorizeRoles(...maintRoles), validate(createMaintenanceSchema), createMaintenance);
router.patch('/:id/status', authorizeRoles(...maintRoles), validate(updateMaintenanceStatusSchema), patchMaintenanceStatus);

export default router;