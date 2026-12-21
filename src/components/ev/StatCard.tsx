import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';

interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  accentColor?: string;
  iconBg?: string;
  subtitle?: string;
  style?: ViewStyle;
}

export function StatCard({
  label,
  value,
  icon,
  accentColor = EVColors.electric,
  iconBg = EVColors.electricSoft,
  subtitle,
  style,
}: StatCardProps) {
  return (
    <View style={[styles.card, EVShadow.card, style]}>
      <View style={styles.topRow}>
        <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>{icon}</View>
        <View style={[styles.accentBar, { backgroundColor: accentColor }]} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      {subtitle ? (
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 140,
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.lg,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 16,
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: EVRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accentBar: {
    width: 24,
    height: 4,
    borderRadius: 2,
    opacity: 0.75,
  },
  value: {
    fontSize: 28,
    fontWeight: '700',
    color: EVColors.navy,
    letterSpacing: -0.5,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: EVColors.textSecondary,
  },
  subtitle: {
    fontSize: 11,
    color: EVColors.textMuted,
  },
});
