import { type LegacyColumnDef } from '@tanstack/react-table/legacy';
import { Plus, RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import { PageContainer, PageHeader } from '@/components/layout/PageHeader';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  DataTable,
  Input,
  Modal,
  Pagination,
  SearchInput,
  Select,
  StatusIndicator,
  type StatusType,
} from '@/components/ui';
import { useUserMutations, useUsersList } from '@/hooks/useAdminQueries';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import type { UserItem, UserStatus } from '@/types/api';

const STATUS_TO_INDICATOR: Record<UserStatus, StatusType> = {
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  BLOCKED: 'blocked',
};

const userFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  email: z.string().trim().email('Enter a valid email address'),
});

export function UsersScreen() {
  useDocumentTitle('Users');
  const { theme } = useTheme();
  const { isMobile } = useResponsive();
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [includeDeleted, setIncludeDeleted] = useState(false);

  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [formEmail, setFormEmail] = useState('');
  const [formName, setFormName] = useState('');
  const [formExternalId, setFormExternalId] = useState('');
  const [formErrors, setFormErrors] = useState<{ fullName?: string; email?: string }>({});

  const [moderationTarget, setModerationTarget] = useState<{
    user: UserItem;
    action: 'suspend' | 'block';
  } | null>(null);
  const [moderationReason, setModerationReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<UserItem | null>(null);

  const canCreate = hasPermission('users:create');
  const canUpdate = hasPermission('users:update');
  const canModerate = hasPermission('users:moderate');
  const canDelete = hasPermission('users:delete');
  const canRestore = hasPermission('users:restore');

  const usersQuery = useUsersList({
    page,
    pageSize: 10,
    search: search.trim() || undefined,
    status: statusFilter === 'ALL' ? undefined : (statusFilter as UserStatus),
    includeDeleted: canRestore ? includeDeleted : false,
  });

  const mutations = useUserMutations();

  const openCreateModal = () => {
    setEditingUser(null);
    setFormEmail('');
    setFormName('');
    setFormExternalId('');
    setFormErrors({});
    setFormModalOpen(true);
  };

  const openEditModal = (user: UserItem) => {
    setEditingUser(user);
    setFormEmail(user.email);
    setFormName(user.fullName);
    setFormExternalId(user.externalUserId ?? '');
    setFormErrors({});
    setFormModalOpen(true);
  };

  const handleSaveUser = async () => {
    const parsed = userFormSchema.safeParse({ fullName: formName, email: formEmail });
    if (!parsed.success) {
      const nextErrors: { fullName?: string; email?: string } = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as 'fullName' | 'email' | undefined;
        if (field && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      }
      setFormErrors(nextErrors);
      return;
    }
    setFormErrors({});
    try {
      if (editingUser) {
        await mutations.updateUser.mutateAsync({
          id: editingUser.id,
          data: { email: parsed.data.email, fullName: parsed.data.fullName },
        });
        showToast({ title: 'User updated', variant: 'success' });
      } else {
        await mutations.createUser.mutateAsync({
          email: parsed.data.email,
          fullName: parsed.data.fullName,
          externalUserId: formExternalId.trim() || undefined,
        });
        showToast({ title: 'User created', variant: 'success' });
      }
      setFormModalOpen(false);
    } catch (err) {
      showToast({
        title: 'Action failed',
        message: err instanceof Error ? err.message : 'Unable to save user',
        variant: 'error',
      });
    }
  };

  const handleModerationSubmit = async () => {
    if (!moderationTarget) return;
    try {
      if (moderationTarget.action === 'suspend') {
        await mutations.suspendUser.mutateAsync({
          id: moderationTarget.user.id,
          reason: moderationReason.trim(),
        });
        showToast({ title: 'User suspended', variant: 'warning' });
      } else {
        await mutations.blockUser.mutateAsync({
          id: moderationTarget.user.id,
          reason: moderationReason.trim(),
        });
        showToast({ title: 'User blocked', variant: 'warning' });
      }
      setModerationTarget(null);
      setModerationReason('');
    } catch (err) {
      showToast({
        title: 'Moderation failed',
        message: err instanceof Error ? err.message : 'Unable to update user status',
        variant: 'error',
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await mutations.deleteUser.mutateAsync(deleteTarget.id);
      showToast({ title: 'User soft-deleted', variant: 'success' });
      setDeleteTarget(null);
      setSelectedUser(null);
    } catch (err) {
      showToast({
        title: 'Delete failed',
        message: err instanceof Error ? err.message : 'Unable to delete user',
        variant: 'error',
      });
    }
  };

  const columns: LegacyColumnDef<UserItem, unknown>[] = [
    { accessorKey: 'fullName', header: 'Name', cell: (ctx) => String(ctx.getValue()) },
    { accessorKey: 'email', header: 'Email', cell: (ctx) => String(ctx.getValue()) },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) =>
        row.original.deletedAt ? (
          <Badge variant="danger">Deleted</Badge>
        ) : (
          <StatusIndicator status={STATUS_TO_INDICATOR[row.original.status]} />
        ),
    },
    {
      accessorKey: 'createdAt',
      header: 'Created',
      cell: (ctx) => new Date(String(ctx.getValue())).toLocaleDateString(),
    },
  ];

  const rows = usersQuery.data?.data ?? [];
  const meta = usersQuery.data?.meta;

  return (
    <PageContainer>
      <View testID="screen-users" style={{ gap: theme.spacing.lg }}>
        <PageHeader
          title="Users"
          subtitle="Search, filter, inspect, create, edit, suspend, block, delete, and restore users."
          actions={
            canCreate ? (
              <Button
                size="sm"
                leftIcon={<Plus size={16} color={theme.colors.primaryForeground} />}
                onPress={openCreateModal}
                testID="create-user-btn"
              >
                New User
              </Button>
            ) : undefined
          }
        />

        <Card>
          <View
            style={[
              styles.filtersRow,
              {
                flexDirection: isMobile ? 'column' : 'row',
                gap: theme.spacing.md,
                marginBottom: theme.spacing.lg,
              },
            ]}
          >
            <View style={{ flex: 2 }}>
              <SearchInput
                value={search}
                onChangeText={(text) => {
                  setSearch(text);
                  setPage(1);
                }}
                placeholder="Search by name, email, or external ID..."
                testID="users-search"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Select
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val);
                  setPage(1);
                }}
                options={[
                  { label: 'All Statuses', value: 'ALL' },
                  { label: 'Active', value: 'ACTIVE' },
                  { label: 'Suspended', value: 'SUSPENDED' },
                  { label: 'Blocked', value: 'BLOCKED' },
                ]}
                testID="users-status-filter"
              />
            </View>
            {canRestore && (
              <View style={styles.checkboxWrap}>
                <Checkbox
                  checked={includeDeleted}
                  onChange={(checked) => {
                    setIncludeDeleted(checked);
                    setPage(1);
                  }}
                  label="Include deleted"
                />
              </View>
            )}
            {(search.trim() !== '' || statusFilter !== 'ALL' || includeDeleted) && (
              <View style={styles.checkboxWrap}>
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<RotateCcw size={14} color={theme.colors.textSecondary} />}
                  onPress={() => {
                    setSearch('');
                    setStatusFilter('ALL');
                    setIncludeDeleted(false);
                    setPage(1);
                  }}
                  testID="users-reset-filters"
                >
                  Reset
                </Button>
              </View>
            )}
          </View>

          <DataTable
            data={rows}
            columns={columns}
            loading={usersQuery.isLoading}
            error={usersQuery.error ? usersQuery.error.message : null}
            onRetry={() => void usersQuery.refetch()}
            onRowPress={(user) => setSelectedUser(user)}
            emptyTitle="No users found"
            emptyDescription="Adjust your search or filter criteria, or create a new user."
            testID="users-table"
          />

          {meta && (
            <Pagination
              page={meta.page}
              pageSize={meta.pageSize}
              total={meta.total}
              onPageChange={setPage}
              testID="users-pagination"
            />
          )}
        </Card>

        <Modal
          visible={Boolean(selectedUser)}
          onClose={() => setSelectedUser(null)}
          title={selectedUser?.fullName ?? 'User Details'}
          description={selectedUser?.email}
          size="md"
          footer={
            selectedUser && (
              <View style={[styles.modalActions, { gap: theme.spacing.sm }]}>
                {canUpdate && !selectedUser.deletedAt && (
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => {
                      const u = selectedUser;
                      setSelectedUser(null);
                      openEditModal(u);
                    }}
                  >
                    Edit
                  </Button>
                )}
                {canModerate && !selectedUser.deletedAt && selectedUser.status !== 'ACTIVE' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={mutations.activateUser.isPending}
                    onPress={async () => {
                      try {
                        await mutations.activateUser.mutateAsync({ id: selectedUser.id });
                        showToast({ title: 'User activated', variant: 'success' });
                        setSelectedUser(null);
                      } catch (err) {
                        showToast({
                          title: 'Activation failed',
                          message: err instanceof Error ? err.message : 'Unable to activate user',
                          variant: 'error',
                        });
                      }
                    }}
                  >
                    Activate
                  </Button>
                )}
                {canModerate && !selectedUser.deletedAt && selectedUser.status !== 'SUSPENDED' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => {
                      setModerationTarget({ user: selectedUser, action: 'suspend' });
                      setSelectedUser(null);
                    }}
                  >
                    Suspend
                  </Button>
                )}
                {canModerate && !selectedUser.deletedAt && selectedUser.status !== 'BLOCKED' && (
                  <Button
                    size="sm"
                    variant="danger"
                    onPress={() => {
                      setModerationTarget({ user: selectedUser, action: 'block' });
                      setSelectedUser(null);
                    }}
                  >
                    Block
                  </Button>
                )}
                {canDelete && !selectedUser.deletedAt && (
                  <Button size="sm" variant="danger" onPress={() => setDeleteTarget(selectedUser)}>
                    Delete
                  </Button>
                )}
                {canRestore && selectedUser.deletedAt && (
                  <Button
                    size="sm"
                    variant="primary"
                    loading={mutations.restoreUser.isPending}
                    onPress={async () => {
                      try {
                        await mutations.restoreUser.mutateAsync({ id: selectedUser.id });
                        showToast({ title: 'User restored', variant: 'success' });
                        setSelectedUser(null);
                      } catch (err) {
                        showToast({
                          title: 'Restore failed',
                          message: err instanceof Error ? err.message : 'Unable to restore user',
                          variant: 'error',
                        });
                      }
                    }}
                  >
                    Restore
                  </Button>
                )}
              </View>
            )
          }
        >
          {selectedUser && (
            <View style={{ gap: theme.spacing.sm }}>
              <Text style={{ color: theme.colors.textSecondary }}>ID: {selectedUser.id}</Text>
              <Text style={{ color: theme.colors.textSecondary }}>
                External User ID: {selectedUser.externalUserId ?? 'Not linked'}
              </Text>
              <Text style={{ color: theme.colors.textSecondary }}>
                Status: {selectedUser.deletedAt ? 'SOFT_DELETED' : selectedUser.status}
              </Text>
              {selectedUser.statusReason && (
                <Text style={{ color: theme.colors.textMuted }}>
                  Reason: {selectedUser.statusReason}
                </Text>
              )}
            </View>
          )}
        </Modal>

        <Modal
          visible={formModalOpen}
          onClose={() => setFormModalOpen(false)}
          title={editingUser ? 'Edit User' : 'Create User'}
          footer={
            <>
              <Button variant="outline" size="sm" onPress={() => setFormModalOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                loading={mutations.createUser.isPending || mutations.updateUser.isPending}
                onPress={() => void handleSaveUser()}
                testID="save-user-submit"
              >
                Save
              </Button>
            </>
          }
        >
          <View style={{ gap: theme.spacing.md }}>
            <Input
              label="Full Name"
              required
              value={formName}
              onChangeText={(val) => {
                setFormName(val);
                if (formErrors.fullName)
                  setFormErrors((prev) => ({ ...prev, fullName: undefined }));
              }}
              placeholder="Jane Doe"
              error={formErrors.fullName}
              testID="user-form-name"
            />
            <Input
              label="Email"
              required
              value={formEmail}
              onChangeText={(val) => {
                setFormEmail(val);
                if (formErrors.email) setFormErrors((prev) => ({ ...prev, email: undefined }));
              }}
              placeholder="jane@example.com"
              autoCapitalize="none"
              error={formErrors.email}
              testID="user-form-email"
            />
            {!editingUser && (
              <Input
                label="External User ID (optional)"
                value={formExternalId}
                onChangeText={setFormExternalId}
                placeholder="Existing app user ID"
              />
            )}
          </View>
        </Modal>

        <Modal
          visible={Boolean(moderationTarget)}
          onClose={() => setModerationTarget(null)}
          title={moderationTarget?.action === 'block' ? 'Block User' : 'Suspend User'}
          size="sm"
          footer={
            <>
              <Button variant="outline" size="sm" onPress={() => setModerationTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={moderationReason.trim().length < 3}
                onPress={() => void handleModerationSubmit()}
              >
                Confirm
              </Button>
            </>
          }
        >
          <Input
            label="Reason"
            required
            value={moderationReason}
            onChangeText={setModerationReason}
            placeholder="Provide reason (min 3 characters)"
          />
        </Modal>

        <ConfirmDialog
          visible={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => void handleDeleteConfirm()}
          title="Soft Delete User"
          message={`Are you sure you want to soft-delete ${deleteTarget?.email ?? 'this user'}?`}
          confirmLabel="Soft Delete"
          loading={mutations.deleteUser.isPending}
        />
      </View>
    </PageContainer>
  );
}

const styles = StyleSheet.create({
  filtersRow: {
    alignItems: 'center',
  },
  checkboxWrap: {
    justifyContent: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
  },
});
