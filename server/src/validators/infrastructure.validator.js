import { z } from 'zod';
import { AIRCRAFT_CATEGORIES, RESOURCE_STATUSES } from '../constants/aviation.js';

export const createRunwaySchema = z.object({
  designation: z.string().min(2).max(10).toUpperCase().trim(),
  lengthMeters: z.number().min(300),
  widthMeters: z.number().min(15),
  surfaceType: z.enum(['ASPHALT', 'CONCRETE', 'COMPOSITE', 'GRAVEL']).default('ASPHALT'),
  supportedCategories: z.array(z.enum(AIRCRAFT_CATEGORIES)).min(1).default(['LIGHT', 'MEDIUM', 'HEAVY']),
  status: z.enum(RESOURCE_STATUSES).default('AVAILABLE'),
  bufferBeforeMinutes: z.number().int().min(0).default(2),
  bufferAfterMinutes: z.number().int().min(0).default(3),
});

export const updateRunwaySchema = createRunwaySchema.partial();

export const createGateSchema = z.object({
  gateNumber: z.string().min(1).max(15).toUpperCase().trim(),
  terminal: z.string().min(1).trim(),
  supportedCategories: z.array(z.enum(AIRCRAFT_CATEGORIES)).min(1).default(['LIGHT', 'MEDIUM', 'HEAVY']),
  hasJetBridge: z.boolean().default(true),
  status: z.enum(RESOURCE_STATUSES).default('AVAILABLE'),
  bufferBeforeMinutes: z.number().int().min(0).default(5),
  bufferAfterMinutes: z.number().int().min(0).default(5),
});

export const updateGateSchema = createGateSchema.partial();

export const createStandSchema = z.object({
  standNumber: z.string().min(1).max(15).toUpperCase().trim(),
  standType: z.enum(['CONTACT', 'REMOTE', 'CARGO', 'HANGAR', 'VERTIPAD']).default('REMOTE'),
  supportedCategories: z.array(z.enum(AIRCRAFT_CATEGORIES)).min(1).default(['LIGHT', 'MEDIUM', 'HEAVY', 'SUPER']),
  status: z.enum(RESOURCE_STATUSES).default('AVAILABLE'),
  bufferBeforeMinutes: z.number().int().min(0).default(5),
  bufferAfterMinutes: z.number().int().min(0).default(5),
});

export const updateStandSchema = createStandSchema.partial();