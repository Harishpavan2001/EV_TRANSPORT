import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { usePathname, useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LogOut } from 'lucide-react-native';

import {
  DESKTOP_BREAKPOINT,
  EVColors,
  EVGradients,
  EVRadius,
  RoleMeta,
} from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types/models';
import { confirmAction } from '@/utils/confirmAction';
import { EVLogo } from './EVLogo';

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

  const initials = (profile?.dealershipName || profile?.fullName || 'U')
    .charAt(0)
    .toUpperCase();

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
      'Are you sure you want to sign out of EV-CARE?',
      'Sign Out'
    );
    if (!confirmed) return;
    await logout();
    router.replace('/(auth)/login' as Href);
  };

  if (isDesktop) {
    return (
      <View style={styles.desktopRoot}>
        {/* Left Deep Midnight Navy Sidebar */}
        <LinearGradient colors={[...EVGradients.loginBg]} style={styles.sidebar}>
          <View style={styles.sidebarBrand}>
            <EVLogo size="sm" showTagline dark />
          </View>

          <View style={styles.rolePill}>
            <View style={styles.roleDot} />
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
                  {item.icon(active ? '#FFFFFF' : '#B6C6E3', 19)}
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
                <Text style={styles.avatarText}>{initials}</Text>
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
              <LogOut size={16} color="#FCA5A5" />
              <Text style={styles.logoutText}>Sign Out</Text>
            </Pressable>
          </View>
        </LinearGradient>

        {/* Main Content */}
        <View style={styles.desktopMain}>{children}</View>
      </View>
    );
  }

  // Mobile layout matching reference: Dark Navy EV-CARE top bar + Bottom Navigation
  return (
    <SafeAreaView style={styles.mobileRoot} edges={['top', 'bottom']}>
      <LinearGradient
        colors={[...EVGradients.header]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.mobileHeader}>
        <Pressable
          onPress={handleLogout}
          style={styles.mobileHeaderIcon}
          accessibilityLabel="Sign Out">
          <LogOut size={18} color="#E2E8F0" />
        </Pressable>

        <View style={styles.mobileLogoWrap}>
          <EVLogo size="sm" dark />
        </View>

        <Pressable
          onPress={() => router.replace(`/(${role})/profile` as Href)}
          style={styles.mobileAvatar}
          accessibilityLabel="Profile">
          <Text style={styles.mobileAvatarText}>{initials}</Text>
        </Pressable>
      </LinearGradient>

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
                pressed && { opacity: 0.72 },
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
    width: 268,
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 20,
    justifyContent: 'space-between',
    borderRightWidth: 1,
    borderRightColor: 'rgba(56, 182, 255, 0.14)',
  },
  sidebarBrand: {
    alignItems: 'center',
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    marginBottom: 16,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    marginBottom: 18,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: EVRadius.full,
    backgroundColor: 'rgba(0, 149, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(56, 182, 255, 0.35)',
  },
  roleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: EVColors.cyanGlow,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#E0F2FE',
    letterSpacing: 0.9,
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
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  navLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#C7D6EE',
  },
  navLabelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sidebarFooter: {
    gap: 10,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.10)',
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: EVColors.navySoft,
    borderWidth: 1.5,
    borderColor: EVColors.electricLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  userName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  userId: {
    fontSize: 11,
    color: '#9FB6D8',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: EVRadius.md,
    backgroundColor: 'rgba(220, 38, 38, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.30)',
  },
  logoutBtnPressed: {
    backgroundColor: 'rgba(220, 38, 38, 0.28)',
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FCA5A5',
  },
  desktopMain: {
    flex: 1,
    backgroundColor: EVColors.background,
  },
  mobileRoot: {
    flex: 1,
    backgroundColor: EVColors.navyDeep,
  },
  mobileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 182, 255, 0.2)',
  },
  mobileHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ scale: 0.9 }],
  },
  mobileAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: EVColors.electric,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileAvatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  mobileMain: {
    flex: 1,
    backgroundColor: EVColors.background,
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
    paddingHorizontal: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 2,
  },
  tabIconWrap: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: EVRadius.full,
  },
  tabIconWrapActive: {
    backgroundColor: EVColors.electricSoft,
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: EVColors.textMuted,
  },
  tabLabelActive: {
    color: EVColors.electric,
    fontWeight: '700',
  },
});
