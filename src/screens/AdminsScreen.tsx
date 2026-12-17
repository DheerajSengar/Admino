import { type LegacyColumnDef } from '@tanstack/react-table/legacy';
import { UserPlus } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { PageContainer, PageHeader } from '@/components/layout/PageHeader';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  DataTable,
  Input,
  Modal,
  Pagination,
  Select,
} from '@/components/ui';
import { useAdminMutations, useAdminsList } from '@/hooks/useAdminQueries';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import type { AdminItem, AdminStatus } from '@/types/api';
import { ADMIN_ROLES, type AdminRole } from '@/types/rbac';

const ALL_ROLES: AdminRole[] = [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.ADMIN, ADMIN_ROLES.MODERATOR];

export function AdminsScreen() {
  useDocumentTitle('Administrators');
  const { theme } = useTheme();
  const { showToast } = useToast();
  const [page, setPage] = useState(1);

  const adminsQuery = useAdminsList({ page, pageSize: 10 });
  const mutations = useAdminMutations();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRoles, setInviteRoles] = useState<AdminRole[]>([ADMIN_ROLES.MODERATOR]);
  const [createdSetupToken, setCreatedSetupToken] = useState<string | null>(null);

  const [editingAdmin, setEditingAdmin] = useState<AdminItem | null>(null);
  const [editRoles, setEditRoles] = useState<AdminRole[]>([]);
  const [editStatus, setEditStatus] = useState<AdminStatus>('ACTIVE');

  const toggleRoleInList = (list: AdminRole[], role: AdminRole): AdminRole[] =>
    list.includes(role) ? list.filter((r) => r !== role) : [...list, role];

  const handleInvite = async () => {
    try {
      const res = await mutations.inviteAdmin.mutateAsync({
        email: inviteEmail.trim(),
        fullName: inviteName.trim(),
        roles: inviteRoles,
      });
      setCreatedSetupToken(res.data.setupToken);
      showToast({ title: 'Administrator invited', variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Invite failed',
        message: err instanceof Error ? err.message : 'Unable to invite administrator',
        variant: 'error',
      });
    }
  };

  const handleSaveAdmin = async () => {
    if (!editingAdmin) return;
    try {
      await mutations.updateRoles.mutateAsync({ id: editingAdmin.id, roles: editRoles });
      if (editStatus !== editingAdmin.status) {
        await mutations.updateStatus.mutateAsync({ id: editingAdmin.id, status: editStatus });
      }
      showToast({ title: 'Administrator updated', variant: 'success' });
      setEditingAdmin(null);
    } catch (err) {
      showToast({
        title: 'Update failed',
        message: err instanceof Error ? err.message : 'Unable to update administrator',
        variant: 'error',
      });
    }
  };

  const columns: LegacyColumnDef<AdminItem, unknown>[] = [
    { accessorKey: 'fullName', header: 'Name', cell: (ctx) => String(ctx.getValue()) },
    { accessorKey: 'email', header: 'Email', cell: (ctx) => String(ctx.getValue()) },
    {
      id: 'roles',
      header: 'Roles',
      cell: ({ row }) => row.original.adminRoles.map((ar) => ar.role.code).join(', '),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'ACTIVE' ? 'success' : 'warning'}>
          {row.original.status}
        </Badge>
      ),
    },
  ];

  const meta = adminsQuery.data?.meta;

  return (
    <PageContainer>
      <View testID="screen-admins" style={{ gap: theme.spacing.lg }}>
        <PageHeader
          title="Administrators"
          subtitle="Invite administrators, assign multi-role RBAC access, and manage account status."
          actions={
            <Button
              size="sm"
              leftIcon={<UserPlus size={16} color={theme.colors.primaryForeground} />}
              onPress={() => {
                setCreatedSetupToken(null);
                setInviteEmail('');
                setInviteName('');
                setInviteRoles([ADMIN_ROLES.MODERATOR]);
                setInviteOpen(true);
              }}
              testID="invite-admin-btn"
            >
              Invite Admin
            </Button>
          }
        />

        <Card>
          <DataTable
            data={adminsQuery.data?.data ?? []}
            columns={columns}
            loading={adminsQuery.isLoading}
            error={adminsQuery.error ? adminsQuery.error.message : null}
            onRetry={() => void adminsQuery.refetch()}
            onRowPress={(admin) => {
              setEditingAdmin(admin);
              setEditRoles(admin.adminRoles.map((ar) => ar.role.code));
              setEditStatus(admin.status);
            }}
            testID="admins-table"
          />

          {meta && (
            <Pagination
              page={meta.page}
              pageSize={meta.pageSize}
              total={meta.total}
              onPageChange={setPage}
            />
          )}
        </Card>

        <Modal
          visible={inviteOpen}
          onClose={() => setInviteOpen(false)}
          title="Invite Administrator"
          footer={
            !createdSetupToken ? (
              <>
                <Button variant="outline" size="sm" onPress={() => setInviteOpen(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  loading={mutations.inviteAdmin.isPending}
                  onPress={() => void handleInvite()}
                >
                  Send Invite
                </Button>
              </>
            ) : (
              <Button size="sm" onPress={() => setInviteOpen(false)}>
                Done
              </Button>
            )
          }
        >
          {createdSetupToken ? (
            <View style={{ gap: theme.spacing.sm }}>
              <Text style={{ color: theme.colors.textPrimary, fontWeight: '600' }}>
                One-Time Setup Token (share securely with the invited admin):
              </Text>
              <Text style={{ color: theme.colors.primary }}>{createdSetupToken}</Text>
            </View>
          ) : (
            <View style={{ gap: theme.spacing.md }}>
              <Input
                label="Full Name"
                required
                value={inviteName}
                onChangeText={setInviteName}
                placeholder="Alex Morgan"
              />
              <Input
                label="Email"
                required
                value={inviteEmail}
                onChangeText={setInviteEmail}
                placeholder="alex@company.com"
                autoCapitalize="none"
              />
              <View style={{ gap: theme.spacing.xs }}>
                <Text style={{ color: theme.colors.textSecondary }}>Assign Roles</Text>
                {ALL_ROLES.map((role) => (
                  <Checkbox
                    key={role}
                    checked={inviteRoles.includes(role)}
                    onChange={() => setInviteRoles((prev) => toggleRoleInList(prev, role))}
                    label={role}
                  />
                ))}
              </View>
            </View>
          )}
        </Modal>

        <Modal
          visible={Boolean(editingAdmin)}
          onClose={() => setEditingAdmin(null)}
          title={`Manage ${editingAdmin?.fullName ?? 'Admin'}`}
          description={editingAdmin?.email}
          footer={
            <>
              <Button variant="outline" size="sm" onPress={() => setEditingAdmin(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                loading={mutations.updateRoles.isPending || mutations.updateStatus.isPending}
                onPress={() => void handleSaveAdmin()}
              >
                Save Changes
              </Button>
            </>
          }
        >
          <View style={{ gap: theme.spacing.md }}>
            <Select
              label="Account Status"
              value={editStatus}
              onChange={(v) => setEditStatus(v as AdminStatus)}
              options={[
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Suspended', value: 'SUSPENDED' },
                { label: 'Disabled', value: 'DISABLED' },
              ]}
            />
            <View style={{ gap: theme.spacing.xs }}>
              <Text style={{ color: theme.colors.textSecondary }}>Assigned Roles</Text>
              {ALL_ROLES.map((role) => (
                <Checkbox
                  key={role}
                  checked={editRoles.includes(role)}
                  onChange={() => setEditRoles((prev) => toggleRoleInList(prev, role))}
                  label={role}
                />
              ))}
            </View>
          </View>
        </Modal>
      </View>
    </PageContainer>
  );
}
