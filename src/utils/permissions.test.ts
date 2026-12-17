import { describe, expect, it } from 'vitest';
import { ADMIN_ROLES } from '@/types/rbac';
import { hasRequiredRole, isSuperAdmin } from './permissions';

describe('permissions utilities', () => {
  it('returns false when role is missing', () => {
    expect(hasRequiredRole(null, ADMIN_ROLES.MODERATOR)).toBe(false);
    expect(hasRequiredRole(undefined, ADMIN_ROLES.ADMIN)).toBe(false);
  });

  it('enforces role hierarchy correctly', () => {
    expect(hasRequiredRole(ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.MODERATOR)).toBe(true);
    expect(hasRequiredRole(ADMIN_ROLES.ADMIN, ADMIN_ROLES.ADMIN)).toBe(true);
    expect(hasRequiredRole(ADMIN_ROLES.MODERATOR, ADMIN_ROLES.ADMIN)).toBe(false);
    expect(hasRequiredRole(ADMIN_ROLES.ADMIN, ADMIN_ROLES.SUPER_ADMIN)).toBe(false);
  });

  it('identifies super admin role', () => {
    expect(isSuperAdmin(ADMIN_ROLES.SUPER_ADMIN)).toBe(true);
    expect(isSuperAdmin(ADMIN_ROLES.ADMIN)).toBe(false);
  });
});
