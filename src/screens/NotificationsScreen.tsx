import { type LegacyColumnDef } from '@tanstack/react-table/legacy';
import { BellPlus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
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
import {
  useNotificationMutations,
  useNotificationsList,
  useUsersList,
} from '@/hooks/useAdminQueries';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import type { NotificationItem } from '@/types/api';

const CATEGORY_OPTIONS = [
  { label: 'Admin Alert', value: 'ADMIN_ALERT' },
  { label: 'System Notice', value: 'SYSTEM' },
  { label: 'Security Alert', value: 'SECURITY' },
  { label: 'Account Update', value: 'ACCOUNT_UPDATE' },
] as const;

export function NotificationsScreen() {
  useDocumentTitle('Notifications');
  const { theme } = useTheme();
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [manualIdsText, setManualIdsText] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [category, setCategory] = useState('ADMIN_ALERT');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const canWrite = hasPermission('notifications:write');
  const canReadUsers = hasPermission('users:read');
  const notifQuery = useNotificationsList({ page, pageSize: 10, unreadOnly });
  const usersQuery = useUsersList({
    page: 1,
    pageSize: 50,
    includeDeleted: false,
  });
  const mutations = useNotificationMutations();

  const availableUsers = useMemo(
    () => (canReadUsers ? (usersQuery.data?.data ?? []) : []),
    [canReadUsers, usersQuery.data?.data],
  );

  const filteredUsers = useMemo(() => {
    const q = userFilter.trim().toLowerCase();
    if (!q) return availableUsers;
    return availableUsers.filter(
      (u) => u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
    );
  }, [availableUsers, userFilter]);

  const toggleUser = (userId: string, checked: boolean) => {
    setSelectedUserIds((prev) =>
      checked
        ? prev.includes(userId)
          ? prev
          : [...prev, userId]
        : prev.filter((id) => id !== userId),
    );
  };

  const allFilteredSelected =
    filteredUsers.length > 0 && filteredUsers.every((u) => selectedUserIds.includes(u.id));

  const toggleSelectAll = (checked: boolean) => {
    if (checked) {
      const merged = new Set([...selectedUserIds, ...filteredUsers.map((u) => u.id)]);
      setSelectedUserIds(Array.from(merged));
    } else {
      const filteredSet = new Set(filteredUsers.map((u) => u.id));
      setSelectedUserIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    }
  };

  const resetModal = () => {
    setDispatchOpen(false);
    setFormError(null);
    setSelectedUserIds([]);
    setManualIdsText('');
    setUserFilter('');
    setCategory('ADMIN_ALERT');
    setTitle('');
    setBody('');
  };

  const handleDispatch = async () => {
    setFormError(null);
    const manualIds = manualIdsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const recipientIds = Array.from(new Set([...selectedUserIds, ...manualIds]));

    if (recipientIds.length === 0) {
      setFormError('Select at least one recipient user.');
      return;
    }
    if (title.trim().length < 2) {
      setFormError('Title must be at least 2 characters.');
      return;
    }
    if (body.trim().length < 2) {
      setFormError('Message body must be at least 2 characters.');
      return;
    }

    try {
      const res = await mutations.dispatch.mutateAsync({
        recipientIds,
        title: title.trim(),
        body: body.trim(),
        category,
      });
      showToast({
        title: 'Notification dispatched',
        message: `Saved for ${res.data.createdCount} recipient(s)${
          res.data.fcmSent > 0 ? ` • ${res.data.fcmSent} FCM push sent` : ''
        }`,
        variant: 'success',
      });
      resetModal();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to send notification';
      setFormError(message);
      showToast({
        title: 'Dispatch failed',
        message,
        variant: 'error',
      });
    }
  };

  const columns: LegacyColumnDef<NotificationItem, unknown>[] = [
    {
      accessorKey: 'title',
      header: 'Notification',
      cell: ({ row }) => (
        <View style={{ gap: 2 }}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.sm.fontSize,
              fontWeight: theme.fontWeights.semibold,
            }}
          >
            {row.original.title}
          </Text>
          <Text
            numberOfLines={1}
            style={{
              color: theme.colors.textSecondary,
              fontSize: theme.typography.xs.fontSize,
            }}
          >
            {row.original.body}
          </Text>
        </View>
      ),
    },
    {
      accessorKey: 'category',
      header: 'Category',
      cell: (ctx) => <Badge variant="neutral">{String(ctx.getValue())}</Badge>,
    },
    {
      id: 'recipient',
      header: 'Recipient',
      cell: ({ row }) => row.original.recipient?.email ?? row.original.recipientId,
    },
    {
      accessorKey: 'readAt',
      header: 'Status',
      cell: ({ row }) =>
        row.original.readAt ? (
          <Badge variant="neutral">Read</Badge>
        ) : (
          <Badge variant="primary">Unread</Badge>
        ),
    },
    {
      accessorKey: 'createdAt',
      header: 'Sent',
      cell: (ctx) => new Date(String(ctx.getValue())).toLocaleString(),
    },
  ];

  const meta = notifQuery.data?.meta;

  return (
    <PageContainer>
      <View testID="screen-notifications" style={{ gap: theme.spacing.lg }}>
        <PageHeader
          title="Notifications"
          subtitle="Manage user notifications and Firebase Cloud Messaging alerts."
          actions={
            canWrite ? (
              <Button
                size="sm"
                leftIcon={<BellPlus size={16} color={theme.colors.primaryForeground} />}
                onPress={() => setDispatchOpen(true)}
              >
                Send Notification
              </Button>
            ) : undefined
          }
        />

        <Card>
          <View style={{ marginBottom: theme.spacing.md }}>
            <Checkbox
              checked={unreadOnly}
              onChange={(checked) => {
                setUnreadOnly(checked);
                setPage(1);
              }}
              label="Show unread only"
            />
          </View>

          <DataTable
            data={notifQuery.data?.data ?? []}
            columns={columns}
            loading={notifQuery.isLoading}
            error={notifQuery.error ? notifQuery.error.message : null}
            onRetry={() => void notifQuery.refetch()}
            onRowPress={(item) => {
              if (!item.readAt) {
                void mutations.markAsRead.mutateAsync(item.id);
              }
            }}
            emptyTitle="No notifications"
            testID="notifications-table"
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
          visible={dispatchOpen}
          onClose={resetModal}
          title="Send Notification"
          footer={
            <>
              <Button variant="outline" size="sm" onPress={resetModal}>
                Cancel
              </Button>
              <Button
                size="sm"
                loading={mutations.dispatch.isPending}
                onPress={() => void handleDispatch()}
              >
                Send
              </Button>
            </>
          }
        >
          <View style={{ gap: theme.spacing.md }}>
            {formError && (
              <Text
                testID="notification-form-error"
                style={{
                  color: theme.colors.danger,
                  fontSize: theme.typography.sm.fontSize,
                }}
              >
                {formError}
              </Text>
            )}

            {canReadUsers ? (
              <View style={{ gap: theme.spacing.xs }}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.sm.fontSize,
                    fontWeight: theme.fontWeights.medium,
                  }}
                >
                  Recipients ({selectedUserIds.length} selected) *
                </Text>

                {availableUsers.length > 0 ? (
                  <>
                    <Input
                      value={userFilter}
                      onChangeText={setUserFilter}
                      placeholder="Filter users by name or email..."
                    />
                    <View
                      style={{
                        borderWidth: 1,
                        borderColor: theme.colors.border,
                        borderRadius: theme.radii.md,
                        padding: theme.spacing.sm,
                        gap: theme.spacing.xs,
                        maxHeight: 160,
                      }}
                    >
                      <Checkbox
                        checked={allFilteredSelected}
                        onChange={toggleSelectAll}
                        label={`Select all (${filteredUsers.length})`}
                      />
                      <ScrollView style={{ maxHeight: 120 }}>
                        <View style={{ gap: theme.spacing.xs, paddingTop: theme.spacing.xs }}>
                          {filteredUsers.map((u) => (
                            <Checkbox
                              key={u.id}
                              checked={selectedUserIds.includes(u.id)}
                              onChange={(checked) => toggleUser(u.id, checked)}
                              label={`${u.fullName} (${u.email})`}
                            />
                          ))}
                        </View>
                      </ScrollView>
                    </View>
                  </>
                ) : (
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: theme.typography.xs.fontSize,
                    }}
                  >
                    {usersQuery.isLoading
                      ? 'Loading users...'
                      : 'No active users found. Create a user first or enter UUIDs below.'}
                  </Text>
                )}
              </View>
            ) : (
              <Input
                label="Recipient User IDs (comma-separated UUIDs)"
                required
                value={manualIdsText}
                onChangeText={setManualIdsText}
                placeholder="uuid-1, uuid-2"
              />
            )}

            <Select
              label="Category"
              options={CATEGORY_OPTIONS}
              value={category}
              onChange={setCategory}
            />

            <Input
              label="Title"
              required
              value={title}
              onChangeText={setTitle}
              placeholder="System maintenance notice"
            />
            <Input
              label="Message Body"
              required
              value={body}
              onChangeText={setBody}
              placeholder="Write your notification message..."
              multiline
            />
          </View>
        </Modal>
      </View>
    </PageContainer>
  );
}
