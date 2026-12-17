import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/hooks/useTheme';

interface AppShellProps {
  children: ReactNode;
  header?: ReactNode;
}

export function AppShell({ children, header }: AppShellProps) {
  const { theme } = useTheme();
  const { isMobile } = useResponsive();
  const { colors, spacing } = theme;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {header && (
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.surface,
              borderBottomColor: colors.border,
              paddingHorizontal: isMobile ? spacing.lg : spacing['2xl'],
              paddingVertical: spacing.md,
            },
          ]}
        >
          {header}
        </View>
      )}
      <View
        style={[
          styles.content,
          {
            paddingHorizontal: isMobile ? spacing.lg : spacing['2xl'],
            paddingVertical: isMobile ? spacing.lg : spacing['2xl'],
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: '100vh' as unknown as number,
  },
  header: {
    borderBottomWidth: 1,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
  },
});
