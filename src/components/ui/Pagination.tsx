import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/hooks/useTheme';

export interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  testID?: string;
}

export function Pagination({ page, pageSize, total, onPageChange, testID }: PaginationProps) {
  const { theme } = useTheme();
  const { isMobile } = useResponsive();
  const { colors, radii, spacing, typography, fontWeights } = theme;

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startItem = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, total);

  const canPrev = safePage > 1;
  const canNext = safePage < totalPages;

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        isMobile ? styles.mobileStack : styles.desktopRow,
        {
          paddingVertical: spacing.md,
          gap: spacing.md,
        },
      ]}
    >
      <Text
        style={{
          color: colors.textMuted,
          fontSize: typography.sm.fontSize,
          lineHeight: typography.sm.lineHeight,
        }}
      >
        {total === 0 ? 'No results' : `Showing ${startItem}–${endItem} of ${total}`}
      </Text>

      <View style={[styles.controls, { gap: spacing.xs }]}>
        <Pressable
          onPress={canPrev ? () => onPageChange(safePage - 1) : undefined}
          disabled={!canPrev}
          accessibilityRole="button"
          accessibilityLabel="Previous page"
          testID={testID ? `${testID}-prev` : 'pagination-prev'}
          style={({ hovered }) => [
            styles.navBtn,
            {
              borderRadius: radii.md,
              borderColor: colors.borderStrong,
              backgroundColor: hovered && canPrev ? colors.surfaceMuted : colors.surface,
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xs + 2,
              opacity: canPrev ? 1 : 0.45,
            },
          ]}
        >
          <ChevronLeft size={16} color={colors.textPrimary} />
          <Text
            style={{
              color: colors.textPrimary,
              fontSize: typography.sm.fontSize,
              fontWeight: fontWeights.medium,
            }}
          >
            Previous
          </Text>
        </Pressable>

        <Text
          style={{
            color: colors.textSecondary,
            fontSize: typography.sm.fontSize,
            fontWeight: fontWeights.medium,
            paddingHorizontal: spacing.sm,
          }}
        >
          Page {safePage} of {totalPages}
        </Text>

        <Pressable
          onPress={canNext ? () => onPageChange(safePage + 1) : undefined}
          disabled={!canNext}
          accessibilityRole="button"
          accessibilityLabel="Next page"
          testID={testID ? `${testID}-next` : 'pagination-next'}
          style={({ hovered }) => [
            styles.navBtn,
            {
              borderRadius: radii.md,
              borderColor: colors.borderStrong,
              backgroundColor: hovered && canNext ? colors.surfaceMuted : colors.surface,
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xs + 2,
              opacity: canNext ? 1 : 0.45,
            },
          ]}
        >
          <Text
            style={{
              color: colors.textPrimary,
              fontSize: typography.sm.fontSize,
              fontWeight: fontWeights.medium,
            }}
          >
            Next
          </Text>
          <ChevronRight size={16} color={colors.textPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  desktopRow: {
    flexDirection: 'row',
  },
  mobileStack: {
    flexDirection: 'column',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    cursor: 'pointer',
  },
});
