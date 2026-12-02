import { z } from 'zod';
import { CONFLICT_STATUSES } from '../constants/aviation.js';

export const createTurnaroundSchema = z.object({
  arrivalFlightId: z.string().min(1),
  departureFlightId: z.string().nullable().optional(),
  parkingStandId: z.string().nullable().optional(),
  gateId: z.string().nullable().optional(),
  plannedDurationMinutes: z.number().int().min(10).max(480).optional(),
});

export const updateMilestoneSchema = z.object({
  actualTime: z.string().datetime().optional(),
  status: z.enum(['IN_PROGRESS', 'COMPLETED', 'DELAYED', 'SKIPPED']).default('COMPLETED'),
});

export const createMaintenanceSchema = z.object({
  targetType: z.enum(['AIRCRAFT', 'RUNWAY', 'GATE', 'PARKING_STAND']),
  targetId: z.string().min(1),
  airportId: z.string().nullable().optional(),
  title: z.string().min(3).max(150).trim(),
  description: z.string().max(500).optional(),
  maintenanceType: z.enum(['ROUTINE', 'CORRECTIVE', 'EMERGENCY', 'INSPECTION', 'CLOSURE']).default('ROUTINE'),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  blocksOperations: z.boolean().default(true),
  assignedEngineer: z.string().max(100).optional(),
});

export const updateMaintenanceStatusSchema = z.object({
  status: z.enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
});

export const updateConflictStatusSchema = z.object({
  status: z.enum(CONFLICT_STATUSES),
  resolutionNotes: z.string().max(500).optional(),
});