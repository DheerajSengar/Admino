import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { useTheme } from '@/hooks/useTheme';

export interface TabItem<TKey extends string = string> {
  key: TKey;
  label: string;
  count?: number;
  disabled?: boolean;
}

export interface TabsProps<TKey extends string = string> {
  items: ReadonlyArray<TabItem<TKey>>;
  activeKey: TKey;
  onChange: (key: TKey) => void;
  testID?: string;
}

export function Tabs<TKey extends string = string>({
  items,
  activeKey,
  onChange,
  testID,
}: TabsProps<TKey>) {
  const { theme } = useTheme();
  const { colors, spacing, typography, fontWeights } = theme;

  return (
    <View
      testID={testID}
      accessibilityRole="tablist"
      style={[styles.bar, { borderBottomColor: colors.border }]}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={[styles.row, { gap: spacing.lg }]}>
          {items.map((item) => {
            const isActive = item.key === activeKey;
            return (
              <Pressable
                key={item.key}
                onPress={item.disabled ? undefined : () => onChange(item.key)}
                disabled={item.disabled}
                accessibilityRole="tab"
                accessibilityLabel={item.label}
                accessibilityState={{ selected: isActive, disabled: Boolean(item.disabled) }}
                style={[
                  styles.tab,
                  {
                    paddingVertical: spacing.md,
                    borderBottomColor: isActive ? colors.primary : 'transparent',
                    opacity: item.disabled ? 0.45 : 1,
                  },
                ]}
              >
                <Text
                  style={{
                    color: isActive ? colors.primary : colors.textSecondary,
                    fontSize: typography.md.fontSize,
                    lineHeight: typography.md.lineHeight,
                    fontWeight: isActive ? fontWeights.semibold : fontWeights.medium,
                  }}
                >
                  {item.label}
                </Text>
                {item.count !== undefined && (
                  <Badge variant={isActive ? 'primary' : 'neutral'}>{item.count}</Badge>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: '100%',
    borderBottomWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 2,
    cursor: 'pointer',
  },
});
