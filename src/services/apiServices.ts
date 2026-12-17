import { httpClient } from '@/repositories/httpClient';
import type {
  AdminItem,
  AdminProfile,
  AdminStatus,
  ApiPaginatedEnvelope,
  ApiSuccessEnvelope,
  AuditLogItem,
  AuthAdminSummary,
  AuthTokensPayload,
  DashboardStats,
  NotificationItem,
  PermissionItem,
  RoleItem,
  UserItem,
  UserStatus,
} from '@/types/api';
import type { AdminRole } from '@/types/rbac';

function toQueryString(params: Record<string, string | number | boolean | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      sp.set(k, String(v));
    }
  }
  const str = sp.toString();
  return str ? `?${str}` : '';
}

export const authApi = {
  login: (body: { email: string; password: string }) =>
    httpClient.post<ApiSuccessEnvelope<AuthTokensPayload>>('/auth/login', body),
  setup: (body: { token: string; password: string }) =>
    httpClient.post<ApiSuccessEnvelope<{ adminId: string; email: string; status: string }>>(
      '/auth/setup',
      body,
    ),
  invite: (body: { email: string; fullName: string; roles: AdminRole[] }) =>
    httpClient.post<
      ApiSuccessEnvelope<{ adminId: string; email: string; setupToken: string; expiresAt: string }>
    >('/auth/invite', body),
  refresh: (refreshToken: string) =>
    httpClient.post<ApiSuccessEnvelope<AuthTokensPayload>>('/auth/refresh', { refreshToken }),
  logout: (refreshToken?: string) =>
    httpClient.post<ApiSuccessEnvelope<{ loggedOut: boolean }>>('/auth/logout', { refreshToken }),
  getSession: () => httpClient.get<ApiSuccessEnvelope<AuthAdminSummary>>('/auth/session'),
};

export const dashboardApi = {
  getStats: () => httpClient.get<ApiSuccessEnvelope<DashboardStats>>('/dashboard/stats'),
  getRecentActivity: (limit = 10) =>
    httpClient.get<ApiSuccessEnvelope<AuditLogItem[]>>(`/dashboard/activity?limit=${limit}`),
};

export const usersApi = {
  list: (params: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: UserStatus;
    includeDeleted?: boolean;
    sortBy?: string;
    sortDir?: 'asc' | 'desc';
  }) => httpClient.get<ApiPaginatedEnvelope<UserItem>>(`/users${toQueryString(params)}`),
  getById: (id: string) => httpClient.get<ApiSuccessEnvelope<UserItem>>(`/users/${id}`),
  create: (body: {
    email: string;
    fullName: string;
    externalUserId?: string;
    status?: UserStatus;
  }) => httpClient.post<ApiSuccessEnvelope<UserItem>>('/users', body),
  update: (
    id: string,
    body: { email?: string; fullName?: string; externalUserId?: string | null },
  ) => httpClient.patch<ApiSuccessEnvelope<UserItem>>(`/users/${id}`, body),
  activate: (id: string, reason?: string) =>
    httpClient.post<ApiSuccessEnvelope<UserItem>>(`/users/${id}/activate`, { reason }),
  suspend: (id: string, body: { reason: string; suspendedUntil?: string }) =>
    httpClient.post<ApiSuccessEnvelope<UserItem>>(`/users/${id}/suspend`, body),
  block: (id: string, reason: string) =>
    httpClient.post<ApiSuccessEnvelope<UserItem>>(`/users/${id}/block`, { reason }),
  softDelete: (id: string) =>
    httpClient.delete<ApiSuccessEnvelope<{ id: string; deletedAt: string }>>(`/users/${id}`),
  restore: (id: string, reason?: string) =>
    httpClient.post<ApiSuccessEnvelope<UserItem>>(`/users/${id}/restore`, { reason }),
};

export const adminsApi = {
  list: (params: { page?: number; pageSize?: number; role?: AdminRole; status?: AdminStatus }) =>
    httpClient.get<ApiPaginatedEnvelope<AdminItem>>(`/admins${toQueryString(params)}`),
  updateRoles: (id: string, roles: AdminRole[]) =>
    httpClient.patch<ApiSuccessEnvelope<AdminItem>>(`/admins/${id}/roles`, { roles }),
  updateStatus: (id: string, body: { status: AdminStatus; reason?: string }) =>
    httpClient.patch<ApiSuccessEnvelope<AdminItem>>(`/admins/${id}/status`, body),
};

export const rolesApi = {
  listRoles: () => httpClient.get<ApiSuccessEnvelope<RoleItem[]>>('/roles'),
  listPermissions: () => httpClient.get<ApiSuccessEnvelope<PermissionItem[]>>('/roles/permissions'),
  updateRolePermissions: (roleId: string, permissionKeys: string[]) =>
    httpClient.put<ApiSuccessEnvelope<RoleItem>>(`/roles/${roleId}/permissions`, {
      permissionKeys,
    }),
};

export const notificationsApi = {
  list: (params: { page?: number; pageSize?: number; unreadOnly?: boolean }) =>
    httpClient.get<ApiPaginatedEnvelope<NotificationItem>>(
      `/notifications${toQueryString(params)}`,
    ),
  dispatch: (body: { recipientIds: string[]; title: string; body: string; category?: string }) =>
    httpClient.post<ApiSuccessEnvelope<{ createdCount: number; fcmSent: number }>>(
      '/notifications',
      body,
    ),
  markAsRead: (id: string) =>
    httpClient.patch<ApiSuccessEnvelope<NotificationItem>>(`/notifications/${id}/read`),
};

export const auditLogsApi = {
  list: (params: { page?: number; pageSize?: number; action?: string; targetType?: string }) =>
    httpClient.get<ApiPaginatedEnvelope<AuditLogItem>>(`/audit-logs${toQueryString(params)}`),
};

export const profileApi = {
  getProfile: () => httpClient.get<ApiSuccessEnvelope<AdminProfile>>('/profile'),
  updateProfile: (fullName: string) =>
    httpClient.patch<ApiSuccessEnvelope<AdminProfile>>('/profile', { fullName }),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    httpClient.post<ApiSuccessEnvelope<{ updated: boolean }>>('/profile/password', body),
};
