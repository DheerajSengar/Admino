import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

export interface TooltipProps {
  content: string;
  children: ReactNode;
  testID?: string;
}

export function Tooltip({ content, children, testID }: TooltipProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography, shadows } = theme;
  const [visible, setVisible] = useState(false);

  return (
    <View
      testID={testID}
      accessibilityLabel={content}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      style={styles.wrapper}
    >
      {children}
      {visible && (
        <View
          accessibilityRole="tooltip"
          style={[
            styles.popover,
            shadows.md,
            {
              backgroundColor: colors.textPrimary,
              borderRadius: radii.md,
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xs,
            },
          ]}
        >
          <Text
            style={{
              color: colors.textInverse,
              fontSize: typography.xs.fontSize,
              lineHeight: typography.xs.lineHeight,
            }}
          >
            {content}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    alignSelf: 'flex-start',
  },
  popover: {
    position: 'absolute',
    bottom: '100%',
    left: 0,
    marginBottom: 6,
    zIndex: 50,
    minWidth: 120,
    maxWidth: 260,
  },
});
