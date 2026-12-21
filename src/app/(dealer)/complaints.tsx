import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  AlertCircle,
  Calendar,
  Car,
  ChevronRight,
  ClipboardList,
  Phone,
  Search,
  Tag,
  User,
} from 'lucide-react-native';

import { ComplaintDetailModal } from '@/components/ev/ComplaintDetailModal';
import { EmptyState } from '@/components/ev/EmptyState';
import { FilterChips } from '@/components/ev/FilterChips';
import { EscalationBadge, StatusBadge } from '@/components/ev/StatusBadge';
import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import {
  fetchDealerAssignedComplaints,
  subscribeDealerAssignedComplaints,
} from '@/services/firestoreService';
import { COMPLAINT_STATUSES, type CustomerComplaint } from '@/types/models';
import { formatShortDate } from '@/utils/idGenerator';

const FILTER_OPTIONS = ['All', ...COMPLAINT_STATUSES] as const;
type FilterOption = (typeof FILTER_OPTIONS)[number];
const VEHICLE_THUMB = require('@/assets/images/ev/customer-ev-hero.jpg');

export default function DealerComplaintsScreen() {
  const { profile } = useAuth();
  const [complaints, setComplaints] = useState<CustomerComplaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<FilterOption>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState<CustomerComplaint | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!profile?.dealerId) return;
      if (isRefresh) setRefreshing(true);
      setErrorMsg(null);
      try {
        const list = await fetchDealerAssignedComplaints(profile.dealerId);
        setComplaints(list);
        setSelectedComplaint((prev) =>
          prev ? list.find((c) => c.id === prev.id) ?? prev : null
        );
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to load assigned complaints.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [profile]
  );

  useEffect(() => {
    const dealerId = profile?.dealerId;
    if (!dealerId) {
      let active = true;
      Promise.resolve().then(() => {
        if (!active) return;
        setLoading(false);
        setErrorMsg('Dealer ID is missing on your profile. Contact Company Admin.');
      });
      return () => {
        active = false;
      };
    }
    const unsubscribe = subscribeDealerAssignedComplaints(
      dealerId,
      (list) => {
        setComplaints(list);
        setSelectedComplaint((prev) =>
          prev ? list.find((c) => c.id === prev.id) ?? prev : null
        );
        setLoading(false);
      },
      (msg) => {
        setErrorMsg(msg);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [profile]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.complaintId.toLowerCase().includes(q) ||
        item.customerName.toLowerCase().includes(q) ||
        item.customerPhone.toLowerCase().includes(q) ||
        item.vehicleModel.toLowerCase().includes(q) ||
        item.registrationNumber.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [complaints, statusFilter, searchQuery]);

  if (!profile) return null;

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={EVColors.electric}
          />
        }>
        <View style={styles.headerBlock}>
          <Text style={styles.pageTitle}>Customer Complaints ({filtered.length})</Text>
          <Text style={styles.pageSubtitle}>
            Complaints assigned to Dealer ID{' '}
            <Text style={{ fontWeight: '700', color: EVColors.navy }}>
              {profile.dealerId || '—'}
            </Text>
            . Tap any card to respond or update status.
          </Text>
        </View>

        <View style={styles.searchBox}>
          <Search size={17} color={EVColors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search ID, customer, registration, vehicle, or issue..."
            placeholderTextColor={EVColors.textMuted}
            style={styles.searchInput}
          />
        </View>

        <FilterChips
          options={FILTER_OPTIONS}
          selected={statusFilter}
          onSelect={setStatusFilter}
        />

        {errorMsg ? (
          <View style={styles.errorBox}>
            <AlertCircle size={18} color={EVColors.danger} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator size="large" color={EVColors.electric} style={{ marginTop: 24 }} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ClipboardList size={26} color={EVColors.electric} />}
            title={
              complaints.length === 0
                ? 'No assigned customer complaints'
                : 'No matching customer complaints'
            }
            description={
              complaints.length === 0
                ? 'Complaints linked to your dealership Dealer ID will appear here automatically.'
                : 'Try changing the status filter or clearing the search box.'
            }
          />
        ) : (
          <View style={styles.list}>
            {filtered.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => setSelectedComplaint(item)}
                style={({ pressed }) => [
                  styles.card,
                  EVShadow.card,
                  pressed && { borderColor: EVColors.electric },
                ]}>
                <View style={styles.thumbRow}>
                  <Image source={VEHICLE_THUMB} style={styles.thumbImg} resizeMode="cover" />
                  <View style={{ flex: 1, gap: 6 }}>
                    <View style={styles.topRow}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <Text style={styles.idText}>{item.complaintId}</Text>
                        <EscalationBadge status={item.escalationStatus} compact />
                      </View>
                      <StatusBadge status={item.status} />
                    </View>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {item.title || item.category}
                    </Text>
                  </View>
                </View>

                <View style={styles.infoGrid}>
                  <View style={styles.infoPill}>
                    <User size={13} color={EVColors.electric} />
                    <Text style={styles.infoPillText}>
                      {item.customerName}
                    </Text>
                  </View>
                  <View style={styles.infoPill}>
                    <Phone size={13} color={EVColors.electric} />
                    <Text style={styles.infoPillText}>
                      {item.customerPhone || item.customerEmail || '—'}
                    </Text>
                  </View>
                  <View style={styles.infoPill}>
                    <Car size={13} color={EVColors.navy} />
                    <Text style={styles.infoPillText}>
                      {item.vehicleBrand ? `${item.vehicleBrand} ` : ''}
                      {item.vehicleModel} ({item.registrationNumber || 'N/A'})
                    </Text>
                  </View>
                  <View style={styles.infoPill}>
                    <Tag size={13} color={EVColors.textMuted} />
                    <Text style={styles.infoPillText}>{item.category}</Text>
                  </View>
                </View>

                <Text style={styles.description} numberOfLines={2}>
                  {item.description}
                </Text>

                <View style={styles.footer}>
                  <View style={styles.dateRow}>
                    <Calendar size={13} color={EVColors.textMuted} />
                    <Text style={styles.dateText}>{formatShortDate(item.createdAt)}</Text>
                  </View>
                  <View style={styles.actionRow}>
                    <Text style={styles.actionText}>Respond / Update Status</Text>
                    <ChevronRight size={15} color={EVColors.electric} />
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      <ComplaintDetailModal
        visible={!!selectedComplaint}
        complaint={selectedComplaint ? { type: 'customer', data: selectedComplaint } : null}
        currentUser={profile}
        canUpdateStatus={true}
        canRespond={true}
        onClose={() => setSelectedComplaint(null)}
        onUpdated={() => loadData(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: EVColors.background,
  },
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 36,
    maxWidth: 1120,
    width: '100%',
    alignSelf: 'center',
  },
  headerBlock: {
    gap: 4,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: EVColors.navy,
  },
  pageSubtitle: {
    fontSize: 13,
    color: EVColors.textMuted,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: EVColors.surface,
    borderWidth: 1,
    borderColor: EVColors.border,
    borderRadius: EVRadius.md,
    paddingHorizontal: 14,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: EVColors.textPrimary,
    paddingVertical: 8,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: EVColors.dangerSoft,
    borderColor: EVColors.dangerBorder,
    borderWidth: 1,
    borderRadius: EVRadius.md,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: EVColors.danger,
  },
  list: {
    gap: 12,
  },
  card: {
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.lg,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 16,
    gap: 10,
  },
  thumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumbImg: {
    width: 60,
    height: 60,
    borderRadius: EVRadius.md,
    backgroundColor: EVColors.navyDeep,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: EVColors.navy,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  idText: {
    fontSize: 12,
    fontWeight: '700',
    color: EVColors.navy,
    backgroundColor: EVColors.background,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: EVRadius.sm,
    overflow: 'hidden',
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: EVColors.surfaceMuted,
    borderWidth: 1,
    borderColor: EVColors.border,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: EVRadius.sm,
  },
  infoPillText: {
    fontSize: 12,
    color: EVColors.textSecondary,
    fontWeight: '600',
  },
  description: {
    fontSize: 14,
    color: EVColors.textPrimary,
    lineHeight: 20,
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
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '700',
    color: EVColors.electric,
  },
});
