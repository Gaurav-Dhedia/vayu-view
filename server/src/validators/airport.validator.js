import { z } from 'zod';
import { AIRPORT_STATUSES } from '../constants/aviation.js';

export const createAirportSchema = z.object({
  name: z.string().min(3).trim(),
  iataCode: z.string().length(3).toUpperCase(),
  icaoCode: z.string().length(4).toUpperCase(),
  city: z.string().min(2).trim(),
  country: z.string().min(2).trim(),
  longitude: z.number().min(-180).max(180),
  latitude: z.number().min(-90).max(90),
  timezone: z.string().min(3).default('Asia/Kolkata'),
  airportType: z.enum(['INTERNATIONAL', 'DOMESTIC', 'CARGO', 'REGIONAL', 'VERTIPORT']).default('INTERNATIONAL'),
  operationalStatus: z.enum(AIRPORT_STATUSES).default('OPERATIONAL'),
  capacityConfig: z
    .object({
      maxMovementsPerHour: z.number().int().min(1).default(40),
      defaultTurnaroundMinutes: z.number().int().min(10).default(45),
      defaultRunwayBufferMinutes: z.number().int().min(0).default(3),
    })
    .optional(),
  organizationId: z.string().nullable().optional(),
});

export const updateAirportSchema = createAirportSchema
  .omit({ iataCode: true, icaoCode: true, longitude: true, latitude: true })
  .partial()
  .extend({
    longitude: z.number().min(-180).max(180).optional(),
    latitude: z.number().min(-90).max(90).optional(),
  });