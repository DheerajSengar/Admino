import type { AdminRole } from '@/types/rbac';

export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'BLOCKED';
export type AdminStatus = 'ACTIVE' | 'SUSPENDED' | 'DISABLED';

export interface ApiSuccessEnvelope<TData> {
  success: true;
  data: TData;
  requestId?: string;
}

export interface ApiPaginatedEnvelope<TItem> {
  success: true;
  data: TItem[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  requestId?: string;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
  requestId?: string;
}

export interface AuthAdminSummary {
  adminId: string;
  email: string;
  fullName: string;
  roles: AdminRole[];
  permissions: string[];
}

export interface AuthTokensPayload {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  admin: AuthAdminSummary;
}

export interface UserItem {
  id: string;
  externalUserId: string | null;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  status: UserStatus;
  statusReason: string | null;
  suspendedUntil: string | null;
  lastLoginAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminItem {
  id: string;
  email: string;
  fullName: string;
  status: AdminStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  adminRoles: Array<{
    assignedAt: string;
    role: { id: string; code: AdminRole; name: string };
  }>;
}

export interface PermissionItem {
  id: string;
  key: string;
  description: string | null;
}

export interface RoleItem {
  id: string;
  code: AdminRole;
  name: string;
  description: string | null;
  rolePermissions: Array<{
    permission: PermissionItem;
  }>;
  _count: { adminRoles: number };
}

export interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  blockedUsers: number;
  totalAdmins: number;
}

export interface AuditLogItem {
  id: string;
  actorAdminId: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  targetUserId: string | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
  actorAdmin: { id: string; email: string; fullName: string } | null;
  targetUser: { id: string; email: string; fullName: string } | null;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  title: string;
  body: string;
  category: string;
  readAt: string | null;
  createdAt: string;
  recipient?: { id: string; email: string; fullName: string };
}

export interface AdminProfile {
  adminId: string;
  email: string;
  fullName: string;
  status: AdminStatus;
  lastLoginAt: string | null;
  createdAt: string;
  roles: AdminRole[];
}
