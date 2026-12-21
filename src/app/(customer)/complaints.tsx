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
import { useRouter, type Href } from 'expo-router';
import {
  AlertCircle,
  Building2,
  Calendar,
  Car,
  ChevronRight,
  ClipboardList,
  Search,
  Store,
  Tag,
} from 'lucide-react-native';

import { ComplaintDetailModal } from '@/components/ev/ComplaintDetailModal';
import { EmptyState } from '@/components/ev/EmptyState';
import { FilterChips } from '@/components/ev/FilterChips';
import { EscalationBadge, StatusBadge } from '@/components/ev/StatusBadge';
import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import {
  fetchCustomerAllResponses,
  fetchCustomerComplaints,
  subscribeCustomerComplaints,
  subscribeCustomerResponses,
} from '@/services/firestoreService';
import {
  COMPLAINT_STATUSES,
  type ComplaintResponse,
  type CustomerComplaint,
} from '@/types/models';
import { formatShortDate } from '@/utils/idGenerator';

const FILTER_OPTIONS = ['All', ...COMPLAINT_STATUSES] as const;
type FilterOption = (typeof FILTER_OPTIONS)[number];
const VEHICLE_THUMB = require('@/assets/images/ev/customer-ev-hero.jpg');

export default function CustomerComplaintsScreen() {
  const router = useRouter();
  const { profile } = useAuth();

  const [complaints, setComplaints] = useState<CustomerComplaint[]>([]);
  const [responses, setResponses] = useState<ComplaintResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<FilterOption>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState<CustomerComplaint | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!profile) return;
      if (isRefresh) setRefreshing(true);
      setErrorMsg(null);
      try {
        const [cList, rList] = await Promise.all([
          fetchCustomerComplaints(profile.uid),
          fetchCustomerAllResponses(profile.uid).catch(() => [] as ComplaintResponse[]),
        ]);
        setComplaints(cList);
        setResponses(rList);
        setSelected((prev) =>
          prev ? cList.find((c) => c.id === prev.id) ?? prev : null
        );
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to load complaints.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [profile]
  );

  useEffect(() => {
    if (!profile) return;
    const unsubComplaints = subscribeCustomerComplaints(
      profile.uid,
      (cList) => {
        setComplaints(cList);
        setSelected((prev) =>
          prev ? cList.find((c) => c.id === prev.id) ?? prev : null
        );
        setLoading(false);
      },
      (msg) => {
        setErrorMsg(msg);
        setLoading(false);
      }
    );
    const unsubResponses = subscribeCustomerResponses(
      profile.uid,
      (rList) => setResponses(rList)
    );
    return () => {
      unsubComplaints();
      unsubResponses();
    };
  }, [profile]);

  const latestResponsesMap = useMemo(() => {
    const map = new Map<
      string,
      { dealer?: ComplaintResponse; company?: ComplaintResponse }
    >();
    for (const r of responses) {
      const existing = map.get(r.complaintDocId) ?? {};
      if (r.authorRole === 'dealer') existing.dealer = r;
      if (r.authorRole === 'company') existing.company = r;
      map.set(r.complaintDocId, existing);
    }
    return map;
  }, [responses]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.complaintId.toLowerCase().includes(q) ||
        item.vehicleModel.toLowerCase().includes(q) ||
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
          <Text style={styles.pageTitle}>My Complaints ({filtered.length})</Text>
          <Text style={styles.pageSubtitle}>
            Track every ticket, status update, dealer response, and company response.
          </Text>
        </View>

        <View style={styles.searchBox}>
          <Search size={17} color={EVColors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search ID, vehicle model, category, or description..."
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
              complaints.length === 0 ? 'No complaints submitted yet' : 'No matching complaints'
            }
            description={
              complaints.length === 0
                ? 'Submit your first complaint from Raise Complaint to track repairs here.'
                : 'Try changing the status filter or clearing the search box.'
            }
            actionLabel={complaints.length === 0 ? 'Raise Complaint' : undefined}
            onAction={
              complaints.length === 0
                ? () => router.push('/(customer)/new-complaint' as Href)
                : undefined
            }
          />
        ) : (
          <View style={styles.list}>
            {filtered.map((item) => {
              const pair = latestResponsesMap.get(item.id);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setSelected(item)}
                  style={({ pressed }) => [
                    styles.card,
                    EVShadow.card,
                    pressed && { borderColor: EVColors.electric },
                  ]}>
                  <View style={styles.cardHeaderRow}>
                    <Image source={VEHICLE_THUMB} style={styles.cardThumb} resizeMode="cover" />
                    <View style={{ flex: 1, gap: 6 }}>
                      <View style={styles.topRow}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <Text style={styles.idText}>{item.complaintId}</Text>
                          <EscalationBadge status={item.escalationStatus} compact />
                        </View>
                        <StatusBadge status={item.status} />
                      </View>
                      <Text style={styles.cardHeadline} numberOfLines={1}>
                        {item.title || item.category}
                      </Text>
                      <View style={styles.metaRow}>
                        <View style={styles.metaChip}>
                          <Car size={12} color={EVColors.textMuted} />
                          <Text style={styles.metaText}>
                            {item.vehicleBrand ? `${item.vehicleBrand} ` : ''}
                            {item.vehicleModel}
                          </Text>
                        </View>
                        <View style={styles.metaChip}>
                          <Store size={12} color={EVColors.electric} />
                          <Text style={styles.metaText}>
                            {item.dealerName || item.dealerId}
                          </Text>
                        </View>
                        <View style={styles.metaChip}>
                          <Tag size={12} color={EVColors.textMuted} />
                          <Text style={styles.metaText}>{item.category}</Text>
                        </View>
                        <View style={styles.metaChip}>
                          <Calendar size={12} color={EVColors.textMuted} />
                          <Text style={styles.metaText}>{formatShortDate(item.createdAt)}</Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  <Text style={styles.description} numberOfLines={2}>
                    {item.description}
                  </Text>

                  {/* Dealer & Company Response Previews */}
                  <View style={styles.responsesPreview}>
                    <View style={styles.responseMini}>
                      <View style={styles.responseMiniHeader}>
                        <Store size={12} color="#0284C7" />
                        <Text style={styles.responseMiniTitle}>Dealer Response</Text>
                      </View>
                      <Text style={styles.responseMiniText} numberOfLines={2}>
                        {pair?.dealer?.message || 'Awaiting dealer response'}
                      </Text>
                    </View>
                    <View style={styles.responseMini}>
                      <View style={styles.responseMiniHeader}>
                        <Building2 size={12} color={EVColors.navy} />
                        <Text style={styles.responseMiniTitle}>Company Response</Text>
                      </View>
                      <Text style={styles.responseMiniText} numberOfLines={2}>
                        {pair?.company?.message || 'Awaiting company response'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.footer}>
                    <Text style={styles.viewDetailsText}>View Full Details & History</Text>
                    <ChevronRight size={15} color={EVColors.electric} />
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <ComplaintDetailModal
        visible={!!selected}
        complaint={selected ? { type: 'customer', data: selected } : null}
        currentUser={profile}
        canUpdateStatus={false}
        canRespond={false}
        onClose={() => setSelected(null)}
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
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardThumb: {
    width: 68,
    height: 68,
    borderRadius: EVRadius.md,
    backgroundColor: EVColors.navyDeep,
  },
  cardHeadline: {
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
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 12,
    color: EVColors.textSecondary,
    fontWeight: '600',
  },
  description: {
    fontSize: 14,
    color: EVColors.textPrimary,
    lineHeight: 20,
  },
  responsesPreview: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  responseMini: {
    flex: 1,
    minWidth: 180,
    backgroundColor: EVColors.surfaceMuted,
    borderRadius: EVRadius.md,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 10,
    gap: 4,
  },
  responseMiniHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  responseMiniTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: EVColors.navy,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  responseMiniText: {
    fontSize: 12,
    color: EVColors.textSecondary,
    lineHeight: 17,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: EVColors.border,
  },
  viewDetailsText: {
    fontSize: 12,
    fontWeight: '700',
    color: EVColors.electric,
  },
});
