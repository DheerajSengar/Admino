import { StyleSheet, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorState } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function UnauthorizedScreen() {
  useDocumentTitle('Unauthorized');
  const navigate = useNavigate();

  return (
    <AppShell>
      <View style={styles.center} testID="screen-unauthorized">
        <ErrorState
          title="Access Denied"
          message="Your administrator role does not have permission to access this route."
          retryLabel="Return to Dashboard"
          onRetry={() => navigate(ROUTES.DASHBOARD)}
        />
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
