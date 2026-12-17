import { PanelLeftClose, PanelLeftOpen, ShieldCheck, X } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocation, useNavigate } from 'react-router-dom';
import { env } from '@/config/env';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/hooks/useTheme';
import { NAV_ITEMS } from '@/navigation/navItems';
import type { AuthSession } from '@/types/auth';
import { hasRequiredRole } from '@/utils/permissions';

export interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  session: AuthSession;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  session,
}: SidebarProps) {
  const { theme } = useTheme();
  const { isDesktop } = useResponsive();
  const location = useLocation();
  const navigate = useNavigate();
  const { colors, radii, spacing, typography, fontWeights, shadows } = theme;

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (session.status !== 'authenticated') return true;
    return hasRequiredRole(session.role, item.minRole);
  });

  if (!isDesktop && !mobileOpen) {
    return null;
  }

  const isCompact = isDesktop && collapsed;

  const handleNavigate = (path: string) => {
    navigate(path);
    if (!isDesktop) {
      onCloseMobile();
    }
  };

  const sidebarContent = (
    <View
      testID="app-sidebar"
      accessibilityRole="navigation"
      accessibilityLabel="Main navigation"
      style={[
        styles.sidebar,
        !isDesktop && shadows.lg,
        {
          width: isCompact ? 72 : 252,
          backgroundColor: colors.surface,
          borderRightColor: colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.brandHeader,
          {
            borderBottomColor: colors.border,
            paddingHorizontal: isCompact ? spacing.md : spacing.lg,
            paddingVertical: spacing.md,
          },
        ]}
      >
        <View style={[styles.brandRow, { gap: spacing.sm }]}>
          <View
            style={{
              backgroundColor: colors.primarySubtle,
              borderRadius: radii.md,
              padding: 6,
            }}
          >
            <ShieldCheck size={20} color={colors.primary} />
          </View>
          {!isCompact && (
            <View style={{ flex: 1 }}>
              <Text
                numberOfLines={1}
                style={{
                  color: colors.textPrimary,
                  fontSize: typography.lg.fontSize,
                  fontWeight: fontWeights.bold,
                }}
              >
                {env.appName}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  color: colors.textMuted,
                  fontSize: 11,
                }}
              >
                Admin Workspace
              </Text>
            </View>
          )}
        </View>

        {isDesktop ? (
          <Pressable
            onPress={onToggleCollapse}
            accessibilityRole="button"
            accessibilityLabel={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            testID="sidebar-collapse-btn"
            style={({ hovered }) => [
              styles.iconBtn,
              {
                borderRadius: radii.md,
                padding: spacing.xs,
                backgroundColor: hovered ? colors.surfaceMuted : 'transparent',
              },
            ]}
          >
            {collapsed ? (
              <PanelLeftOpen size={18} color={colors.textMuted} />
            ) : (
              <PanelLeftClose size={18} color={colors.textMuted} />
            )}
          </Pressable>
        ) : (
          <Pressable
            onPress={onCloseMobile}
            accessibilityRole="button"
            accessibilityLabel="Close navigation drawer"
            testID="sidebar-close-btn"
            style={({ hovered }) => [
              styles.iconBtn,
              {
                borderRadius: radii.md,
                padding: spacing.xs,
                backgroundColor: hovered ? colors.surfaceMuted : 'transparent',
              },
            ]}
          >
            <X size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      <ScrollView style={styles.navScroll} contentContainerStyle={{ padding: spacing.sm, gap: 4 }}>
        {visibleItems.map((item) => {
          const isActive =
            item.path === '/'
              ? location.pathname === '/'
              : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
          const Icon = item.icon;

          return (
            <Pressable
              key={item.key}
              onPress={() => handleNavigate(item.path)}
              accessibilityRole="link"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: isActive }}
              testID={`nav-item-${item.key}`}
              style={({ hovered }) => [
                styles.navItem,
                {
                  borderRadius: radii.md,
                  paddingHorizontal: isCompact ? spacing.sm : spacing.md,
                  paddingVertical: spacing.sm + 2,
                  justifyContent: isCompact ? 'center' : 'flex-start',
                  backgroundColor: isActive
                    ? colors.primarySubtle
                    : hovered
                      ? colors.surfaceMuted
                      : 'transparent',
                },
              ]}
            >
              <View
                style={{
                  width: 3,
                  height: 18,
                  borderRadius: radii.full,
                  backgroundColor: isActive ? colors.primary : 'transparent',
                  display: isCompact ? 'none' : 'flex',
                }}
              />
              <Icon size={18} color={isActive ? colors.primary : colors.textMuted} />
              {!isCompact && (
                <Text
                  numberOfLines={1}
                  style={{
                    color: isActive ? colors.primary : colors.textSecondary,
                    fontSize: typography.md.fontSize,
                    lineHeight: typography.md.lineHeight,
                    fontWeight: isActive ? fontWeights.semibold : fontWeights.medium,
                    flex: 1,
                  }}
                >
                  {item.label}
                </Text>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      {!isCompact && session.status === 'authenticated' && session.role && (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          }}
        >
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>Signed in as</Text>
          <Text
            numberOfLines={1}
            style={{
              color: colors.primary,
              fontSize: typography.xs.fontSize,
              fontWeight: fontWeights.semibold,
              marginTop: 2,
            }}
          >
            {session.role}
          </Text>
        </View>
      )}
    </View>
  );

  if (!isDesktop) {
    return (
      <View style={[styles.drawerOverlay, { backgroundColor: colors.overlay }]}>
        {sidebarContent}
        <Pressable
          onPress={onCloseMobile}
          accessibilityLabel="Close sidebar backdrop"
          style={styles.drawerBackdrop}
        />
      </View>
    );
  }

  return sidebarContent;
}

const styles = StyleSheet.create({
  sidebar: {
    height: '100%',
    borderRightWidth: 1,
  },
  drawerOverlay: {
    position: 'fixed' as unknown as 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 80,
    flexDirection: 'row',
  },
  drawerBackdrop: {
    flex: 1,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    minHeight: 60,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconBtn: {
    cursor: 'pointer',
  },
  navScroll: {
    flex: 1,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    cursor: 'pointer',
  },
});
