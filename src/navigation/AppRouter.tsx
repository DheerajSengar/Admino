import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/hooks/useAuth';
import { ProtectedRoute } from '@/navigation/ProtectedRoute';
import { ActivityLogsScreen } from '@/screens/ActivityLogsScreen';
import { AdminsScreen } from '@/screens/AdminsScreen';
import { DashboardScreen } from '@/screens/DashboardScreen';
import { LoginScreen } from '@/screens/LoginScreen';
import { NotificationsScreen } from '@/screens/NotificationsScreen';
import { RolesScreen } from '@/screens/RolesScreen';
import { SettingsScreen } from '@/screens/SettingsScreen';
import { SetupAccountScreen } from '@/screens/SetupAccountScreen';
import { UnauthorizedScreen } from '@/screens/UnauthorizedScreen';
import { UsersScreen } from '@/screens/UsersScreen';
import type { AuthSession } from '@/types/auth';
import { ADMIN_ROLES } from '@/types/rbac';

export interface AppRoutesProps {
  session?: AuthSession;
}

export function AppRoutes({ session: overrideSession }: AppRoutesProps) {
  const { session: authSession } = useAuth();
  const session = overrideSession ?? authSession;

  return (
    <Routes>
      <Route path={ROUTES.LOGIN} element={<LoginScreen />} />
      <Route path={ROUTES.SETUP} element={<SetupAccountScreen />} />
      <Route path={ROUTES.UNAUTHORIZED} element={<UnauthorizedScreen />} />

      <Route element={<ProtectedRoute session={session} />}>
        <Route element={<AdminLayout session={session} />}>
          <Route path={ROUTES.DASHBOARD} element={<DashboardScreen />} />
          <Route path={ROUTES.USERS} element={<UsersScreen />} />
          <Route path={ROUTES.NOTIFICATIONS} element={<NotificationsScreen />} />
          <Route path={ROUTES.ACTIVITY_LOGS} element={<ActivityLogsScreen />} />
          <Route path={ROUTES.SETTINGS} element={<SettingsScreen />} />

          <Route
            element={<ProtectedRoute session={session} requiredRole={ADMIN_ROLES.SUPER_ADMIN} />}
          >
            <Route path={ROUTES.ADMINS} element={<AdminsScreen />} />
            <Route path={ROUTES.ROLES} element={<RolesScreen />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
    </Routes>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
