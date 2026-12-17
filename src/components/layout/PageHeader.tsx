import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/hooks/useTheme';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  const { theme } = useTheme();
  const { isMobile } = useResponsive();
  const { colors, spacing, typography, fontWeights } = theme;

  return (
    <View
      style={[
        styles.header,
        isMobile ? styles.mobileStack : styles.desktopRow,
        { marginBottom: spacing.xl, gap: spacing.md },
      ]}
    >
      <View style={styles.titleBlock}>
        <Text
          style={{
            color: colors.textPrimary,
            fontSize: typography['2xl'].fontSize,
            lineHeight: typography['2xl'].lineHeight,
            fontWeight: fontWeights.bold,
          }}
        >
          {title}
        </Text>
        {subtitle && (
          <Text
            style={{
              color: colors.textMuted,
              fontSize: typography.md.fontSize,
              lineHeight: typography.md.lineHeight,
              marginTop: spacing.xs,
            }}
          >
            {subtitle}
          </Text>
        )}
      </View>
      {actions && <View style={styles.actions}>{actions}</View>}
    </View>
  );
}

export function PageContainer({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  const { isMobile } = useResponsive();
  const { spacing } = theme;

  return (
    <View
      style={[
        styles.container,
        {
          paddingHorizontal: isMobile ? spacing.lg : spacing['2xl'],
          paddingVertical: isMobile ? spacing.lg : spacing['2xl'],
        },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    width: '100%',
    justifyContent: 'space-between',
  },
  desktopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mobileStack: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  titleBlock: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
  },
});
