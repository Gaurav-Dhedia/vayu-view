import { Router } from 'express';
import {
  listAircraft,
  getAircraftDetails,
  createAircraft,
  updateAircraft,
  retireAircraft,
} from '../controllers/aircraft.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createAircraftSchema, updateAircraftSchema } from '../validators/aircraft.validator.js';
import { ROLES } from '../constants/roles.js';

const router = Router();
const fleetManagers = [ROLES.SUPER_ADMIN, ROLES.AIRLINE_OPERATOR, ROLES.FLIGHT_OPS_MANAGER, ROLES.MAINTENANCE_MANAGER];

router.use(protect);

router.get('/', listAircraft);
router.get('/:id', getAircraftDetails);
router.post('/', authorizeRoles(...fleetManagers), validate(createAircraftSchema), createAircraft);
router.patch('/:id', authorizeRoles(...fleetManagers), validate(updateAircraftSchema), updateAircraft);
router.delete('/:id', authorizeRoles(ROLES.SUPER_ADMIN, ROLES.AIRLINE_OPERATOR), retireAircraft);

export default router;