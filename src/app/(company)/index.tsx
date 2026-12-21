import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Sparkles,
  Store,
  Users,
} from 'lucide-react-native';

import { ComplaintCard } from '@/components/ev/ComplaintCard';
import { ComplaintDetailModal } from '@/components/ev/ComplaintDetailModal';
import { EmptyState } from '@/components/ev/EmptyState';
import { HeroBanner } from '@/components/ev/HeroBanner';
import { StatCard } from '@/components/ev/StatCard';
import { StatusBadge } from '@/components/ev/StatusBadge';
import { DESKTOP_BREAKPOINT, EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import {
  fetchAllDealerComplaints,
  fetchAllUsers,
  fetchEscalatedCustomerComplaints,
  subscribeAllDealerComplaints,
  subscribeAllUsers,
  subscribeEscalatedCustomerComplaints,
} from '@/services/firestoreService';
import type {
  CustomerComplaint,
  DealerComplaint,
  UserProfile,
} from '@/types/models';
import { formatShortDate } from '@/utils/idGenerator';

const COMPANY_HERO = require('@/assets/images/ev/company-hq-hero.jpg');
const VEHICLE_THUMB = require('@/assets/images/ev/customer-ev-hero.jpg');
const DEALER_THUMB = require('@/assets/images/ev/dealer-building-hero.jpg');

type SelectedUnion =
  | { type: 'customer'; data: CustomerComplaint }
  | { type: 'dealer'; data: DealerComplaint };

export default function CompanyDashboardScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;
  const router = useRouter();
  const { profile } = useAuth();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [customerComplaints, setCustomerComplaints] = useState<CustomerComplaint[]>([]);
  const [dealerComplaints, setDealerComplaints] = useState<DealerComplaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selected, setSelected] = useState<SelectedUnion | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setErrorMsg(null);
    try {
      const [uList, cList, dList] = await Promise.all([
        fetchAllUsers(),
        fetchEscalatedCustomerComplaints(),
        fetchAllDealerComplaints(),
      ]);
      setUsers(uList);
      setCustomerComplaints(cList);
      setDealerComplaints(dList);
      setSelected((prev) => {
        if (!prev) return null;
        if (prev.type === 'customer') {
          const found = cList.find((c) => c.id === prev.data.id);
          return found ? { type: 'customer', data: found } : prev;
        }
        const found = dList.find((d) => d.id === prev.data.id);
        return found ? { type: 'dealer', data: found } : prev;
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to load company analytics.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const unsubUsers = subscribeAllUsers(
      (uList) => setUsers(uList),
      (msg) => setErrorMsg(msg)
    );
    const unsubCustomer = subscribeEscalatedCustomerComplaints(
      (cList) => {
        setCustomerComplaints(cList);
        setSelected((prev) => {
          if (!prev || prev.type !== 'customer') return prev;
          const found = cList.find((c) => c.id === prev.data.id);
          return found ? { type: 'customer', data: found } : prev;
        });
        setLoading(false);
      },
      (msg) => {
        setErrorMsg(msg);
        setLoading(false);
      }
    );
    const unsubDealer = subscribeAllDealerComplaints(
      (dList) => {
        setDealerComplaints(dList);
        setSelected((prev) => {
          if (!prev || prev.type !== 'dealer') return prev;
          const found = dList.find((d) => d.id === prev.data.id);
          return found ? { type: 'dealer', data: found } : prev;
        });
      },
      (msg) => setErrorMsg(msg)
    );
    return () => {
      unsubUsers();
      unsubCustomer();
      unsubDealer();
    };
  }, []);

  const stats = useMemo(() => {
    const totalCustomers = users.filter((u) => u.role === 'customer').length;
    const totalDealers = users.filter((u) => u.role === 'dealer').length;
    const totalCustomerComplaints = customerComplaints.length;
    const totalDealerComplaints = dealerComplaints.length;

    const allStatuses = [
      ...customerComplaints.map((c) => c.status),
      ...dealerComplaints.map((d) => d.status),
    ];

    return {
      totalCustomers,
      totalDealers,
      totalCustomerComplaints,
      totalDealerComplaints,
      newCount: allStatuses.filter((s) => s === 'New').length,
      inReview: allStatuses.filter((s) => s === 'In Review').length,
      inProgress: allStatuses.filter((s) => s === 'In Progress').length,
      resolved: allStatuses.filter((s) => s === 'Resolved').length,
      closed: allStatuses.filter((s) => s === 'Closed').length,
    };
  }, [users, customerComplaints, dealerComplaints]);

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
        {/* Futuristic Automotive HQ Hero Banner matching Reference */}
        <HeroBanner
          title="Welcome, Admin!"
          subtitle="Manage escalated complaints and oversee the EV-CARE network."
          badgeText={profile.companyId || 'COMPANY ADMIN'}
          image={COMPANY_HERO}
          height={isDesktop ? 196 : 164}
        />

        {errorMsg ? (
          <View style={styles.errorBox}>
            <AlertCircle size={18} color={EVColors.danger} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {/* Network Totals matching Reference Admin Screen */}
        <View style={styles.statsRow}>
          <StatCard
            label="Escalated"
            value={stats.totalCustomerComplaints}
            icon={<AlertTriangle size={20} color="#C25900" />}
            iconBg="#FFF4E5"
            accentColor="#F97316"
          />
          <StatCard
            label="Dealer Tickets"
            value={stats.totalDealerComplaints}
            icon={<Building2 size={20} color={EVColors.info} />}
            iconBg={EVColors.infoSoft}
            accentColor={EVColors.info}
          />
          <StatCard
            label="Customers"
            value={stats.totalCustomers}
            icon={<Users size={20} color={EVColors.success} />}
            iconBg={EVColors.successSoft}
            accentColor={EVColors.success}
          />
          <StatCard
            label="Dealers"
            value={stats.totalDealers}
            icon={<Store size={20} color={EVColors.purple} />}
            iconBg={EVColors.purpleSoft}
            accentColor={EVColors.purple}
          />
        </View>

        {/* Complaint Status Analytics */}
        <Text style={styles.groupLabel}>
          Status Analytics (Escalated + Dealer Complaints)
        </Text>
        <View style={styles.statsRow}>
          <StatCard
            label="New"
            value={stats.newCount}
            icon={<Sparkles size={18} color="#C25900" />}
            iconBg="#FFF4E5"
            accentColor="#F97316"
          />
          <StatCard
            label="In Review"
            value={stats.inReview}
            icon={<Eye size={18} color={EVColors.warning} />}
            iconBg={EVColors.warningSoft}
            accentColor={EVColors.warning}
          />
          <StatCard
            label="In Progress"
            value={stats.inProgress}
            icon={<Clock size={18} color={EVColors.info} />}
            iconBg={EVColors.infoSoft}
            accentColor={EVColors.info}
          />
          <StatCard
            label="Resolved"
            value={stats.resolved}
            icon={<CheckCircle2 size={18} color={EVColors.success} />}
            iconBg={EVColors.successSoft}
            accentColor={EVColors.success}
          />
          <StatCard
            label="Closed"
            value={stats.closed}
            icon={<Archive size={18} color="#475569" />}
            iconBg="#F1F5F9"
            accentColor="#64748B"
          />
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={EVColors.electric} style={{ marginTop: 24 }} />
        ) : (
          <>
            {/* Section A: Escalated Customer Complaints */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <ClipboardList size={19} color="#B91C1C" />
                  <Text style={styles.sectionTitle}>
                    Escalated Complaints ({customerComplaints.length})
                  </Text>
                </View>
                <Pressable
                  onPress={() => router.push('/(company)/customer-complaints' as Href)}
                  hitSlop={8}>
                  <Text style={styles.viewAll}>View All →</Text>
                </Pressable>
              </View>

              {customerComplaints.length === 0 ? (
                <EmptyState
                  icon={<ClipboardList size={26} color={EVColors.electric} />}
                  title="No escalated customer complaints"
                  description="Complaints are handled directly by dealers first. Only tickets forwarded by dealers appear here."
                />
              ) : isDesktop ? (
                <View style={[styles.tableCard, EVShadow.card]}>
                  <View style={styles.tableHeader}>
                    <Text style={[styles.th, { flex: 1.1 }]}>Complaint ID</Text>
                    <Text style={[styles.th, { flex: 1.3 }]}>Customer</Text>
                    <Text style={[styles.th, { flex: 1.3 }]}>Dealer</Text>
                    <Text style={[styles.th, { flex: 1.6 }]}>Escalation Reason</Text>
                    <Text style={[styles.th, { flex: 0.9 }]}>Date</Text>
                    <Text style={[styles.th, { flex: 1.0 }]}>Status</Text>
                  </View>
                  {customerComplaints.slice(0, 6).map((item, idx) => (
                    <Pressable
                      key={item.id}
                      onPress={() => setSelected({ type: 'customer', data: item })}
                      style={({ pressed }) => [
                        styles.tableRow,
                        idx % 2 === 1 && styles.tableRowAlt,
                        pressed && { backgroundColor: EVColors.electricSoft },
                      ]}>
                      <Text style={[styles.tdBold, { flex: 1.1 }]}>{item.complaintId}</Text>
                      <Text style={[styles.td, { flex: 1.3 }]} numberOfLines={1}>
                        {item.customerName}
                      </Text>
                      <Text style={[styles.td, { flex: 1.3 }]} numberOfLines={1}>
                        {item.dealerName || item.dealerId}
                      </Text>
                      <Text style={[styles.td, { flex: 1.6 }]} numberOfLines={1}>
                        {item.escalationReason || '—'}
                      </Text>
                      <Text style={[styles.tdMuted, { flex: 0.9 }]}>
                        {formatShortDate(item.createdAt)}
                      </Text>
                      <View style={{ flex: 1.0 }}>
                        <StatusBadge status={item.status} />
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <View style={styles.list}>
                  {customerComplaints.slice(0, 4).map((item) => (
                    <ComplaintCard
                      key={item.id}
                      complaintId={item.complaintId}
                      title={item.title}
                      category={item.category}
                      customerName={item.customerName}
                      dealerName={item.dealerName || item.dealerId}
                      date={item.createdAt}
                      status={item.status}
                      escalationStatus={item.escalationStatus}
                      thumbnail={VEHICLE_THUMB}
                      onPress={() => setSelected({ type: 'customer', data: item })}
                    />
                  ))}
                </View>
              )}
            </View>

            {/* Section B: Independent Dealer Complaints */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <Building2 size={19} color={EVColors.navy} />
                  <Text style={styles.sectionTitle}>
                    Dealer Complaints ({dealerComplaints.length})
                  </Text>
                </View>
                <Pressable
                  onPress={() => router.push('/(company)/dealer-complaints' as Href)}
                  hitSlop={8}>
                  <Text style={styles.viewAll}>View All →</Text>
                </Pressable>
              </View>

              {dealerComplaints.length === 0 ? (
                <EmptyState
                  icon={<Building2 size={26} color={EVColors.electric} />}
                  title="No dealer escalations yet"
                  description="Independent dealer-to-company tickets will appear here."
                />
              ) : (
                <View style={styles.list}>
                  {dealerComplaints.slice(0, 4).map((item) => (
                    <ComplaintCard
                      key={item.id}
                      complaintId={item.complaintId}
                      title={item.title}
                      category={item.category}
                      dealerName={`${item.dealerName} (${item.dealerId})`}
                      vehicleModel={item.relatedVehicleModel || undefined}
                      date={item.createdAt}
                      status={item.status}
                      thumbnail={DEALER_THUMB}
                      onPress={() => setSelected({ type: 'dealer', data: item })}
                    />
                  ))}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>

      <ComplaintDetailModal
        visible={!!selected}
        complaint={selected}
        currentUser={profile}
        canUpdateStatus={true}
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
    maxWidth: 1200,
    width: '100%',
    alignSelf: 'center',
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
  groupLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: EVColors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  section: {
    gap: 12,
    marginTop: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: EVColors.navy,
  },
  viewAll: {
    fontSize: 13,
    fontWeight: '700',
    color: EVColors.electric,
  },
  list: {
    gap: 10,
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: EVRadius.lg,
    borderWidth: 1,
    borderColor: EVColors.border,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: EVColors.navy,
    gap: 10,
  },
  th: {
    fontSize: 11,
    fontWeight: '700',
    color: '#CBD5E1',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: EVColors.border,
    gap: 10,
  },
  tableRowAlt: {
    backgroundColor: EVColors.surfaceMuted,
  },
  tdBold: {
    fontSize: 13,
    fontWeight: '700',
    color: EVColors.navy,
  },
  td: {
    fontSize: 13,
    color: EVColors.textPrimary,
  },
  tdMuted: {
    fontSize: 12,
    color: EVColors.textMuted,
  },
});
