import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import {
  AlertCircle,
  Building2,
  Calendar,
  ChevronRight,
  MessageSquare,
  Plus,
  Tag,
} from 'lucide-react-native';

import { ComplaintDetailModal } from '@/components/ev/ComplaintDetailModal';
import { EmptyState } from '@/components/ev/EmptyState';
import { FilterChips } from '@/components/ev/FilterChips';
import { StatusBadge } from '@/components/ev/StatusBadge';
import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import {
  fetchDealerAllResponses,
  fetchDealerCompanyComplaints,
  subscribeDealerCompanyComplaints,
  subscribeDealerResponses,
} from '@/services/firestoreService';
import {
  COMPLAINT_STATUSES,
  type ComplaintResponse,
  type DealerComplaint,
} from '@/types/models';
import { formatShortDate } from '@/utils/idGenerator';

const FILTER_OPTIONS = ['All', ...COMPLAINT_STATUSES] as const;
type FilterOption = (typeof FILTER_OPTIONS)[number];

export default function DealerCompanyComplaintsScreen() {
  const router = useRouter();
  const { profile } = useAuth();

  const [complaints, setComplaints] = useState<DealerComplaint[]>([]);
  const [responses, setResponses] = useState<ComplaintResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<FilterOption>('All');
  const [selected, setSelected] = useState<DealerComplaint | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!profile?.dealerId) return;
      if (isRefresh) setRefreshing(true);
      setErrorMsg(null);
      try {
        const [list, rList] = await Promise.all([
          fetchDealerCompanyComplaints(profile.dealerId),
          fetchDealerAllResponses(profile.dealerId).catch(() => [] as ComplaintResponse[]),
        ]);
        setComplaints(list);
        setResponses(rList.filter((r) => r.complaintType === 'dealer'));
        setSelected((prev) =>
          prev ? list.find((c) => c.id === prev.id) ?? prev : null
        );
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to load your company complaints.'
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
    const unsubComplaints = subscribeDealerCompanyComplaints(
      dealerId,
      (list) => {
        setComplaints(list);
        setSelected((prev) =>
          prev ? list.find((c) => c.id === prev.id) ?? prev : null
        );
        setLoading(false);
      },
      (msg) => {
        setErrorMsg(msg);
        setLoading(false);
      }
    );
    const unsubResponses = subscribeDealerResponses(
      dealerId,
      (rList) => setResponses(rList.filter((r) => r.complaintType === 'dealer'))
    );
    return () => {
      unsubComplaints();
      unsubResponses();
    };
  }, [profile]);

  const responseMetaByDoc = useMemo(() => {
    const map = new Map<string, { count: number; latestCompany?: ComplaintResponse }>();
    for (const r of responses) {
      const entry = map.get(r.complaintDocId) ?? { count: 0 };
      entry.count += 1;
      if (r.authorRole === 'company') {
        entry.latestCompany = r;
      }
      map.set(r.complaintDocId, entry);
    }
    return map;
  }, [responses]);

  if (!profile) return null;

  const filtered = complaints.filter(
    (item) => statusFilter === 'All' || item.status === statusFilter
  );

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
        <View style={styles.topRow}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.pageTitle}>My Company Complaints ({filtered.length})</Text>
            <Text style={styles.pageSubtitle}>
              Strictly isolated from customers — visible only to your dealership and Company Admin.
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/(dealer)/raise-company-complaint' as Href)}
            style={({ pressed }) => [
              styles.addBtn,
              pressed && { backgroundColor: EVColors.electricDark },
            ]}>
            <Plus size={18} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Raise New</Text>
          </Pressable>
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
            icon={<Building2 size={26} color={EVColors.electric} />}
            title="No company escalations yet"
            description="Raise spare-part delays, warranty approvals, or technical escalations directly to the EV CARE Company team."
            actionLabel="Raise Company Complaint"
            onAction={() => router.push('/(dealer)/raise-company-complaint' as Href)}
          />
        ) : (
          <View style={styles.list}>
            {filtered.map((item) => {
              const meta = responseMetaByDoc.get(item.id);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setSelected(item)}
                  style={({ pressed }) => [
                    styles.card,
                    EVShadow.card,
                    pressed && { borderColor: EVColors.electric },
                  ]}>
                  <View style={styles.cardTop}>
                    <Text style={styles.idText}>{item.complaintId}</Text>
                    <StatusBadge status={item.status} />
                  </View>

                  <Text style={styles.subject}>{item.title}</Text>

                  <View style={styles.metaRow}>
                    <View style={styles.metaChip}>
                      <Tag size={13} color={EVColors.textMuted} />
                      <Text style={styles.metaText}>{item.category}</Text>
                    </View>
                    <View style={styles.metaChip}>
                      <Calendar size={13} color={EVColors.textMuted} />
                      <Text style={styles.metaText}>{formatShortDate(item.createdAt)}</Text>
                    </View>
                    <View style={styles.metaChip}>
                      <MessageSquare size={13} color={EVColors.textMuted} />
                      <Text style={styles.metaText}>{meta?.count ?? 0} replies</Text>
                    </View>
                  </View>

                  <Text style={styles.description} numberOfLines={2}>
                    {item.description}
                  </Text>

                  <View style={styles.companyReplyBox}>
                    <View style={styles.replyHeader}>
                      <Building2 size={12} color={EVColors.navy} />
                      <Text style={styles.replyLabel}>Latest Company Response</Text>
                    </View>
                    <Text style={styles.replyText} numberOfLines={2}>
                      {meta?.latestCompany?.message || 'Awaiting company response'}
                    </Text>
                  </View>

                  <View style={styles.footer}>
                    <Text style={styles.viewDetailsText}>View Full Response History</Text>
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
        complaint={selected ? { type: 'dealer', data: selected } : null}
        currentUser={profile}
        canUpdateStatus={false}
        canRespond={true}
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: EVColors.electric,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: EVRadius.md,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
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
  cardTop: {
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
  subject: {
    fontSize: 16,
    fontWeight: '800',
    color: EVColors.navy,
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
  companyReplyBox: {
    backgroundColor: EVColors.surfaceMuted,
    borderRadius: EVRadius.md,
    borderWidth: 1,
    borderColor: EVColors.border,
    borderLeftWidth: 3,
    borderLeftColor: EVColors.navy,
    padding: 10,
    gap: 4,
  },
  replyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  replyLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: EVColors.navy,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  replyText: {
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
