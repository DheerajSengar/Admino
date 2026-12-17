import { flexRender, type SortingState } from '@tanstack/react-table';
import {
  getCoreRowModel,
  getSortedRowModel,
  useLegacyTable,
  type LegacyColumnDef,
} from '@tanstack/react-table/legacy';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Skeleton } from '@/components/ui/Spinner';
import { EmptyState, ErrorState } from '@/components/ui/StateDisplay';
import { useTheme } from '@/hooks/useTheme';

export interface DataTableProps<TData extends object> {
  data: TData[];
  columns: LegacyColumnDef<TData, unknown>[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowPress?: (row: TData) => void;
  minWidth?: number;
  testID?: string;
}

export function DataTable<TData extends object>({
  data,
  columns,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items to display right now.',
  onRowPress,
  minWidth = 640,
  testID,
}: DataTableProps<TData>) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography, fontWeights, shadows } = theme;
  const [sorting, setSorting] = useState<SortingState>([]);

  const table = useLegacyTable<TData>({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={onRetry}
        testID={testID ? `${testID}-error` : undefined}
      />
    );
  }

  if (loading) {
    return (
      <View
        testID={testID ? `${testID}-loading` : undefined}
        style={[
          styles.tableContainer,
          shadows.sm,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radii.lg,
            padding: spacing.lg,
            gap: spacing.md,
          },
        ]}
      >
        {[0, 1, 2, 3].map((rowIdx) => (
          <Skeleton key={rowIdx} height={36} borderRadius={radii.sm} />
        ))}
      </View>
    );
  }

  if (data.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        testID={testID ? `${testID}-empty` : undefined}
      />
    );
  }

  return (
    <View
      testID={testID}
      style={[
        styles.tableContainer,
        shadows.sm,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radii.lg,
        },
      ]}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ minWidth, width: '100%' }}>
          {table.getHeaderGroups().map((headerGroup) => (
            <View
              key={headerGroup.id}
              style={[
                styles.headerRow,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderBottomColor: colors.border,
                },
              ]}
            >
              {headerGroup.headers.map((header) => {
                const canSort = header.column.getCanSort();
                const sorted = header.column.getIsSorted();
                const colSize = header.column.getSize();
                return (
                  <Pressable
                    key={header.id}
                    disabled={!canSort}
                    onPress={canSort ? header.column.getToggleSortingHandler() : undefined}
                    accessibilityRole={canSort ? 'button' : undefined}
                    style={[
                      styles.cell,
                      styles.headerCell,
                      {
                        flex: colSize,
                        paddingHorizontal: spacing.lg,
                        paddingVertical: spacing.md,
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        color: colors.textSecondary,
                        fontSize: typography.xs.fontSize,
                        lineHeight: typography.xs.lineHeight,
                        fontWeight: fontWeights.semibold,
                      }}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </Text>
                    {canSort && (
                      <View>
                        {sorted === 'asc' ? (
                          <ArrowUp size={13} color={colors.primary} />
                        ) : sorted === 'desc' ? (
                          <ArrowDown size={13} color={colors.primary} />
                        ) : (
                          <ArrowUpDown size={13} color={colors.textMuted} />
                        )}
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          ))}

          {table.getRowModel().rows.map((row) => (
            <Pressable
              key={row.id}
              onPress={onRowPress ? () => onRowPress(row.original) : undefined}
              disabled={!onRowPress}
              style={({ hovered }) => [
                styles.dataRow,
                {
                  borderBottomColor: colors.border,
                  backgroundColor: hovered && onRowPress ? colors.surfaceMuted : colors.surface,
                },
              ]}
            >
              {row.getVisibleCells().map((cell) => {
                const colSize = cell.column.getSize();
                const rendered = flexRender(cell.column.columnDef.cell, cell.getContext());
                const isPrimitive = typeof rendered === 'string' || typeof rendered === 'number';
                return (
                  <View
                    key={cell.id}
                    style={[
                      styles.cell,
                      {
                        flex: colSize,
                        paddingHorizontal: spacing.lg,
                        paddingVertical: spacing.md,
                      },
                    ]}
                  >
                    {isPrimitive ? (
                      <Text
                        numberOfLines={2}
                        style={{
                          color: colors.textPrimary,
                          fontSize: typography.sm.fontSize,
                          lineHeight: typography.sm.lineHeight,
                        }}
                      >
                        {rendered}
                      </Text>
                    ) : (
                      rendered
                    )}
                  </View>
                );
              })}
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  tableContainer: {
    borderWidth: 1,
    overflow: 'hidden',
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  dataRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  cell: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  headerCell: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 6,
  },
});
