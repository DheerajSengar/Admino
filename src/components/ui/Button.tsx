import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  children: ReactNode;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  accessibilityLabel?: string;
  testID?: string;
}

export function Button({
  children,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  accessibilityLabel,
  testID,
}: ButtonProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography, fontWeights } = theme;
  const isDisabled = disabled || loading;

  const variantMap: Record<
    ButtonVariant,
    { bg: string; bgHover: string; border: string; text: string }
  > = {
    primary: {
      bg: colors.primary,
      bgHover: colors.primaryHover,
      border: colors.primary,
      text: colors.primaryForeground,
    },
    secondary: {
      bg: colors.secondary,
      bgHover: colors.secondaryHover,
      border: colors.border,
      text: colors.secondaryForeground,
    },
    outline: {
      bg: 'transparent',
      bgHover: colors.surfaceMuted,
      border: colors.borderStrong,
      text: colors.textPrimary,
    },
    ghost: {
      bg: 'transparent',
      bgHover: colors.surfaceMuted,
      border: 'transparent',
      text: colors.textSecondary,
    },
    danger: {
      bg: colors.danger,
      bgHover: colors.dangerHover,
      border: colors.danger,
      text: colors.dangerForeground,
    },
  };

  const sizeMap: Record<ButtonSize, { ph: number; pv: number; fs: number; lh: number }> = {
    sm: {
      ph: spacing.md,
      pv: spacing.xs + 2,
      fs: typography.xs.fontSize,
      lh: typography.xs.lineHeight,
    },
    md: {
      ph: spacing.lg,
      pv: spacing.sm + 2,
      fs: typography.md.fontSize,
      lh: typography.md.lineHeight,
    },
    lg: {
      ph: spacing.xl,
      pv: spacing.md,
      fs: typography.lg.fontSize,
      lh: typography.lg.lineHeight,
    },
  };

  const v = variantMap[variant];
  const s = sizeMap[size];

  return (
    <Pressable
      onPress={isDisabled ? undefined : onPress}
      disabled={isDisabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ?? (typeof children === 'string' ? children : undefined)
      }
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ hovered, pressed }) => [
        styles.base,
        {
          backgroundColor: hovered || pressed ? v.bgHover : v.bg,
          borderColor: v.border,
          borderRadius: radii.md,
          paddingHorizontal: s.ph,
          paddingVertical: s.pv,
          opacity: isDisabled ? 0.55 : pressed ? 0.9 : 1,
        },
        fullWidth ? styles.fullWidth : styles.selfStart,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={v.text}
          testID={testID ? `${testID}-spinner` : undefined}
        />
      ) : (
        leftIcon && <View style={styles.iconSlot}>{leftIcon}</View>
      )}
      <Text
        style={{
          color: v.text,
          fontSize: s.fs,
          lineHeight: s.lh,
          fontWeight: fontWeights.semibold,
        }}
      >
        {children}
      </Text>
      {!loading && rightIcon && <View style={styles.iconSlot}>{rightIcon}</View>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    cursor: 'pointer',
  },
  fullWidth: {
    width: '100%',
  },
  selfStart: {
    alignSelf: 'flex-start',
  },
  iconSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
