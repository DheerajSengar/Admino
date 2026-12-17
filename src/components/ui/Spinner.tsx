import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

export interface SpinnerProps {
  size?: 'small' | 'large';
  label?: string;
  testID?: string;
}

export function Spinner({ size = 'small', label, testID }: SpinnerProps) {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;

  return (
    <View style={[styles.spinnerRow, { gap: spacing.sm }]} testID={testID}>
      <ActivityIndicator
        size={size}
        color={colors.primary}
        accessibilityLabel={label ?? 'Loading'}
      />
      {label && (
        <Text
          style={{
            color: colors.textMuted,
            fontSize: typography.sm.fontSize,
            lineHeight: typography.sm.lineHeight,
          }}
        >
          {label}
        </Text>
      )}
    </View>
  );
}

export interface SkeletonProps {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  testID?: string;
}

export function Skeleton({ width = '100%', height = 16, borderRadius, testID }: SkeletonProps) {
  const { theme } = useTheme();

  return (
    <View
      testID={testID}
      accessibilityLabel="Loading placeholder"
      style={{
        width,
        height,
        borderRadius: borderRadius ?? theme.radii.sm,
        backgroundColor: theme.colors.surfaceMuted,
      }}
    />
  );
}

const styles = StyleSheet.create({
  spinnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
