import { ADMIN_ROLES, ROLE_HIERARCHY, type AdminRole } from '@/types/rbac';

/**
 * Checks whether an admin role satisfies the minimum required role level.
 * Note: Client-side checks are for UI presentation only; backend APIs must enforce authorization.
 */
export function hasRequiredRole(
  currentRole: AdminRole | null | undefined,
  requiredRole: AdminRole,
): boolean {
  if (!currentRole) {
    return false;
  }
  return ROLE_HIERARCHY[currentRole] >= ROLE_HIERARCHY[requiredRole];
}

export function isSuperAdmin(role: AdminRole | null | undefined): boolean {
  return role === ADMIN_ROLES.SUPER_ADMIN;
}
