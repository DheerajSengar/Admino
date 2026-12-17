import type { AdminRole } from '@/types/rbac';

export type AuthStatus = 'pending_integration' | 'authenticated' | 'unauthenticated';

export interface AuthSession {
  status: AuthStatus;
  adminId?: string;
  role: AdminRole | null;
  roles?: AdminRole[];
  permissions?: string[];
  displayName?: string;
  email?: string;
}
