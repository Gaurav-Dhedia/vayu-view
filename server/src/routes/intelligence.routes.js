import { Router } from 'express';
import {
  getDashboardOverview,
  getGanttTimeline,
  recommendResources,
  runDisruptionSimulation,
  getNetworkMapData,
  getAnalyticsSummary,
} from '../controllers/intelligence.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  recommendResourcesSchema,
  simulateDisruptionSchema,
} from '../validators/intelligence.validator.js';

const router = Router();

router.use(protect);

router.get('/dashboard', getDashboardOverview);
router.get('/timeline', getGanttTimeline);
router.get('/network-map', getNetworkMapData);
router.get('/analytics', getAnalyticsSummary);
router.post('/recommend', validate(recommendResourcesSchema), recommendResources);
router.post('/simulate-disruption', validate(simulateDisruptionSchema), runDisruptionSimulation);

export default router;