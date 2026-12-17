import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopHeader } from '@/components/layout/TopHeader';
import { useTheme } from '@/hooks/useTheme';
import { getNavItemByPath } from '@/navigation/navItems';
import type { AuthSession } from '@/types/auth';

export interface AdminLayoutProps {
  session: AuthSession;
}

export function AdminLayout({ session }: AdminLayoutProps) {
  const { theme } = useTheme();
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav = getNavItemByPath(location.pathname);
  const pageTitle = currentNav?.label ?? 'AdminFlow';

  return (
    <View style={[styles.shell, { backgroundColor: theme.colors.background }]}>
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        session={session}
      />

      <View style={styles.mainColumn}>
        <TopHeader
          pageTitle={pageTitle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          session={session}
        />
        <ScrollView style={styles.mainScroll} contentContainerStyle={styles.mainContent}>
          <Outlet />
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    flexDirection: 'row',
    minHeight: '100vh' as unknown as number,
    width: '100%',
  },
  mainColumn: {
    flex: 1,
    minWidth: 0,
  },
  mainScroll: {
    flex: 1,
  },
  mainContent: {
    flexGrow: 1,
  },
});
