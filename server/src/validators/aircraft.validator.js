import { z } from 'zod';
import { AIRCRAFT_CATEGORIES, AIRCRAFT_STATUSES } from '../constants/aviation.js';

export const createAircraftSchema = z.object({
  registrationNumber: z.string().min(3).max(12).toUpperCase().trim(),
  manufacturer: z.string().min(2).trim(),
  model: z.string().min(2).trim(),
  aircraftType: z.string().min(2).max(8).toUpperCase().trim(),
  category: z.enum(AIRCRAFT_CATEGORIES),
  airlineId: z.string().min(1),
  seatingCapacity: z.number().int().min(1),
  maxRangeKm: z.number().min(100),
  minTurnaroundMinutes: z.number().int().min(10).default(45),
  currentAirportId: z.string().min(1),
  operationalStatus: z.enum(AIRCRAFT_STATUSES).default('AVAILABLE'),
  maintenanceStatus: z.enum(['AIRWORTHY', 'DUE_SOON', 'IN_MAINTENANCE', 'AOG']).default('AIRWORTHY'),
  lastMaintenanceDate: z.string().datetime().nullable().optional(),
  nextMaintenanceDate: z.string().datetime().nullable().optional(),
});

export const updateAircraftSchema = createAircraftSchema.omit({ registrationNumber: true }).partial();