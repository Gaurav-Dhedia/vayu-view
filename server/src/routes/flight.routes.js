import { Router } from 'express';
import {
  listFlights,
  getFlightDetails,
  createFlight,
  rescheduleFlight,
  delayFlight,
  cancelFlight,
  updateFlightStatus,
} from '../controllers/flight.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createFlightSchema,
  rescheduleFlightSchema,
  delayFlightSchema,
  cancelFlightSchema,
  updateFlightStatusSchema,
} from '../validators/flight.validator.js';
import { ROLES } from '../constants/roles.js';

const router = Router();
const flightOperators = [
  ROLES.SUPER_ADMIN,
  ROLES.AIRPORT_ADMIN,
  ROLES.AIRLINE_OPERATOR,
  ROLES.FLIGHT_OPS_MANAGER,
];

router.use(protect);

router.get('/', listFlights);
router.get('/:id', getFlightDetails);
router.post('/', authorizeRoles(...flightOperators), validate(createFlightSchema), createFlight);
router.post('/:id/reschedule', authorizeRoles(...flightOperators), validate(rescheduleFlightSchema), rescheduleFlight);
router.post('/:id/delay', authorizeRoles(...flightOperators), validate(delayFlightSchema), delayFlight);
router.post('/:id/cancel', authorizeRoles(...flightOperators), validate(cancelFlightSchema), cancelFlight);
router.patch('/:id/status', authorizeRoles(...flightOperators), validate(updateFlightStatusSchema), updateFlightStatus);

export default router;