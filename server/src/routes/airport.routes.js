import { Router } from 'express';
import {
  listAirports,
  getAirportDetails,
  createAirport,
  updateAirport,
} from '../controllers/airport.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createAirportSchema, updateAirportSchema } from '../validators/airport.validator.js';
import { ROLES } from '../constants/roles.js';

const router = Router();

router.use(protect);

router.get('/', listAirports);
router.get('/:id', getAirportDetails);
router.post('/', authorizeRoles(ROLES.SUPER_ADMIN, ROLES.AIRPORT_ADMIN), validate(createAirportSchema), createAirport);
router.patch('/:id', authorizeRoles(ROLES.SUPER_ADMIN, ROLES.AIRPORT_ADMIN), validate(updateAirportSchema), updateAirport);

export default router;