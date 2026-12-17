import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  testID?: string;
  accessibilityLabel?: string;
}

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  testID,
  accessibilityLabel,
}: CheckboxProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography, fontWeights } = theme;

  return (
    <Pressable
      onPress={disabled ? undefined : () => onChange(!checked)}
      disabled={disabled}
      testID={testID}
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ checked, disabled }}
      style={[styles.row, { gap: spacing.sm, opacity: disabled ? 0.55 : 1 }]}
    >
      <View
        style={[
          styles.box,
          {
            borderRadius: radii.sm,
            borderColor: checked ? colors.primary : colors.borderStrong,
            backgroundColor: checked ? colors.primary : colors.surface,
          },
        ]}
      >
        {checked && <Check size={14} color={colors.primaryForeground} />}
      </View>

      {(label || description) && (
        <View style={styles.textBlock}>
          {label && (
            <Text
              style={{
                color: colors.textPrimary,
                fontSize: typography.md.fontSize,
                lineHeight: typography.md.lineHeight,
                fontWeight: fontWeights.medium,
              }}
            >
              {label}
            </Text>
          )}
          {description && (
            <Text
              style={{
                color: colors.textMuted,
                fontSize: typography.xs.fontSize,
                lineHeight: typography.xs.lineHeight,
              }}
            >
              {description}
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    cursor: 'pointer',
  },
  box: {
    width: 18,
    height: 18,
    marginTop: 1,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    flex: 1,
  },
});
