import { AlertTriangle, Inbox } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/hooks/useTheme';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  testID,
}: EmptyStateProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography, fontWeights } = theme;

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        {
          padding: spacing['3xl'],
          borderRadius: radii.lg,
          borderColor: colors.border,
          backgroundColor: colors.surface,
        },
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: colors.surfaceMuted,
            borderRadius: radii.full,
            marginBottom: spacing.md,
          },
        ]}
      >
        {icon ?? <Inbox size={24} color={colors.textMuted} />}
      </View>

      <Text
        style={[
          styles.centeredText,
          {
            color: colors.textPrimary,
            fontSize: typography.lg.fontSize,
            lineHeight: typography.lg.lineHeight,
            fontWeight: fontWeights.semibold,
          },
        ]}
      >
        {title}
      </Text>

      {description && (
        <Text
          style={[
            styles.centeredText,
            {
              color: colors.textMuted,
              fontSize: typography.sm.fontSize,
              lineHeight: typography.sm.lineHeight,
              marginTop: spacing.xs,
              maxWidth: 420,
            },
          ]}
        >
          {description}
        </Text>
      )}

      {actionLabel && onAction && (
        <View style={{ marginTop: spacing.lg }}>
          <Button onPress={onAction} variant="primary" size="sm">
            {actionLabel}
          </Button>
        </View>
      )}
    </View>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
  testID?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  retryLabel = 'Try again',
  onRetry,
  testID,
}: ErrorStateProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography, fontWeights } = theme;

  return (
    <View
      testID={testID}
      accessibilityRole="alert"
      style={[
        styles.container,
        {
          padding: spacing['3xl'],
          borderRadius: radii.lg,
          borderColor: colors.danger,
          backgroundColor: colors.surface,
        },
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: colors.dangerSubtle,
            borderRadius: radii.full,
            marginBottom: spacing.md,
          },
        ]}
      >
        <AlertTriangle size={24} color={colors.danger} />
      </View>

      <Text
        style={[
          styles.centeredText,
          {
            color: colors.textPrimary,
            fontSize: typography.lg.fontSize,
            lineHeight: typography.lg.lineHeight,
            fontWeight: fontWeights.semibold,
          },
        ]}
      >
        {title}
      </Text>

      <Text
        style={[
          styles.centeredText,
          {
            color: colors.textMuted,
            fontSize: typography.sm.fontSize,
            lineHeight: typography.sm.lineHeight,
            marginTop: spacing.xs,
            maxWidth: 420,
          },
        ]}
      >
        {message}
      </Text>

      {onRetry && (
        <View style={{ marginTop: spacing.lg }}>
          <Button onPress={onRetry} variant="outline" size="sm">
            {retryLabel}
          </Button>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredText: {
    textAlign: 'center',
  },
});
