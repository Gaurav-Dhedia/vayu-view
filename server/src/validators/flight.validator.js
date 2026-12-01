import { z } from 'zod';
import { FLIGHT_STATUSES } from '../constants/aviation.js';

const assignedResourcesSchema = z
  .object({
    departureRunwayId: z.string().nullable().optional(),
    arrivalRunwayId: z.string().nullable().optional(),
    departureGateId: z.string().nullable().optional(),
    arrivalGateId: z.string().nullable().optional(),
    parkingStandId: z.string().nullable().optional(),
  })
  .optional();

export const createFlightSchema = z.object({
  flightNumber: z.string().min(2).max(12).toUpperCase().trim(),
  airlineId: z.string().min(1),
  aircraftId: z.string().min(1),
  originAirportId: z.string().min(1),
  destinationAirportId: z.string().min(1),
  scheduledDeparture: z.string().datetime({ message: 'Valid UTC ISO-8601 datetime required' }),
  plannedDurationMinutes: z.number().int().min(15).max(1200),
  assignedResources: assignedResourcesSchema,
});

export const rescheduleFlightSchema = z.object({
  aircraftId: z.string().optional(),
  scheduledDeparture: z.string().datetime().optional(),
  plannedDurationMinutes: z.number().int().min(15).max(1200).optional(),
  assignedResources: assignedResourcesSchema,
});

export const delayFlightSchema = z.object({
  delayMinutes: z.number().int().min(1).max(1440),
  reason: z.string().max(300).optional(),
});

export const cancelFlightSchema = z.object({
  cancellationReason: z.string().min(3).max(300),
});

export const updateFlightStatusSchema = z.object({
  status: z.enum(FLIGHT_STATUSES),
  actualDeparture: z.string().datetime().nullable().optional(),
  actualArrival: z.string().datetime().nullable().optional(),
});