import { Bell, ChevronRight, LogOut, Menu, Moon, Settings, Sun } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '@/components/ui';
import { env } from '@/config/env';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/hooks/useAuth';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/hooks/useTheme';
import type { AuthSession } from '@/types/auth';

export interface TopHeaderProps {
  pageTitle: string;
  onOpenMobileMenu: () => void;
  session: AuthSession;
}

export function TopHeader({ pageTitle, onOpenMobileMenu, session }: TopHeaderProps) {
  const { mode, theme, toggleTheme } = useTheme();
  const { isDesktop, isMobile } = useResponsive();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);

  const { colors, radii, spacing, typography, fontWeights, shadows } = theme;
  const displayName = session.displayName ?? 'Admin Session';

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <View
      testID="top-header"
      style={[
        styles.header,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
          paddingHorizontal: isMobile ? spacing.md : spacing.xl,
          paddingVertical: spacing.sm + 2,
        },
      ]}
    >
      <View style={[styles.leftGroup, { gap: spacing.md }]}>
        {!isDesktop && (
          <Pressable
            onPress={onOpenMobileMenu}
            accessibilityRole="button"
            accessibilityLabel="Open navigation menu"
            testID="mobile-menu-toggle"
            style={({ hovered }) => [
              styles.iconBtn,
              {
                borderRadius: radii.md,
                padding: spacing.xs + 2,
                backgroundColor: hovered ? colors.surfaceMuted : 'transparent',
              },
            ]}
          >
            <Menu size={20} color={colors.textPrimary} />
          </Pressable>
        )}

        <View>
          <View style={[styles.breadcrumbs, { gap: 4 }]} accessibilityLabel="Breadcrumbs">
            <Text
              style={{
                color: colors.textMuted,
                fontSize: typography.xs.fontSize,
                lineHeight: typography.xs.lineHeight,
              }}
            >
              {env.appName}
            </Text>
            <ChevronRight size={12} color={colors.textMuted} />
            <Text
              style={{
                color: colors.textSecondary,
                fontSize: typography.xs.fontSize,
                lineHeight: typography.xs.lineHeight,
                fontWeight: fontWeights.medium,
              }}
            >
              {pageTitle}
            </Text>
          </View>
          <Text
            style={{
              color: colors.textPrimary,
              fontSize: typography.lg.fontSize,
              lineHeight: typography.lg.lineHeight,
              fontWeight: fontWeights.semibold,
            }}
          >
            {pageTitle}
          </Text>
        </View>
      </View>

      <View style={[styles.rightGroup, { gap: spacing.xs }]}>
        <Pressable
          onPress={() => navigate(ROUTES.NOTIFICATIONS)}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          testID="header-notifications-btn"
          style={({ hovered }) => [
            styles.iconBtn,
            {
              borderRadius: radii.md,
              padding: spacing.sm,
              backgroundColor: hovered ? colors.surfaceMuted : 'transparent',
            },
          ]}
        >
          <Bell size={18} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          onPress={toggleTheme}
          accessibilityRole="button"
          accessibilityLabel={mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          testID="theme-toggle-btn"
          style={({ hovered }) => [
            styles.iconBtn,
            {
              borderRadius: radii.md,
              padding: spacing.sm,
              backgroundColor: hovered ? colors.surfaceMuted : 'transparent',
            },
          ]}
        >
          {mode === 'light' ? (
            <Moon size={18} color={colors.textSecondary} />
          ) : (
            <Sun size={18} color={colors.textSecondary} />
          )}
        </Pressable>

        <View style={styles.profileWrapper}>
          <Pressable
            onPress={() => setProfileOpen((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel="Profile menu"
            accessibilityState={{ expanded: profileOpen }}
            testID="profile-menu-btn"
            style={({ hovered }) => [
              styles.profileTrigger,
              {
                borderRadius: radii.md,
                paddingHorizontal: spacing.xs,
                paddingVertical: spacing.xxs,
                backgroundColor: hovered ? colors.surfaceMuted : 'transparent',
              },
            ]}
          >
            <Avatar name={displayName} size="sm" />
          </Pressable>

          {profileOpen && (
            <>
              <Pressable
                onPress={() => setProfileOpen(false)}
                accessibilityLabel="Close profile menu"
                style={styles.dropdownBackdrop}
              />
              <View
                testID="profile-menu-dropdown"
                style={[
                  styles.dropdown,
                  shadows.lg,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                    borderRadius: radii.md,
                    padding: spacing.sm,
                  },
                ]}
              >
                <View
                  style={[
                    styles.dropdownHeader,
                    {
                      borderBottomColor: colors.border,
                      paddingBottom: spacing.sm,
                      marginBottom: spacing.xs,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: colors.textPrimary,
                      fontSize: typography.sm.fontSize,
                      fontWeight: fontWeights.semibold,
                    }}
                  >
                    {displayName}
                  </Text>
                  <Text
                    style={{
                      color: colors.textMuted,
                      fontSize: typography.xs.fontSize,
                    }}
                  >
                    {session.roles?.join(', ') ?? session.role ?? 'Unauthenticated'}
                  </Text>
                </View>

                <Pressable
                  onPress={() => {
                    setProfileOpen(false);
                    navigate(ROUTES.SETTINGS);
                  }}
                  accessibilityRole="menuitem"
                  style={({ hovered }) => [
                    styles.dropdownItem,
                    {
                      borderRadius: radii.sm,
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xs + 2,
                      backgroundColor: hovered ? colors.surfaceMuted : 'transparent',
                    },
                  ]}
                >
                  <Settings size={15} color={colors.textSecondary} />
                  <Text style={{ color: colors.textPrimary, fontSize: typography.sm.fontSize }}>
                    Profile & Settings
                  </Text>
                </Pressable>

                {session.status === 'authenticated' && (
                  <Pressable
                    onPress={() => void handleLogout()}
                    accessibilityRole="menuitem"
                    testID="header-logout-btn"
                    style={({ hovered }) => [
                      styles.dropdownItem,
                      {
                        borderRadius: radii.sm,
                        paddingHorizontal: spacing.sm,
                        paddingVertical: spacing.xs + 2,
                        backgroundColor: hovered ? colors.dangerSubtle : 'transparent',
                      },
                    ]}
                  >
                    <LogOut size={15} color={colors.danger} />
                    <Text style={{ color: colors.danger, fontSize: typography.sm.fontSize }}>
                      Sign Out
                    </Text>
                  </Pressable>
                )}
              </View>
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    minHeight: 60,
    zIndex: 40,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  breadcrumbs: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    cursor: 'pointer',
  },
  profileWrapper: {
    position: 'relative',
  },
  profileTrigger: {
    cursor: 'pointer',
  },
  dropdownBackdrop: {
    position: 'fixed' as unknown as 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 55,
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    right: 0,
    marginTop: 6,
    width: 220,
    borderWidth: 1,
    zIndex: 60,
  },
  dropdownHeader: {
    borderBottomWidth: 1,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    cursor: 'pointer',
  },
});
