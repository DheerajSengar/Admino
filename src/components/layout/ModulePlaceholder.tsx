import { Text, View } from 'react-native';
import { PageContainer, PageHeader } from '@/components/layout/PageHeader';
import { Badge, Card } from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useTheme } from '@/hooks/useTheme';
import type { AdminRole } from '@/types/rbac';

export interface ModulePlaceholderProps {
  title: string;
  description: string;
  minRole: AdminRole;
  testID?: string;
}

export function ModulePlaceholder({ title, description, minRole, testID }: ModulePlaceholderProps) {
  useDocumentTitle(title);
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;

  return (
    <PageContainer>
      <View testID={testID}>
        <PageHeader
          title={title}
          subtitle={description}
          actions={<Badge variant="info">Min Role: {minRole}</Badge>}
        />
        <Card
          title={`${title} Module`}
          subtitle="Navigation & Layout Placeholder"
          headerAction={<Badge variant="neutral">Phase 3</Badge>}
        >
          <Text
            style={{
              color: colors.textMuted,
              fontSize: typography.md.fontSize,
              lineHeight: typography.md.lineHeight,
              marginBottom: spacing.xs,
            }}
          >
            This screen confirms routing, layout shell, and active navigation state for the {title}{' '}
            module. Business logic and backend API integrations will be implemented in upcoming
            phases.
          </Text>
        </Card>
      </View>
    </PageContainer>
  );
}
