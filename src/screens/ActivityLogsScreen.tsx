import { type LegacyColumnDef } from '@tanstack/react-table/legacy';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { PageContainer, PageHeader } from '@/components/layout/PageHeader';
import { Badge, Card, DataTable, Pagination, SearchInput, Select } from '@/components/ui';
import { useAuditLogsList } from '@/hooks/useAdminQueries';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/hooks/useTheme';
import type { AuditLogItem } from '@/types/api';

const COLUMNS: LegacyColumnDef<AuditLogItem, unknown>[] = [
  {
    accessorKey: 'action',
    header: 'Action',
    size: 240,
    cell: (ctx) => <Badge variant="info">{String(ctx.getValue())}</Badge>,
  },
  {
    id: 'actor',
    header: 'Actor Admin',
    size: 220,
    cell: ({ row }) => row.original.actorAdmin?.email ?? 'System',
  },
  {
    accessorKey: 'targetType',
    header: 'Target Type',
    size: 130,
    cell: (ctx) => String(ctx.getValue()),
  },
  {
    accessorKey: 'createdAt',
    header: 'Timestamp',
    size: 190,
    cell: (ctx) => new Date(String(ctx.getValue())).toLocaleString(),
  },
];

export function ActivityLogsScreen() {
  useDocumentTitle('Activity Logs');
  const { theme } = useTheme();
  const { isMobile } = useResponsive();

  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');
  const [targetType, setTargetType] = useState('ALL');

  const logsQuery = useAuditLogsList({
    page,
    pageSize: 15,
    action: actionFilter.trim() || undefined,
    targetType: targetType === 'ALL' ? undefined : targetType,
  });

  const meta = logsQuery.data?.meta;

  return (
    <PageContainer>
      <View testID="screen-activity-logs" style={{ gap: theme.spacing.lg }}>
        <PageHeader
          title="Activity Logs"
          subtitle="Immutable chronological audit trail of administrative actions."
        />

        <Card>
          <View
            style={[
              styles.filters,
              {
                flexDirection: isMobile ? 'column' : 'row',
                gap: theme.spacing.md,
                marginBottom: theme.spacing.lg,
              },
            ]}
          >
            <View style={{ flex: 2 }}>
              <SearchInput
                value={actionFilter}
                onChangeText={(text) => {
                  setActionFilter(text);
                  setPage(1);
                }}
                placeholder="Filter by action (e.g. USER_SUSPENDED)..."
              />
            </View>
            <View style={{ flex: 1 }}>
              <Select
                value={targetType}
                onChange={(val) => {
                  setTargetType(val);
                  setPage(1);
                }}
                options={[
                  { label: 'All Targets', value: 'ALL' },
                  { label: 'USER', value: 'USER' },
                  { label: 'ADMIN', value: 'ADMIN' },
                  { label: 'ROLE', value: 'ROLE' },
                  { label: 'NOTIFICATION', value: 'NOTIFICATION' },
                ]}
              />
            </View>
          </View>

          <DataTable
            data={logsQuery.data?.data ?? []}
            columns={COLUMNS}
            minWidth={780}
            loading={logsQuery.isLoading}
            error={logsQuery.error ? logsQuery.error.message : null}
            onRetry={() => void logsQuery.refetch()}
            emptyTitle="No audit logs found"
            testID="audit-logs-table"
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
      </View>
    </PageContainer>
  );
}

const styles = StyleSheet.create({
  filters: {
    alignItems: 'center',
  },
});
