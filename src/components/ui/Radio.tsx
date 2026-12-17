import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

export interface RadioProps {
  selected: boolean;
  onSelect: () => void;
  label: string;
  description?: string;
  disabled?: boolean;
  testID?: string;
}

export function Radio({
  selected,
  onSelect,
  label,
  description,
  disabled = false,
  testID,
}: RadioProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography, fontWeights } = theme;

  return (
    <Pressable
      onPress={disabled ? undefined : onSelect}
      disabled={disabled}
      testID={testID}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      style={[styles.row, { gap: spacing.sm, opacity: disabled ? 0.55 : 1 }]}
    >
      <View
        style={[
          styles.outer,
          {
            borderRadius: radii.full,
            borderColor: selected ? colors.primary : colors.borderStrong,
            backgroundColor: colors.surface,
          },
        ]}
      >
        {selected && (
          <View
            style={[
              styles.inner,
              {
                borderRadius: radii.full,
                backgroundColor: colors.primary,
              },
            ]}
          />
        )}
      </View>

      <View style={styles.textBlock}>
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
    </Pressable>
  );
}

export interface RadioGroupOption<TValue extends string = string> {
  label: string;
  value: TValue;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps<TValue extends string = string> {
  options: ReadonlyArray<RadioGroupOption<TValue>>;
  value?: TValue;
  onChange: (value: TValue) => void;
  direction?: 'vertical' | 'horizontal';
}

export function RadioGroup<TValue extends string = string>({
  options,
  value,
  onChange,
  direction = 'vertical',
}: RadioGroupProps<TValue>) {
  const { theme } = useTheme();

  return (
    <View
      accessibilityRole="radiogroup"
      style={[
        direction === 'horizontal' ? styles.horizontal : styles.vertical,
        { gap: theme.spacing.md },
      ]}
    >
      {options.map((opt) => (
        <Radio
          key={opt.value}
          label={opt.label}
          description={opt.description}
          selected={value === opt.value}
          disabled={opt.disabled}
          onSelect={() => onChange(opt.value)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    cursor: 'pointer',
  },
  outer: {
    width: 18,
    height: 18,
    marginTop: 1,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    width: 8,
    height: 8,
  },
  textBlock: {
    flex: 1,
  },
  vertical: {
    flexDirection: 'column',
  },
  horizontal: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
