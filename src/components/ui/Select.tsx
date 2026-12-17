import { Check, ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

export interface SelectOption<TValue extends string = string> {
  label: string;
  value: TValue;
  disabled?: boolean;
}

export interface SelectProps<TValue extends string = string> {
  label?: string;
  options: ReadonlyArray<SelectOption<TValue>>;
  value?: TValue;
  onChange: (value: TValue) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  testID?: string;
  accessibilityLabel?: string;
}

export function Select<TValue extends string = string>({
  label,
  options,
  value,
  onChange,
  placeholder = 'Select an option',
  error,
  disabled = false,
  testID,
  accessibilityLabel,
}: SelectProps<TValue>) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography, fontWeights, shadows } = theme;
  const [open, setOpen] = useState(false);

  const selectedOption = options.find((opt) => opt.value === value);

  const handleSelect = (option: SelectOption<TValue>) => {
    if (option.disabled) return;
    onChange(option.value);
    setOpen(false);
  };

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
        </Text>
      )}

      <Pressable
        onPress={disabled ? undefined : () => setOpen((prev) => !prev)}
        disabled={disabled}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label ?? placeholder}
        accessibilityState={{ disabled, expanded: open }}
        style={[
          styles.trigger,
          {
            backgroundColor: disabled ? colors.surfaceMuted : colors.surface,
            borderColor: error ? colors.danger : open ? colors.borderFocus : colors.borderStrong,
            borderRadius: radii.md,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm + 1,
            opacity: disabled ? 0.65 : 1,
          },
        ]}
      >
        <Text
          numberOfLines={1}
          style={{
            color: selectedOption ? colors.textPrimary : colors.textMuted,
            fontSize: typography.md.fontSize,
            lineHeight: typography.md.lineHeight,
            flex: 1,
          }}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </Text>
        <ChevronDown size={16} color={colors.textMuted} />
      </Pressable>

      {open && (
        <View
          testID={testID ? `${testID}-menu` : undefined}
          style={[
            styles.menu,
            shadows.md,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
              borderRadius: radii.md,
              marginTop: spacing.xs,
            },
          ]}
        >
          <ScrollView style={styles.menuScroll}>
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => handleSelect(opt)}
                  disabled={opt.disabled}
                  accessibilityRole="menuitem"
                  accessibilityState={{ selected: isSelected, disabled: Boolean(opt.disabled) }}
                  style={({ hovered }) => [
                    styles.option,
                    {
                      backgroundColor: isSelected
                        ? colors.primarySubtle
                        : hovered
                          ? colors.surfaceMuted
                          : 'transparent',
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                      opacity: opt.disabled ? 0.5 : 1,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: isSelected ? colors.primary : colors.textPrimary,
                      fontSize: typography.md.fontSize,
                      fontWeight: isSelected ? fontWeights.semibold : fontWeights.regular,
                      flex: 1,
                    }}
                  >
                    {opt.label}
                  </Text>
                  {isSelected && <Check size={16} color={colors.primary} />}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {error && (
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
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    position: 'relative',
    zIndex: 20,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    gap: 8,
    cursor: 'pointer',
  },
  menu: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuScroll: {
    maxHeight: 220,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    cursor: 'pointer',
  },
});
