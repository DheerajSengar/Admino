import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import type { AuthSession } from '@/types/auth';
import type { AdminRole } from '@/types/rbac';
import { hasRequiredRole } from '@/utils/permissions';

export interface ProtectedRouteProps {
  session: AuthSession;
  requiredRole?: AdminRole;
}

/**
 * Route guard prepared for future authentication integration.
 * - `unauthenticated`: redirects to /login while preserving intended destination.
 * - `authenticated` without requiredRole: redirects to /unauthorized.
 * - `pending_integration`: allows navigation through layout placeholders until auth API is wired.
 */
export function ProtectedRoute({ session, requiredRole }: ProtectedRouteProps) {
  const location = useLocation();

  if (session.status === 'unauthenticated') {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location.pathname }} replace />;
  }

  if (
    session.status === 'authenticated' &&
    requiredRole &&
    !hasRequiredRole(session.role, requiredRole)
  ) {
    return <Navigate to={ROUTES.UNAUTHORIZED} replace />;
  }

  return <Outlet />;
}
