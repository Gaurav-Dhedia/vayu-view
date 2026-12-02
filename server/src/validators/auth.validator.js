import { z } from 'zod';
import { ROLES } from '../constants/roles.js';

export const registerSchema = z.object({
  fullName: z.string().min(2).max(100).trim(),
  email: z.string().email().toLowerCase().trim(),
  password: z.string().min(8).max(128),
  role: z.enum(Object.values(ROLES)).default(ROLES.VIEWER),
  organizationId: z.string().nullable().optional(),
  assignedAirportId: z.string().nullable().optional(),
});

export const loginSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  password: z.string().min(1),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(Object.values(ROLES)).optional(),
  isActive: z.boolean().optional(),
});