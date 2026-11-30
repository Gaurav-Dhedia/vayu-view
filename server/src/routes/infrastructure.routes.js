import { Router } from 'express';
import {
  listRunways,
  createRunway,
  updateRunway,
  getRunwaySchedule,
  listGates,
  createGate,
  updateGate,
  listStands,
  createStand,
  updateStand,
} from '../controllers/infrastructure.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createRunwaySchema,
  updateRunwaySchema,
  createGateSchema,
  updateGateSchema,
  createStandSchema,
  updateStandSchema,
} from '../validators/infrastructure.validator.js';
import { ROLES } from '../constants/roles.js';

const router = Router();
const infraManagers = [ROLES.SUPER_ADMIN, ROLES.AIRPORT_ADMIN, ROLES.FLIGHT_OPS_MANAGER];

router.use(protect);

// Runways
router.get('/runways', listRunways);
router.get('/airports/:airportId/runways', listRunways);
router.post('/airports/:airportId/runways', authorizeRoles(...infraManagers), validate(createRunwaySchema), createRunway);
router.patch('/runways/:id', authorizeRoles(...infraManagers), validate(updateRunwaySchema), updateRunway);
router.get('/runways/:id/schedule', getRunwaySchedule);

// Gates
router.get('/gates', listGates);
router.get('/airports/:airportId/gates', listGates);
router.post('/airports/:airportId/gates', authorizeRoles(...infraManagers), validate(createGateSchema), createGate);
router.patch('/gates/:id', authorizeRoles(...infraManagers), validate(updateGateSchema), updateGate);

// Parking Stands
router.get('/stands', listStands);
router.get('/airports/:airportId/stands', listStands);
router.post('/airports/:airportId/stands', authorizeRoles(...infraManagers), validate(createStandSchema), createStand);
router.patch('/stands/:id', authorizeRoles(...infraManagers), validate(updateStandSchema), updateStand);

export default router;