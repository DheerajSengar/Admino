import { RotateCcw, Save, Shield, ShieldAlert, ShieldCheck } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PageContainer, PageHeader } from '@/components/layout/PageHeader';
import { Badge, Button, Card, Checkbox, ErrorState, Spinner } from '@/components/ui';
import { usePermissionsList, useRoleMutations, useRolesList } from '@/hooks/useAdminQueries';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import type { PermissionItem, RoleItem } from '@/types/api';
import { ADMIN_ROLES, type AdminRole } from '@/types/rbac';

const MODULE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  users: 'Users',
  admins: 'Administrators',
  roles: 'Roles & Permissions',
  notifications: 'Notifications',
  audit: 'Activity & Audit Logs',
  settings: 'Settings',
  profile: 'Profile',
};

function formatModuleTitle(prefix: string): string {
  return (
    MODULE_LABELS[prefix] ?? prefix.charAt(0).toUpperCase() + prefix.slice(1).replace(/[_-]/g, ' ')
  );
}

function formatPermissionLabel(key: string): string {
  const [, action = key] = key.split(':');
  return action
    .split(/[_-]/g)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function getRoleIcon(code: AdminRole, color: string) {
  if (code === ADMIN_ROLES.SUPER_ADMIN) {
    return <ShieldAlert size={18} color={color} />;
  }
  if (code === ADMIN_ROLES.ADMIN) {
    return <ShieldCheck size={18} color={color} />;
  }
  return <Shield size={18} color={color} />;
}

function areKeySetsEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const setB = new Set(b);
  return a.every((k) => setB.has(k));
}

