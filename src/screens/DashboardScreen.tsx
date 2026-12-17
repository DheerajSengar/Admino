import { type LegacyColumnDef } from '@tanstack/react-table/legacy';
import { ArrowRight, ShieldCheck, UserCheck, UserMinus, Users, UserX } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { PageContainer, PageHeader } from '@/components/layout/PageHeader';
import { Badge, Button, Card, DataTable, StatCard } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { useDashboardActivity, useDashboardStats } from '@/hooks/useAdminQueries';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/hooks/useTheme';
import type { AuditLogItem } from '@/types/api';

const ACTIVITY_COLUMNS: LegacyColumnDef<AuditLogItem, unknown>[] = [
  {
    accessorKey: 'action',
    header: 'Action',
    size: 240,
    cell: (ctx) => <Badge variant="primary">{String(ctx.getValue())}</Badge>,
  },
  {
    id: 'actor',
    header: 'Actor',
    size: 220,
    cell: ({ row }) => row.original.actorAdmin?.email ?? 'System',
  },
  {
    accessorKey: 'targetType',
    header: 'Target',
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

export function DashboardScreen() {
  useDocumentTitle('Dashboard');
  const { theme } = useTheme();
  const { isMobile } = useResponsive();
  const navigate = useNavigate();
  const statsQuery = useDashboardStats();
  const activityQuery = useDashboardActivity(10);

  const stats = statsQuery.data;

  return (
    <PageContainer>
      <View testID="screen-dashboard" style={{ gap: theme.spacing.xl }}>
        <PageHeader
          title="Dashboard"
          subtitle="Real-time overview of managed users, admins, and recent audit activity."
          actions={
            <Button
              variant="primary"
              size="sm"
              rightIcon={<ArrowRight size={14} color={theme.colors.primaryForeground} />}
              onPress={() => navigate(ROUTES.USERS)}
            >
              Manage Users
            </Button>
          }
        />

        <View
          style={[
            styles.statsGrid,
            { gap: theme.spacing.lg, flexDirection: isMobile ? 'column' : 'row' },
          ]}
        >
          <View style={styles.statItem}>
            <StatCard
              label="Total Users"
              value={stats?.totalUsers ?? 0}
              loading={statsQuery.isLoading}
              icon={<Users size={18} color={theme.colors.primary} />}
              testID="stat-total-users"
            />
          </View>
          <View style={styles.statItem}>
            <StatCard
              label="Active Users"
              value={stats?.activeUsers ?? 0}
              loading={statsQuery.isLoading}
              icon={<UserCheck size={18} color={theme.colors.success} />}
            />
          </View>
          <View style={styles.statItem}>
            <StatCard
              label="Suspended"
              value={stats?.suspendedUsers ?? 0}
              loading={statsQuery.isLoading}
              icon={<UserMinus size={18} color={theme.colors.warning} />}
            />
          </View>
          <View style={styles.statItem}>
            <StatCard
              label="Blocked"
              value={stats?.blockedUsers ?? 0}
              loading={statsQuery.isLoading}
              icon={<UserX size={18} color={theme.colors.danger} />}
            />
          </View>
          <View style={styles.statItem}>
            <StatCard
              label="Active Admins"
              value={stats?.totalAdmins ?? 0}
              loading={statsQuery.isLoading}
              icon={<ShieldCheck size={18} color={theme.colors.info} />}
            />
          </View>
        </View>

        <Card
          title="Recent Activity"
          subtitle="Latest administrative actions recorded in Audit Logs"
          headerAction={
            <Button
              variant="ghost"
              size="sm"
              rightIcon={<ArrowRight size={14} color={theme.colors.textSecondary} />}
              onPress={() => navigate(ROUTES.ACTIVITY_LOGS)}
            >
              View All
            </Button>
          }
        >
          <DataTable
            data={activityQuery.data ?? []}
            columns={ACTIVITY_COLUMNS}
            minWidth={780}
            loading={activityQuery.isLoading}
            error={activityQuery.error ? activityQuery.error.message : null}
            onRetry={() => void activityQuery.refetch()}
            emptyTitle="No activity recorded yet"
            emptyDescription="Administrative actions will appear here as they occur."
            testID="dashboard-activity-table"
          />
        </Card>
      </View>
    </PageContainer>
  );
}

const styles = StyleSheet.create({
  statsGrid: {
    flexWrap: 'wrap',
    width: '100%',
  },
  statItem: {
    flex: 1,
    minWidth: 180,
  },
});
