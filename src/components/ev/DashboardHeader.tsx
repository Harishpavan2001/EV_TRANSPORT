import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LogOut, RefreshCw, User } from 'lucide-react-native';

import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';

interface DashboardHeaderProps {
  title: string;
  subtitle?: string;
  badgeText?: string;
  onProfilePress?: () => void;
  onLogoutPress?: () => void;
  onRefreshPress?: () => void;
  refreshing?: boolean;
}

export function DashboardHeader({
  title,
  subtitle,
  badgeText,
  onProfilePress,
  onLogoutPress,
  onRefreshPress,
  refreshing = false,
}: DashboardHeaderProps) {
  return (
    <View style={[styles.container, EVShadow.card]}>
      <View style={styles.left}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.subRow}>
          {badgeText ? (
            <View style={styles.idBadge}>
              <Text style={styles.idBadgeText}>{badgeText}</Text>
            </View>
          ) : null}
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.actions}>
        {onRefreshPress ? (
          <Pressable
            onPress={onRefreshPress}
            disabled={refreshing}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
            accessibilityLabel="Refresh data">
            <RefreshCw
              size={18}
              color={refreshing ? EVColors.textMuted : EVColors.navy}
            />
          </Pressable>
        ) : null}
        {onProfilePress ? (
          <Pressable
            onPress={onProfilePress}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
            accessibilityLabel="Open profile">
            <User size={18} color={EVColors.navy} />
          </Pressable>
        ) : null}
        {onLogoutPress ? (
          <Pressable
            onPress={onLogoutPress}
            style={({ pressed }) => [styles.logoutBtn, pressed && styles.logoutBtnPressed]}
            accessibilityLabel="Logout">
            <LogOut size={16} color={EVColors.danger} />
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.lg,
    borderWidth: 1,
    borderColor: EVColors.border,
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 12,
  },
  left: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: EVColors.navy,
    letterSpacing: -0.3,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  idBadge: {
    backgroundColor: EVColors.electricSoft,
    borderColor: EVColors.electricBorder,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: EVRadius.full,
  },
  idBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: EVColors.electricDark,
    letterSpacing: 0.4,
  },
  subtitle: {
    fontSize: 13,
    color: EVColors.textMuted,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: EVRadius.md,
    backgroundColor: EVColors.surfaceMuted,
    borderWidth: 1,
    borderColor: EVColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPressed: {
    backgroundColor: EVColors.border,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: EVRadius.md,
    backgroundColor: EVColors.dangerSoft,
    borderWidth: 1,
    borderColor: EVColors.dangerBorder,
  },
  logoutBtnPressed: {
    opacity: 0.8,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '600',
    color: EVColors.danger,
  },
});
