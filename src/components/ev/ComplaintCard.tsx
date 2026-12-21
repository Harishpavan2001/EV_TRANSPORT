import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, Car, ChevronRight, Store, Tag, User } from 'lucide-react-native';

import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import type { ComplaintPriority, ComplaintStatus } from '@/types/models';
import { formatShortDate } from '@/utils/idGenerator';
import { PriorityBadge, StatusBadge } from './StatusBadge';

interface ComplaintCardProps {
  complaintId: string;
  title: string;
  category: string;
  date?: string;
  status: ComplaintStatus;
  priority?: ComplaintPriority;
  vehicleModel?: string;
  dealerName?: string;
  customerName?: string;
  onPress: () => void;
}

export function ComplaintCard({
  complaintId,
  title,
  category,
  date,
  status,
  priority,
  vehicleModel,
  dealerName,
  customerName,
  onPress,
}: ComplaintCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        EVShadow.card,
        pressed && styles.cardPressed,
      ]}>
      <View style={styles.topRow}>
        <View style={styles.idRow}>
          <Text style={styles.idText}>{complaintId}</Text>
          {priority ? <PriorityBadge priority={priority} /> : null}
        </View>
        <StatusBadge status={status} />
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {title || category}
      </Text>

      <View style={styles.metaRow}>
        <View style={styles.metaChip}>
          <Tag size={13} color={EVColors.textMuted} />
          <Text style={styles.metaText} numberOfLines={1}>
            {category}
          </Text>
        </View>
        {vehicleModel ? (
          <View style={styles.metaChip}>
            <Car size={13} color={EVColors.textMuted} />
            <Text style={styles.metaText} numberOfLines={1}>
              {vehicleModel}
            </Text>
          </View>
        ) : null}
        {customerName ? (
          <View style={styles.metaChip}>
            <User size={13} color={EVColors.textMuted} />
            <Text style={styles.metaText} numberOfLines={1}>
              {customerName}
            </Text>
          </View>
        ) : null}
        {dealerName ? (
          <View style={styles.metaChip}>
            <Store size={13} color={EVColors.textMuted} />
            <Text style={styles.metaText} numberOfLines={1}>
              {dealerName}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.footer}>
        <View style={styles.dateRow}>
          <Calendar size={13} color={EVColors.textMuted} />
          <Text style={styles.dateText}>{formatShortDate(date)}</Text>
        </View>
        <View style={styles.viewRow}>
          <Text style={styles.viewText}>View Details</Text>
          <ChevronRight size={15} color={EVColors.electric} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.lg,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 16,
    gap: 10,
  },
  cardPressed: {
    borderColor: EVColors.electric,
    backgroundColor: EVColors.surfaceMuted,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  idText: {
    fontSize: 12,
    fontWeight: '700',
    color: EVColors.navy,
    letterSpacing: 0.4,
    backgroundColor: EVColors.background,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: EVRadius.sm,
    overflow: 'hidden',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: EVColors.textPrimary,
    lineHeight: 21,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '100%',
  },
  metaText: {
    fontSize: 12,
    color: EVColors.textSecondary,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: EVColors.border,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dateText: {
    fontSize: 12,
    color: EVColors.textMuted,
  },
  viewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewText: {
    fontSize: 12,
    fontWeight: '700',
    color: EVColors.electric,
  },
});
