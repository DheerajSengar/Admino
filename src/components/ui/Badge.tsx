import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

export type BadgeVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  showDot?: boolean;
  testID?: string;
}

export function Badge({ children, variant = 'neutral', showDot = false, testID }: BadgeProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography, fontWeights } = theme;

  const variantMap: Record<BadgeVariant, { bg: string; text: string; dot: string }> = {
    neutral: { bg: colors.surfaceMuted, text: colors.textSecondary, dot: colors.textMuted },
    primary: { bg: colors.primarySubtle, text: colors.primary, dot: colors.primary },
    success: { bg: colors.successSubtle, text: colors.successForeground, dot: colors.success },
    warning: { bg: colors.warningSubtle, text: colors.warningForeground, dot: colors.warning },
    danger: { bg: colors.dangerSubtle, text: colors.danger, dot: colors.danger },
    info: { bg: colors.infoSubtle, text: colors.infoForeground, dot: colors.info },
  };

  const palette = variantMap[variant];

  return (
    <View
      testID={testID}
      style={[
        styles.badge,
        {
          backgroundColor: palette.bg,
          borderRadius: radii.full,
          paddingHorizontal: spacing.sm + 2,
          paddingVertical: spacing.xxs + 1,
        },
      ]}
    >
      {showDot && <View style={[styles.dot, { backgroundColor: palette.dot }]} />}
      <Text
        style={{
          color: palette.text,
          fontSize: typography.xs.fontSize,
          lineHeight: typography.xs.lineHeight,
          fontWeight: fontWeights.semibold,
        }}
      >
        {children}
      </Text>
    </View>
  );
}

export type StatusType = 'active' | 'pending' | 'suspended' | 'blocked' | 'inactive';

export interface StatusIndicatorProps {
  status: StatusType;
  label?: string;
  testID?: string;
}

const STATUS_META: Record<StatusType, { variant: BadgeVariant; defaultLabel: string }> = {
  active: { variant: 'success', defaultLabel: 'Active' },
  pending: { variant: 'warning', defaultLabel: 'Pending' },
  suspended: { variant: 'warning', defaultLabel: 'Suspended' },
  blocked: { variant: 'danger', defaultLabel: 'Blocked' },
  inactive: { variant: 'neutral', defaultLabel: 'Inactive' },
};

export function StatusIndicator({ status, label, testID }: StatusIndicatorProps) {
  const meta = STATUS_META[status];
  return (
    <Badge variant={meta.variant} showDot testID={testID}>
      {label ?? meta.defaultLabel}
    </Badge>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 9999,
  },
});
