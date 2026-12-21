import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { usePathname, useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LogOut, Zap } from 'lucide-react-native';

import { DESKTOP_BREAKPOINT, EVColors, EVRadius, RoleMeta } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types/models';
import { confirmAction } from '@/utils/confirmAction';

export interface NavItem {
  label: string;
  shortLabel: string;
  href: Href;
  matchPath: string;
  icon: (color: string, size: number) => React.ReactNode;
}

interface ResponsiveShellProps {
  role: UserRole;
  navItems: NavItem[];
  children: React.ReactNode;
}

export function ResponsiveShell({ role, navItems, children }: ResponsiveShellProps) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;
  const pathname = usePathname();
  const router = useRouter();
  const { profile, logout } = useAuth();

  const roleMeta = RoleMeta[role];
  const accountId =
    role === 'customer'
      ? profile?.customerId
      : role === 'dealer'
        ? profile?.dealerId
        : profile?.companyId || 'ADMIN';

  const isActive = (matchPath: string) => {
    if (matchPath === '/') {
      return pathname === '/' || pathname === `/${role}` || pathname === `/(${role})`;
    }
    const normalized = pathname.replace(`/(${role})`, '');
    if (matchPath === 'index') {
      return normalized === '' || normalized === '/' || normalized === '/index';
    }
    return normalized === matchPath || normalized.startsWith(`${matchPath}/`);
  };

  const handleLogout = async () => {
    const confirmed = await confirmAction(
      'Sign Out',
      'Are you sure you want to sign out of EV CARE?',
      'Sign Out'
    );
    if (!confirmed) return;
    await logout();
    router.replace('/(auth)/login' as Href);
  };

  if (isDesktop) {
    return (
      <View style={styles.desktopRoot}>
        {/* Left Dark Navy Sidebar */}
        <View style={styles.sidebar}>
          <View style={styles.brandRow}>
            <View style={styles.brandIcon}>
              <Zap size={20} color="#FFFFFF" fill="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.brandTitle}>EV CARE</Text>
              <Text style={styles.brandSubtitle}>Complaint Portal</Text>
            </View>
          </View>

          <View style={styles.rolePill}>
            <Text style={styles.rolePillText}>{roleMeta.shortLabel.toUpperCase()}</Text>
          </View>

          <View style={styles.navList}>
            {navItems.map((item) => {
              const active = isActive(item.matchPath);
              return (
                <Pressable
                  key={item.label}
                  onPress={() => router.replace(item.href)}
                  style={({ pressed }) => [
                    styles.navItem,
                    active && styles.navItemActive,
                    pressed && !active && styles.navItemPressed,
                  ]}>
                  {item.icon(active ? '#FFFFFF' : EVColors.textOnDarkMuted, 19)}
                  <Text
                    style={[styles.navLabel, active && styles.navLabelActive]}
                    numberOfLines={1}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.sidebarFooter}>
            <View style={styles.userCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(profile?.fullName || profile?.dealershipName || 'U').charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.userName} numberOfLines={1}>
                  {profile?.dealershipName || profile?.fullName || 'User'}
                </Text>
                <Text style={styles.userId} numberOfLines={1}>
                  {accountId || profile?.email}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={handleLogout}
              style={({ pressed }) => [
                styles.logoutBtn,
                pressed && styles.logoutBtnPressed,
              ]}>
              <LogOut size={17} color="#FCA5A5" />
              <Text style={styles.logoutText}>Sign Out</Text>
            </Pressable>
          </View>
        </View>

        {/* Main Content */}
        <View style={styles.desktopMain}>{children}</View>
      </View>
    );
  }

  // Mobile layout: Main content + Bottom Tab Bar
  return (
    <SafeAreaView style={styles.mobileRoot} edges={['top', 'bottom']}>
      <View style={styles.mobileMain}>{children}</View>
      <View style={styles.bottomBar}>
        {navItems.map((item) => {
          const active = isActive(item.matchPath);
          return (
            <Pressable
              key={item.label}
              onPress={() => router.replace(item.href)}
              style={({ pressed }) => [
                styles.tabItem,
                pressed && { opacity: 0.7 },
              ]}>
              <View style={[styles.tabIconWrap, active && styles.tabIconWrapActive]}>
                {item.icon(active ? EVColors.electric : EVColors.textMuted, 20)}
              </View>
              <Text
                style={[styles.tabLabel, active && styles.tabLabelActive]}
                numberOfLines={1}>
                {item.shortLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  desktopRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: EVColors.background,
  },
  sidebar: {
    width: 264,
    backgroundColor: EVColors.navy,
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 20,
    justifyContent: 'space-between',
    borderRightWidth: 1,
    borderRightColor: EVColors.navyLight,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 6,
    marginBottom: 16,
  },
  brandIcon: {
    width: 38,
    height: 38,
    borderRadius: EVRadius.md,
    backgroundColor: EVColors.electric,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  brandSubtitle: {
    fontSize: 11,
    color: EVColors.textOnDarkMuted,
    marginTop: 1,
  },
  rolePill: {
    alignSelf: 'flex-start',
    marginLeft: 6,
    marginBottom: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: EVRadius.full,
    backgroundColor: EVColors.navySoft,
    borderWidth: 1,
    borderColor: EVColors.navyMuted,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: EVColors.electricLight,
    letterSpacing: 0.8,
  },
  navList: {
    flex: 1,
    gap: 6,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: EVRadius.md,
  },
  navItemActive: {
    backgroundColor: EVColors.electric,
  },
  navItemPressed: {
    backgroundColor: EVColors.navyLight,
  },
  navLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: EVColors.textOnDarkMuted,
  },
  navLabelActive: {
    color: '#FFFFFF',
  },
  sidebarFooter: {
    gap: 10,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: EVColors.navyLight,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: EVColors.navySoft,
    borderWidth: 1,
    borderColor: EVColors.electricLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  userName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  userId: {
    fontSize: 11,
    color: EVColors.textOnDarkMuted,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: EVRadius.md,
    backgroundColor: 'rgba(220, 38, 38, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.25)',
  },
  logoutBtnPressed: {
    backgroundColor: 'rgba(220, 38, 38, 0.24)',
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FCA5A5',
  },
  desktopMain: {
    flex: 1,
    backgroundColor: EVColors.background,
  },
  mobileRoot: {
    flex: 1,
    backgroundColor: EVColors.background,
  },
  mobileMain: {
    flex: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: EVColors.surface,
    borderTopWidth: 1,
    borderTopColor: EVColors.border,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'android' ? 10 : 6,
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 2,
  },
  tabIconWrap: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: EVRadius.full,
  },
  tabIconWrapActive: {
    backgroundColor: EVColors.electricSoft,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: EVColors.textMuted,
  },
  tabLabelActive: {
    color: EVColors.electric,
    fontWeight: '700',
  },
});
