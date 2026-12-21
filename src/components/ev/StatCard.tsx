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
  centered?: boolean;
  style?: ViewStyle;
}

export function StatCard({
  label,
  value,
  icon,
  accentColor = EVColors.electric,
  iconBg = EVColors.electricSoft,
  subtitle,
  centered = false,
  style,
}: StatCardProps) {
  return (
    <View style={[styles.card, EVShadow.card, centered && styles.centeredCard, style]}>
      <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>{icon}</View>
      <Text style={styles.value}>{value}</Text>
      <Text style={[styles.label, centered && styles.centerText]} numberOfLines={2}>
        {label}
      </Text>
      {subtitle ? (
        <Text style={[styles.subtitle, centered && styles.centerText]} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
      <View style={[styles.bottomAccent, { backgroundColor: accentColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 112,
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.lg,
    borderWidth: 1,
    borderColor: EVColors.border,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    overflow: 'hidden',
  },
  centeredCard: {
    paddingVertical: 18,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  value: {
    fontSize: 26,
    fontWeight: '800',
    color: EVColors.navy,
    letterSpacing: -0.5,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: EVColors.textSecondary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 10,
    color: EVColors.textMuted,
    textAlign: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
  bottomAccent: {
    position: 'absolute',
    bottom: 0,
    left: 20,
    right: 20,
    height: 3,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    opacity: 0.75,
  },
});