export function RolesScreen() {
  useDocumentTitle('Roles & Permissions');
  const { theme } = useTheme();
  const { isMobile } = useResponsive();
  const { showToast } = useToast();

  const rolesQuery = useRolesList();
  const permsQuery = usePermissionsList();
  const { updateRolePermissions } = useRoleMutations();

  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [draftMap, setDraftMap] = useState<Record<string, string[]>>({});
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);

  const roles = useMemo(() => rolesQuery.data ?? [], [rolesQuery.data]);
  const permissions = useMemo(() => permsQuery.data ?? [], [permsQuery.data]);

  const activeRole: RoleItem | undefined = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) ?? roles[0],
    [roles, selectedRoleId],
  );

  const groupedPermissions = useMemo(() => {
    const groups = new Map<string, PermissionItem[]>();
    for (const perm of permissions) {
      const [prefix = 'general'] = perm.key.split(':');
      const existing = groups.get(prefix) ?? [];
      existing.push(perm);
      groups.set(prefix, existing);
    }
    return Array.from(groups.entries()).map(([prefix, items]) => ({
      prefix,
      title: formatModuleTitle(prefix),
      items,
    }));
  }, [permissions]);

  const getDefaultKeys = (role: RoleItem) => role.rolePermissions.map((rp) => rp.permission.key);

  const getSelectedKeys = (role: RoleItem) => draftMap[role.id] ?? getDefaultKeys(role);

  const togglePermission = (role: RoleItem, key: string) => {
    const fallback = getDefaultKeys(role);
    setDraftMap((prev) => {
      const current = prev[role.id] ?? fallback;
      const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
      return { ...prev, [role.id]: next };
    });
  };

  const toggleGroup = (role: RoleItem, groupItems: PermissionItem[], enableAll: boolean) => {
    const fallback = getDefaultKeys(role);
    const groupKeys = groupItems.map((p) => p.key);
    setDraftMap((prev) => {
      const current = prev[role.id] ?? fallback;
      const next = enableAll
        ? Array.from(new Set([...current, ...groupKeys]))
        : current.filter((k) => !groupKeys.includes(k));
      return { ...prev, [role.id]: next };
    });
  };

  const resetRoleDraft = (roleId: string) => {
    setDraftMap((prev) => {
      const copy = { ...prev };
      delete copy[roleId];
      return copy;
    });
  };

  const handleSaveRole = async (role: RoleItem) => {
    const permissionKeys = getSelectedKeys(role);
    if (permissionKeys.length === 0) {
      showToast({
        title: 'At least one permission required',
        message: 'A role must have at least one active permission.',
        variant: 'error',
      });
      return;
    }

    setSavingRoleId(role.id);
    try {
      await updateRolePermissions.mutateAsync({
        roleId: role.id,
        permissionKeys,
      });
      resetRoleDraft(role.id);
      showToast({
        title: 'Permissions saved',
        message: `${role.name} permissions updated.`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Update failed',
        message: err instanceof Error ? err.message : 'Unable to save role permissions',
        variant: 'error',
      });
    } finally {
      setSavingRoleId(null);
    }
  };

  const { colors, radii, spacing, typography, fontWeights } = theme;
  const activeDefaultKeys = activeRole ? getDefaultKeys(activeRole) : [];
  const activeSelectedKeys = activeRole ? getSelectedKeys(activeRole) : [];
  const isDirty = activeRole ? !areKeySetsEqual(activeSelectedKeys, activeDefaultKeys) : false;

  return (
    <PageContainer>
      <View testID="screen-roles" style={{ gap: spacing.lg }}>
        <PageHeader
          title="Roles & Permissions"
          subtitle="Select a role to view and configure its access permissions."
        />

        {(rolesQuery.isLoading || permsQuery.isLoading) && (
          <Spinner label="Loading roles and permissions..." />
        )}

        {(rolesQuery.error || permsQuery.error) && (
          <ErrorState
            message={
              rolesQuery.error?.message ?? permsQuery.error?.message ?? 'Failed to load RBAC matrix'
            }
            onRetry={() => {
              void rolesQuery.refetch();
              void permsQuery.refetch();
            }}
          />
        )}

        {roles.length > 0 && activeRole && (
          <>
            <View
              style={[
                styles.roleTabsRow,
                {
                  flexDirection: isMobile ? 'column' : 'row',
                  gap: spacing.md,
                },
              ]}
            >
              {roles.map((role) => {
                const isActive = role.id === activeRole.id;
                const roleSelectedCount = getSelectedKeys(role).length;
                const roleDirty = !areKeySetsEqual(getSelectedKeys(role), getDefaultKeys(role));

                return (
                  <Pressable
                    key={role.id}
                    onPress={() => setSelectedRoleId(role.id)}
                    style={[
                      styles.roleTabCard,
                      {
                        backgroundColor: isActive ? colors.primarySubtle : colors.surface,
                        borderColor: isActive ? colors.primary : colors.border,
                        borderRadius: radii.lg,
                        padding: spacing.md,
                        gap: spacing.xs,
                      },
                    ]}
                  >
                    <View style={styles.roleTabHeader}>
                      <View style={[styles.roleTabTitleRow, { gap: spacing.xs }]}>
                        {getRoleIcon(role.code, isActive ? colors.primary : colors.textSecondary)}
                        <Text
                          style={{
                            color: isActive ? colors.primary : colors.textPrimary,
                            fontSize: typography.md.fontSize,
                            fontWeight: fontWeights.semibold,
                          }}
                        >
                          {role.name}
                        </Text>
                      </View>
                      {roleDirty ? (
                        <Badge variant="warning">Unsaved</Badge>
                      ) : (
                        <Badge variant={isActive ? 'primary' : 'neutral'}>
                          {role._count.adminRoles}{' '}
                          {role._count.adminRoles === 1 ? 'admin' : 'admins'}
                        </Badge>
                      )}
                    </View>
                    <Text
                      style={{
                        color: colors.textSecondary,
                        fontSize: typography.xs.fontSize,
                      }}
                    >
                      {roleSelectedCount} of {permissions.length} permissions enabled
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Card
              title={activeRole.name}
              subtitle={
                activeRole.description ?? 'Configure module-level permissions for this role.'
              }
              headerAction={
                <View style={[styles.headerActions, { gap: spacing.sm }]}>
                  {isDirty && (
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<RotateCcw size={14} color={colors.textPrimary} />}
                      onPress={() => resetRoleDraft(activeRole.id)}
                    >
                      Reset
                    </Button>
                  )}
                  <Button
                    size="sm"
                    disabled={!isDirty}
                    loading={savingRoleId === activeRole.id && updateRolePermissions.isPending}
                    leftIcon={<Save size={14} color={colors.primaryForeground} />}
                    onPress={() => void handleSaveRole(activeRole)}
                  >
                    Save Changes
                  </Button>
                </View>
              }
            >
              <View style={[styles.groupsGrid, { gap: spacing.md }]}>
                {groupedPermissions.map((group) => {
                  const allInGroupChecked = group.items.every((item) =>
                    activeSelectedKeys.includes(item.key),
                  );
                  return (
                    <View
                      key={group.prefix}
                      style={[
                        styles.groupCard,
                        {
                          borderColor: colors.border,
                          backgroundColor: colors.surfaceMuted,
                          borderRadius: radii.md,
                          padding: spacing.md,
                          gap: spacing.sm,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.groupHeader,
                          {
                            borderBottomColor: colors.border,
                            paddingBottom: spacing.xs,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: colors.textPrimary,
                            fontSize: typography.sm.fontSize,
                            fontWeight: fontWeights.semibold,
                          }}
                        >
                          {group.title}
                        </Text>
                        <Pressable
                          onPress={() => toggleGroup(activeRole, group.items, !allInGroupChecked)}
                        >
                          <Text
                            style={{
                              color: colors.primary,
                              fontSize: typography.xs.fontSize,
                              fontWeight: fontWeights.medium,
                            }}
                          >
                            {allInGroupChecked ? 'Clear' : 'Select all'}
                          </Text>
                        </Pressable>
                      </View>

                      <View style={{ gap: spacing.sm }}>
                        {group.items.map((perm) => (
                          <Checkbox
                            key={perm.id}
                            checked={activeSelectedKeys.includes(perm.key)}
                            onChange={() => togglePermission(activeRole, perm.key)}
                            label={formatPermissionLabel(perm.key)}
                            description={perm.description ?? perm.key}
                          />
                        ))}
                      </View>
                    </View>
                  );
                })}
              </View>
            </Card>
          </>
        )}
      </View>
    </PageContainer>
  );
}

const styles = StyleSheet.create({
  roleTabsRow: {
    width: '100%',
  },
  roleTabCard: {
    flex: 1,
    borderWidth: 1,
  },
  roleTabHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roleTabTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  groupsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  groupCard: {
    minWidth: 260,
    flexGrow: 1,
    flexBasis: '30%',
    borderWidth: 1,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
});
