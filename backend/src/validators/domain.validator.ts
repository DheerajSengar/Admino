import { z } from 'zod';
import { ADMIN_ROLES } from '../types/auth.js';
import { passwordPolicySchema } from './auth.validator.js';

const roleCodeSchema = z.enum([ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.ADMIN, ADMIN_ROLES.MODERATOR]);

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'BLOCKED']).optional(),
  includeDeleted: z.coerce.boolean().optional().default(false),
  sortBy: z.enum(['createdAt', 'fullName', 'email', 'status']).optional().default('createdAt'),
  sortDir: z.enum(['asc', 'desc']).optional().default('desc'),
});

export const createUserSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  fullName: z.string().trim().min(2).max(150),
  externalUserId: z.string().trim().min(1).max(150).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'BLOCKED']).optional().default('ACTIVE'),
});

export const updateUserSchema = z.object({
  email: z.string().trim().email().toLowerCase().optional(),
  fullName: z.string().trim().min(2).max(150).optional(),
  avatarUrl: z.string().url().nullable().optional(),
  externalUserId: z.string().trim().min(1).max(150).nullable().optional(),
});

export const suspendUserSchema = z.object({
  reason: z.string().trim().min(3, 'Reason must be at least 3 characters').max(500),
  suspendedUntil: z.string().datetime().optional(),
});

export const blockUserSchema = z.object({
  reason: z.string().trim().min(3, 'Reason must be at least 3 characters').max(500),
});

export const optionalReasonSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export const listAdminsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  role: roleCodeSchema.optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'DISABLED']).optional(),
});

export const updateAdminRolesSchema = z.object({
  roles: z.array(roleCodeSchema).min(1, 'At least one role is required'),
});

export const updateAdminStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'DISABLED']),
  reason: z.string().trim().max(500).optional(),
});

export const updateRolePermissionsSchema = z.object({
  permissionKeys: z.array(z.string().trim().min(1)).min(1),
});

export const dashboardActivityQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const listNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  unreadOnly: z.coerce.boolean().optional().default(false),
  recipientId: z.string().uuid().optional(),
});

export const createNotificationSchema = z.object({
  recipientIds: z.array(z.string().uuid()).min(1).max(100),
  title: z.string().trim().min(2).max(160),
  body: z.string().trim().min(2).max(2000),
  category: z.string().trim().min(2).max(50).default('SYSTEM'),
  fcmTokens: z.array(z.string().trim().min(10)).optional(),
});

export const listAuditLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  actorAdminId: z.string().uuid().optional(),
  action: z.string().trim().max(100).optional(),
  targetType: z.string().trim().max(60).optional(),
  targetId: z.string().trim().max(100).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(150),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordPolicySchema,
});
