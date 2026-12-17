export const ROUTES = {
  DASHBOARD: '/',
  USERS: '/users',
  ADMINS: '/admins',
  ROLES: '/roles',
  NOTIFICATIONS: '/notifications',
  ACTIVITY_LOGS: '/activity-logs',
  SETTINGS: '/settings',
  LOGIN: '/login',
  SETUP: '/setup',
  UNAUTHORIZED: '/unauthorized',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
