import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import * as ReactNative from 'react-native';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { AppRoutes } from '@/navigation/AppRouter';
import { ADMIN_ROLES } from '@/types/rbac';

afterEach(() => {
  cleanup();
});

function renderWithRouter(
  initialEntry = '/',
  width = 1280,
  session?: Parameters<typeof AppRoutes>[0]['session'],
) {
  const spy = vi
    .spyOn(ReactNative, 'useWindowDimensions')
    .mockReturnValue({ width, height: 800, scale: 1, fontScale: 1 });

  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const resolvedSession = session ?? {
    status: 'authenticated',
    role: ADMIN_ROLES.SUPER_ADMIN,
    roles: [ADMIN_ROLES.SUPER_ADMIN],
    permissions: [
      'dashboard:read',
      'users:read',
      'admins:read',
      'roles:read',
      'notifications:read',
      'audit:read',
      'profile:manage',
    ],
  };

  const utils = render(
    <ThemeProvider initialMode="light">
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <AppRoutes session={resolvedSession} />
        </MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>,
  );

  return { ...utils, restoreDimensions: () => spy.mockRestore() };
}

describe('AppRouter & AdminLayout Navigation', () => {
  it('navigates across all 7 module routes from the desktop sidebar', () => {
    const { restoreDimensions } = renderWithRouter('/', 1280);

    try {
      expect(screen.getByTestId('screen-dashboard')).toBeTruthy();

      fireEvent.click(screen.getByTestId('nav-item-users'));
      expect(screen.getByTestId('screen-users')).toBeTruthy();

      fireEvent.click(screen.getByTestId('nav-item-admins'));
      expect(screen.getByTestId('screen-admins')).toBeTruthy();

      fireEvent.click(screen.getByTestId('nav-item-roles'));
      expect(screen.getByTestId('screen-roles')).toBeTruthy();

      fireEvent.click(screen.getByTestId('nav-item-notifications'));
      expect(screen.getByTestId('screen-notifications')).toBeTruthy();

      fireEvent.click(screen.getByTestId('nav-item-activity-logs'));
      expect(screen.getByTestId('screen-activity-logs')).toBeTruthy();

      fireEvent.click(screen.getByTestId('nav-item-settings'));
      expect(screen.getByTestId('screen-settings')).toBeTruthy();

      fireEvent.click(screen.getByTestId('nav-item-dashboard'));
      expect(screen.getByTestId('screen-dashboard')).toBeTruthy();
    } finally {
      restoreDimensions();
    }
  });

  it('toggles desktop sidebar collapse and header controls', () => {
    const { restoreDimensions } = renderWithRouter('/', 1280);

    try {
      const collapseBtn = screen.getByTestId('sidebar-collapse-btn');
      fireEvent.click(collapseBtn);
      expect(screen.getByLabelText('Expand sidebar')).toBeTruthy();

      fireEvent.click(screen.getByTestId('header-notifications-btn'));
      expect(screen.getByTestId('screen-notifications')).toBeTruthy();

      fireEvent.click(screen.getByTestId('theme-toggle-btn'));
      expect(screen.getByLabelText('Switch to light mode')).toBeTruthy();

      fireEvent.click(screen.getByTestId('profile-menu-btn'));
      expect(screen.getByTestId('profile-menu-dropdown')).toBeTruthy();
    } finally {
      restoreDimensions();
    }
  });

  it('opens and closes mobile drawer navigation on narrow viewports', () => {
    const { restoreDimensions } = renderWithRouter('/', 390);

    try {
      expect(screen.queryByTestId('app-sidebar')).toBeNull();

      fireEvent.click(screen.getByTestId('mobile-menu-toggle'));
      expect(screen.getByTestId('app-sidebar')).toBeTruthy();

      fireEvent.click(screen.getByTestId('nav-item-users'));
      expect(screen.getByTestId('screen-users')).toBeTruthy();
      expect(screen.queryByTestId('app-sidebar')).toBeNull();
    } finally {
      restoreDimensions();
    }
  });

  it('enforces ProtectedRoute redirects for unauthenticated and unauthorized sessions', () => {
    const unauth = renderWithRouter('/users', 1280, { status: 'unauthenticated', role: null });
    expect(screen.getByTestId('screen-login')).toBeTruthy();
    unauth.unmount();
    unauth.restoreDimensions();

    const mod = renderWithRouter('/admins', 1280, {
      status: 'authenticated',
      role: ADMIN_ROLES.MODERATOR,
      roles: [ADMIN_ROLES.MODERATOR],
    });
    expect(screen.getByTestId('screen-unauthorized')).toBeTruthy();
    mod.unmount();
    mod.restoreDimensions();

    const superAdmin = renderWithRouter('/admins', 1280, {
      status: 'authenticated',
      role: ADMIN_ROLES.SUPER_ADMIN,
      roles: [ADMIN_ROLES.SUPER_ADMIN],
    });
    expect(screen.getByTestId('screen-admins')).toBeTruthy();
    superAdmin.restoreDimensions();
  });
});
