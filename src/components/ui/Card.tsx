import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Skeleton } from '@/components/ui/Spinner';
import { useTheme } from '@/hooks/useTheme';

export interface CardProps {
  title?: string;
  subtitle?: string;
  headerAction?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  elevated?: boolean;
  style?: ViewStyle;
  testID?: string;
}

export function Card({
  title,
  subtitle,
  headerAction,
  footer,
  children,
  elevated = false,
  style,
  testID,
}: CardProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography, fontWeights, shadows } = theme;

  return (
    <View
      testID={testID}
      style={[
        styles.card,
        elevated ? shadows.md : shadows.sm,
        {
          backgroundColor: elevated ? colors.surfaceElevated : colors.surface,
          borderColor: colors.border,
          borderRadius: radii.lg,
          padding: spacing.xl,
        },
        style,
      ]}
    >
      {(title || subtitle || headerAction) && (
        <View style={[styles.header, { marginBottom: spacing.md }]}>
          <View style={styles.headerText}>
            {title && (
              <Text
                style={{
                  color: colors.textPrimary,
                  fontSize: typography.lg.fontSize,
                  lineHeight: typography.lg.lineHeight,
                  fontWeight: fontWeights.semibold,
                }}
              >
                {title}
              </Text>
            )}
            {subtitle && (
              <Text
                style={{
                  color: colors.textMuted,
                  fontSize: typography.sm.fontSize,
                  lineHeight: typography.sm.lineHeight,
                  marginTop: spacing.xxs,
                }}
              >
                {subtitle}
              </Text>
            )}
          </View>
          {headerAction && <View>{headerAction}</View>}
        </View>
      )}

      <View>{children}</View>

      {footer && (
        <View
          style={[
            styles.footer,
            {
              borderTopColor: colors.border,
              marginTop: spacing.lg,
              paddingTop: spacing.md,
            },
          ]}
        >
          {footer}
        </View>
      )}
    </View>
  );
}

export interface StatCardProps {
  label: string;
  value: string | number;
  icon?: ReactNode;
  delta?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  loading?: boolean;
  testID?: string;
}

export function StatCard({
  label,
  value,
  icon,
  delta,
  deltaTone = 'neutral',
  loading = false,
  testID,
}: StatCardProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography, fontWeights } = theme;

  const deltaColor =
    deltaTone === 'positive'
      ? colors.success
      : deltaTone === 'negative'
        ? colors.danger
        : colors.textMuted;

  return (
    <Card testID={testID}>
      <View style={styles.statTop}>
        <Text
          style={{
            color: colors.textMuted,
            fontSize: typography.sm.fontSize,
            lineHeight: typography.sm.lineHeight,
            fontWeight: fontWeights.medium,
            flex: 1,
          }}
        >
          {label}
        </Text>
        {icon && (
          <View
            style={[
              styles.statIcon,
              {
                backgroundColor: colors.primarySubtle,
                borderRadius: radii.md,
                padding: spacing.sm,
              },
            ]}
          >
            {icon}
          </View>
        )}
      </View>

      {loading ? (
        <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
          <Skeleton width={96} height={28} />
          <Skeleton width={64} height={14} />
        </View>
      ) : (
        <View style={{ marginTop: spacing.sm }}>
          <Text
            style={{
              color: colors.textPrimary,
              fontSize: typography['2xl'].fontSize,
              lineHeight: typography['2xl'].lineHeight,
              fontWeight: fontWeights.bold,
            }}
          >
            {value}
          </Text>
          {delta && (
            <Text
              style={{
                color: deltaColor,
                fontSize: typography.xs.fontSize,
                lineHeight: typography.xs.lineHeight,
                fontWeight: fontWeights.medium,
                marginTop: spacing.xs,
              }}
            >
              {delta}
            </Text>
          )}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  footer: {
    borderTopWidth: 1,
  },
  statTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
