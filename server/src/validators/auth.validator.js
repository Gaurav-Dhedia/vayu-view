import { z } from 'zod';
import { ROLE_VALUES } from '../constants/roles.js';

export const loginSchema = z.object({
  email: z.string().email('Valid email address is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const createUserSchema = z.object({
  fullName: z.string().min(2, 'Full name is required').trim(),
  email: z.string().email('Valid email address is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(ROLE_VALUES),
  organizationId: z.string().nullable().optional(),
  assignedAirports: z.array(z.string()).optional(),
});