import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminsApi,
  auditLogsApi,
  authApi,
  dashboardApi,
  notificationsApi,
  profileApi,
  rolesApi,
  usersApi,
} from '@/services/apiServices';
import type { AdminStatus, UserStatus } from '@/types/api';
import type { AdminRole } from '@/types/rbac';

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: async () => (await dashboardApi.getStats()).data,
  });
}

export function useDashboardActivity(limit = 10) {
  return useQuery({
    queryKey: ['dashboard', 'activity', limit],
    queryFn: async () => (await dashboardApi.getRecentActivity(limit)).data,
  });
}

export function useUsersList(params: {
  page: number;
  pageSize: number;
  search?: string;
  status?: UserStatus;
  includeDeleted?: boolean;
}) {
  return useQuery({
    queryKey: ['users', params],
    queryFn: () => usersApi.list(params),
  });
}

export function useUserMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['users'] });
    void qc.invalidateQueries({ queryKey: ['dashboard'] });
    void qc.invalidateQueries({ queryKey: ['audit-logs'] });
  };

  return {
    createUser: useMutation({
      mutationFn: usersApi.create,
      onSuccess: invalidate,
    }),
    updateUser: useMutation({
      mutationFn: ({ id, data }: { id: string; data: { fullName?: string; email?: string } }) =>
        usersApi.update(id, data),
      onSuccess: invalidate,
    }),
    activateUser: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
        usersApi.activate(id, reason),
      onSuccess: invalidate,
    }),
    suspendUser: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason: string }) =>
        usersApi.suspend(id, { reason }),
      onSuccess: invalidate,
    }),
    blockUser: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason: string }) => usersApi.block(id, reason),
      onSuccess: invalidate,
    }),
    deleteUser: useMutation({
      mutationFn: (id: string) => usersApi.softDelete(id),
      onSuccess: invalidate,
    }),
    restoreUser: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason?: string }) => usersApi.restore(id, reason),
      onSuccess: invalidate,
    }),
  };
}

export function useAdminsList(params: { page: number; pageSize: number; role?: AdminRole }) {
  return useQuery({
    queryKey: ['admins', params],
    queryFn: () => adminsApi.list(params),
  });
}

export function useAdminMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['admins'] });
    void qc.invalidateQueries({ queryKey: ['audit-logs'] });
  };

  return {
    inviteAdmin: useMutation({
      mutationFn: authApi.invite,
      onSuccess: invalidate,
    }),
    updateRoles: useMutation({
      mutationFn: ({ id, roles }: { id: string; roles: AdminRole[] }) =>
        adminsApi.updateRoles(id, roles),
      onSuccess: invalidate,
    }),
    updateStatus: useMutation({
      mutationFn: ({ id, status, reason }: { id: string; status: AdminStatus; reason?: string }) =>
        adminsApi.updateStatus(id, { status, reason }),
      onSuccess: invalidate,
    }),
  };
}

export function useRolesList() {
  return useQuery({
    queryKey: ['roles'],
    queryFn: async () => (await rolesApi.listRoles()).data,
  });
}

export function usePermissionsList() {
  return useQuery({
    queryKey: ['permissions'],
    queryFn: async () => (await rolesApi.listPermissions()).data,
  });
}

export function useRoleMutations() {
  const qc = useQueryClient();
  return {
    updateRolePermissions: useMutation({
      mutationFn: ({ roleId, permissionKeys }: { roleId: string; permissionKeys: string[] }) =>
        rolesApi.updateRolePermissions(roleId, permissionKeys),
      onSuccess: () => {
        void qc.invalidateQueries({ queryKey: ['roles'] });
        void qc.invalidateQueries({ queryKey: ['audit-logs'] });
      },
    }),
  };
}

export function useNotificationsList(params: {
  page: number;
  pageSize: number;
  unreadOnly?: boolean;
}) {
  return useQuery({
    queryKey: ['notifications', params],
    queryFn: () => notificationsApi.list(params),
  });
}

export function useNotificationMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['notifications'] });
    void qc.invalidateQueries({ queryKey: ['audit-logs'] });
  };

  return {
    dispatch: useMutation({
      mutationFn: notificationsApi.dispatch,
      onSuccess: invalidate,
    }),
    markAsRead: useMutation({
      mutationFn: notificationsApi.markAsRead,
      onSuccess: invalidate,
    }),
  };
}

export function useAuditLogsList(params: {
  page: number;
  pageSize: number;
  action?: string;
  targetType?: string;
}) {
  return useQuery({
    queryKey: ['audit-logs', params],
    queryFn: () => auditLogsApi.list(params),
  });
}

export function useProfileQuery() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: async () => (await profileApi.getProfile()).data,
  });
}

export function useProfileMutations() {
  const qc = useQueryClient();
  return {
    updateProfile: useMutation({
      mutationFn: (fullName: string) => profileApi.updateProfile(fullName),
      onSuccess: () => void qc.invalidateQueries({ queryKey: ['profile'] }),
    }),
    changePassword: useMutation({
      mutationFn: profileApi.changePassword,
    }),
  };
}
