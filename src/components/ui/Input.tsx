import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export function Input({
  label,
  helperText,
  error,
  required = false,
  disabled = false,
  leftIcon,
  rightIcon,
  editable,
  onFocus,
  onBlur,
  accessibilityLabel,
  testID,
  ...rest
}: InputProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography, fontWeights } = theme;
  const [focused, setFocused] = useState(false);

  const isEditable = editable ?? !disabled;
  const borderColor = error ? colors.danger : focused ? colors.borderFocus : colors.borderStrong;

  return (
    <View style={styles.wrapper}>
      {label && (
        <Text
          style={{
            color: colors.textSecondary,
            fontSize: typography.sm.fontSize,
            lineHeight: typography.sm.lineHeight,
            fontWeight: fontWeights.medium,
            marginBottom: spacing.xs,
          }}
        >
          {label}
          {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
        </Text>
      )}

      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: isEditable ? colors.surface : colors.surfaceMuted,
            borderColor,
            borderWidth: focused || error ? 1.5 : 1,
            borderRadius: radii.md,
            paddingHorizontal: spacing.md,
            opacity: isEditable ? 1 : 0.7,
          },
        ]}
      >
        {leftIcon && <View style={styles.iconSlot}>{leftIcon}</View>}
        <TextInput
          {...rest}
          editable={isEditable}
          testID={testID}
          accessibilityLabel={accessibilityLabel ?? label}
          placeholderTextColor={colors.textMuted}
          onFocus={() => {
            setFocused(true);
            onFocus?.();
          }}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          style={[
            styles.input,
            {
              color: colors.textPrimary,
              fontSize: typography.md.fontSize,
              lineHeight: typography.md.lineHeight,
              paddingVertical: spacing.sm + 1,
            },
          ]}
        />
        {rightIcon && <View style={styles.iconSlot}>{rightIcon}</View>}
      </View>

      {error ? (
        <Text
          style={{
            color: colors.danger,
            fontSize: typography.xs.fontSize,
            lineHeight: typography.xs.lineHeight,
            marginTop: spacing.xs,
          }}
        >
          {error}
        </Text>
      ) : helperText ? (
        <Text
          style={{
            color: colors.textMuted,
            fontSize: typography.xs.fontSize,
            lineHeight: typography.xs.lineHeight,
            marginTop: spacing.xs,
          }}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    gap: 8,
  },
  input: {
    flex: 1,
    outlineStyle: 'none',
    minWidth: 0,
  },
  iconSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
