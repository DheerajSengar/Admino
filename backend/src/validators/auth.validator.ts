import { z } from 'zod';
import { ADMIN_ROLES } from '../types/auth.js';

const roleCodeSchema = z.enum([ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.ADMIN, ADMIN_ROLES.MODERATOR]);

export const passwordPolicySchema = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .max(128, 'Password must not exceed 128 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const inviteAdminSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  fullName: z.string().trim().min(2).max(150),
  roles: z.array(roleCodeSchema).min(1, 'At least one role is required'),
});

export const setupAdminSchema = z.object({
  token: z.string().trim().min(20, 'Valid setup token is required'),
  password: passwordPolicySchema,
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required').max(128),
});

export const refreshSessionSchema = z.object({
  refreshToken: z.string().trim().min(20, 'Valid refresh token is required'),
});

export const logoutSchema = z.object({
  refreshToken: z.string().trim().min(20).optional(),
});
