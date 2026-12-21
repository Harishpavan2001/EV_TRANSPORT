import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { EVColors, EVRadius, PriorityStyles, RoleMeta, StatusStyles } from '@/constants/evTheme';
import type {
  ComplaintPriority,
  ComplaintStatus,
  EscalationStatus,
  UserRole,
} from '@/types/models';

export function EscalationBadge({
  status,
  compact = false,
}: {
  status: EscalationStatus;
  compact?: boolean;
}) {
  const isEscalated = status === 'escalated';
  if (!isEscalated && compact) return null;
  return (
    <View
      style={[
        styles.escalationBadge,
        isEscalated ? styles.escalationActive : styles.escalationNormal,
      ]}>
      <View
        style={[
          styles.dot,
          { backgroundColor: isEscalated ? '#B91C1C' : '#0284C7' },
        ]}
      />
      <Text
        style={[
          styles.escalationLabel,
          { color: isEscalated ? '#B91C1C' : '#0369A1' },
        ]}>
        {isEscalated ? 'Escalated to Company' : 'Assigned to Dealer'}
      </Text>
    </View>
  );
}

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const palette = StatusStyles[status] ?? StatusStyles.New;
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}>
      <View style={[styles.dot, { backgroundColor: palette.dot }]} />
      <Text style={[styles.label, { color: palette.text }]}>{status}</Text>
    </View>
  );
}

export function PriorityBadge({ priority }: { priority: ComplaintPriority }) {
  const palette = PriorityStyles[priority] ?? PriorityStyles.Medium;
  return (
    <View
      style={[
        styles.priorityBadge,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}>
      <Text style={[styles.priorityLabel, { color: palette.text }]}>{priority}</Text>
    </View>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const meta = RoleMeta[role];
  const color = role === 'company' ? EVColors.navy : meta.accent;
  return (
    <View
      style={[
        styles.priorityBadge,
        { backgroundColor: meta.softBg, borderColor: EVColors.border },
      ]}>
      <Text style={[styles.priorityLabel, { color }]}>{meta.shortLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: EVRadius.full,
    borderWidth: 1,
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  priorityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: EVRadius.sm,
    borderWidth: 1,
  },
  priorityLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  escalationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: EVRadius.full,
    borderWidth: 1,
    gap: 5,
  },
  escalationActive: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  escalationNormal: {
    backgroundColor: '#F0F9FF',
    borderColor: '#BAE6FD',
  },
  escalationLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
});
