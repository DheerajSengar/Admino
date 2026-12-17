import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { ToastProvider } from '@/components/theme/ToastProvider';
import { DashboardScreen } from '@/screens/DashboardScreen';
import { LoginScreen } from '@/screens/LoginScreen';
import { SettingsScreen } from '@/screens/SettingsScreen';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderScreen(ui: React.ReactNode) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <ThemeProvider initialMode="light">
      <ToastProvider>
        <QueryClientProvider client={qc}>
          <MemoryRouter>{ui}</MemoryRouter>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('Functional Screens Integration', () => {
  it('validates LoginScreen inputs before submitting', async () => {
    renderScreen(<LoginScreen />);

    fireEvent.click(screen.getByTestId('login-submit'));

    await waitFor(() => {
      expect(screen.getByText('Enter a valid email address')).toBeTruthy();
      expect(screen.getByText('Password is required')).toBeTruthy();
    });
  });

  it('renders DashboardScreen stats and activity from API responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/dashboard/stats')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              totalUsers: 12,
              activeUsers: 10,
              suspendedUsers: 1,
              blockedUsers: 1,
              totalAdmins: 2,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ success: true, data: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    renderScreen(<DashboardScreen />);

    await waitFor(() => {
      expect(screen.getByText('12')).toBeTruthy();
      expect(screen.getByText('10')).toBeTruthy();
    });
  });

  it('renders SettingsScreen theme switcher and profile form', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            adminId: 'a1',
            email: 'admin@test.com',
            fullName: 'Admin One',
            status: 'ACTIVE',
            lastLoginAt: null,
            createdAt: new Date().toISOString(),
            roles: ['SUPER_ADMIN'],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderScreen(<SettingsScreen />);

    await waitFor(() => {
      expect(screen.getByText('admin@test.com')).toBeTruthy();
    });

    fireEvent.click(screen.getByText('Dark Mode'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});
