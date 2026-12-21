import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { ChevronRight } from 'lucide-react-native';

import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import type { ComplaintPriority, ComplaintStatus, EscalationStatus } from '@/types/models';
import { formatShortDate } from '@/utils/idGenerator';
import { EscalationBadge, PriorityBadge, StatusBadge } from './StatusBadge';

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
  escalationStatus?: EscalationStatus;
  thumbnail?: ImageSourcePropType;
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
  escalationStatus,
  thumbnail,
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
      <View style={styles.mainRow}>
        {thumbnail ? (
          <Image source={thumbnail} style={styles.thumb} resizeMode="cover" />
        ) : null}

        <View style={styles.body}>
          <View style={styles.topRow}>
            <Text style={styles.idText}>{complaintId}</Text>
            <StatusBadge status={status} />
          </View>

          <Text style={styles.title} numberOfLines={1}>
            {title || category}
          </Text>

          <View style={styles.metaRow}>
            <Text style={styles.metaText} numberOfLines={1}>
              {[category, vehicleModel, customerName, dealerName]
                .filter(Boolean)
                .join(' • ')}
            </Text>
          </View>

          <View style={styles.footerRow}>
            <View style={styles.footerLeft}>
              <Text style={styles.dateText}>{formatShortDate(date)}</Text>
              {priority ? <PriorityBadge priority={priority} /> : null}
              {escalationStatus === 'escalated' ? (
                <EscalationBadge status={escalationStatus} compact />
              ) : null}
            </View>
            <ChevronRight size={17} color={EVColors.textMuted} />
          </View>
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
    padding: 12,
  },
  cardPressed: {
    borderColor: EVColors.electric,
    backgroundColor: EVColors.surfaceMuted,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumb: {
    width: 68,
    height: 68,
    borderRadius: EVRadius.md,
    backgroundColor: EVColors.navyDeep,
  },
  body: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  idText: {
    fontSize: 12,
    fontWeight: '800',
    color: EVColors.navy,
    letterSpacing: 0.3,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: EVColors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    color: EVColors.textSecondary,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  dateText: {
    fontSize: 11,
    color: EVColors.textMuted,
    fontWeight: '500',
  },
});
