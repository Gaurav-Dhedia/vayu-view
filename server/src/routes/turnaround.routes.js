import { Router } from 'express';
import {
  listTurnarounds,
  getTurnaroundById,
  createTurnaround,
  patchMilestone,
} from '../controllers/turnaround.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createTurnaroundSchema, updateMilestoneSchema } from '../validators/operations.validator.js';
import { ROLES } from '../constants/roles.js';

const router = Router();
const groundOpsRoles = [ROLES.SUPER_ADMIN, ROLES.AIRPORT_ADMIN, ROLES.FLIGHT_OPS_MANAGER, ROLES.AIRLINE_OPERATOR];

router.use(protect);

router.get('/', listTurnarounds);
router.get('/:id', getTurnaroundById);
router.post('/', authorizeRoles(...groundOpsRoles), validate(createTurnaroundSchema), createTurnaround);
router.patch('/:id/milestones/:code', authorizeRoles(...groundOpsRoles), validate(updateMilestoneSchema), patchMilestone);

export default router;