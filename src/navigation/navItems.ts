import {
  Activity,
  Bell,
  LayoutDashboard,
  Settings,
  Shield,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { ROUTES, type AppRoute } from '@/config/routes';
import { ADMIN_ROLES, type AdminRole } from '@/types/rbac';

export interface NavItemConfig {
  key: string;
  label: string;
  path: AppRoute;
  icon: LucideIcon;
  minRole: AdminRole;
  description: string;
}

export const NAV_ITEMS: ReadonlyArray<NavItemConfig> = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    path: ROUTES.DASHBOARD,
    icon: LayoutDashboard,
    minRole: ADMIN_ROLES.MODERATOR,
    description: 'Overview of user statistics and recent administrative activity.',
  },
  {
    key: 'users',
    label: 'Users',
    path: ROUTES.USERS,
    icon: Users,
    minRole: ADMIN_ROLES.MODERATOR,
    description: 'Search, filter, inspect, create, edit, suspend, block, and delete users.',
  },
  {
    key: 'admins',
    label: 'Administrators',
    path: ROUTES.ADMINS,
    icon: UserCog,
    minRole: ADMIN_ROLES.SUPER_ADMIN,
    description: 'Manage multiple administrator accounts and access status.',
  },
  {
    key: 'roles',
    label: 'Roles & Permissions',
    path: ROUTES.ROLES,
    icon: Shield,
    minRole: ADMIN_ROLES.SUPER_ADMIN,
    description: 'Role-based access control matrix for Super Admin, Admin, and Moderator.',
  },
  {
    key: 'notifications',
    label: 'Notifications',
    path: ROUTES.NOTIFICATIONS,
    icon: Bell,
    minRole: ADMIN_ROLES.MODERATOR,
    description: 'Manage administrative and user notifications.',
  },
  {
    key: 'activity-logs',
    label: 'Activity Logs',
    path: ROUTES.ACTIVITY_LOGS,
    icon: Activity,
    minRole: ADMIN_ROLES.MODERATOR,
    description: 'Chronological audit trail of administrative actions.',
  },
  {
    key: 'settings',
    label: 'Settings',
    path: ROUTES.SETTINGS,
    icon: Settings,
    minRole: ADMIN_ROLES.MODERATOR,
    description: 'Administrator profile and application preferences.',
  },
];

export function getNavItemByPath(pathname: string): NavItemConfig | undefined {
  return NAV_ITEMS.find((item) =>
    item.path === ROUTES.DASHBOARD
      ? pathname === ROUTES.DASHBOARD
      : pathname === item.path || pathname.startsWith(`${item.path}/`),
  );
}
