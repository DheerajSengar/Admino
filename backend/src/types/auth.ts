export const ADMIN_ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  MODERATOR: 'MODERATOR',
} as const;

export type AdminRole = (typeof ADMIN_ROLES)[keyof typeof ADMIN_ROLES];

export type AdminStatus = 'ACTIVE' | 'SUSPENDED' | 'DISABLED';

export interface AuthenticatedAdmin {
  adminId: string;
  userId: string;
  email: string;
  role: AdminRole;
  roles: AdminRole[];
  permissions: string[];
}
