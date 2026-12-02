import { z } from 'zod';

export const recommendResourcesSchema = z.object({
  originAirportId: z.string().min(1),
  destinationAirportId: z.string().min(1),
  scheduledDeparture: z.string().datetime(),
  plannedDurationMinutes: z.number().int().min(15).max(1200),
  airlineId: z.string().nullable().optional(),
});

export const simulateDisruptionSchema = z.object({
  scenarioType: z.enum(['RESOURCE_CLOSURE', 'AIRCRAFT_GROUNDING', 'CAPACITY_REDUCTION']),
  airportId: z.string().min(1),
  resourceType: z.enum(['RUNWAY', 'GATE', 'PARKING_STAND', 'AIRCRAFT']).nullable().optional(),
  resourceId: z.string().nullable().optional(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  delayMinutes: z.number().int().min(5).max(720).default(45),
});