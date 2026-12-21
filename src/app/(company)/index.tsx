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
import { DashboardHeader } from '@/components/ev/DashboardHeader';
import { EmptyState } from '@/components/ev/EmptyState';
import { StatCard } from '@/components/ev/StatCard';
import { EVColors, EVRadius } from '@/constants/evTheme';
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
import { confirmAction } from '@/utils/confirmAction';

type SelectedUnion =
  | { type: 'customer'; data: CustomerComplaint }
  | { type: 'dealer'; data: DealerComplaint };

export default function CompanyDashboardScreen() {
  const router = useRouter();
  const { profile, logout } = useAuth();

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

  const dealers = useMemo(
    () => users.filter((u) => u.role === 'dealer'),
    [users]
  );

  const stats = useMemo(() => {
    const totalCustomers = users.filter((u) => u.role === 'customer').length;
    const totalDealers = dealers.length;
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
  }, [users, dealers.length, customerComplaints, dealerComplaints]);

  const handleLogout = async () => {
    const ok = await confirmAction('Logout', 'Are you sure you want to log out?', 'Logout');
    if (!ok) return;
    await logout();
    router.replace('/(auth)/login' as Href);
  };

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
        <DashboardHeader
          title="Company Admin Overview"
          badgeText={profile.companyId || 'COMPANY ADMIN'}
          subtitle={`Signed in as ${profile.fullName}`}
          onRefreshPress={() => loadData(true)}
          refreshing={refreshing}
          onProfilePress={() => router.push('/(company)/profile' as Href)}
          onLogoutPress={handleLogout}
        />

        {errorMsg ? (
          <View style={styles.errorBox}>
            <AlertCircle size={18} color={EVColors.danger} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {/* Network Totals */}
        <Text style={styles.groupLabel}>Network Summary</Text>
        <View style={styles.statsRow}>
          <StatCard
            label="Total Customers"
            value={stats.totalCustomers}
            icon={<Users size={20} color={EVColors.electric} />}
            iconBg={EVColors.electricSoft}
            accentColor={EVColors.electric}
          />
          <StatCard
            label="Total Dealers"
            value={stats.totalDealers}
            icon={<Store size={20} color="#0284C7" />}
            iconBg="#E0F2FE"
            accentColor="#0284C7"
          />
          <StatCard
            label="Escalated Cases"
            value={stats.totalCustomerComplaints}
            icon={<ClipboardList size={20} color="#B91C1C" />}
            iconBg="#FEF2F2"
            accentColor="#DC2626"
            subtitle="Escalated by dealers"
          />
          <StatCard
            label="Dealer Complaints"
            value={stats.totalDealerComplaints}
            icon={<Building2 size={20} color={EVColors.navyLight} />}
            iconBg="#E2E8F0"
            accentColor={EVColors.navyLight}
          />
        </View>

        {/* Status Breakdown across escalated + dealer complaints */}
        <Text style={styles.groupLabel}>
          Status Breakdown (Escalated Customer + Dealer Complaints)
        </Text>
        <View style={styles.statsRow}>
          <StatCard
            label="New"
            value={stats.newCount}
            icon={<Sparkles size={19} color="#1D4ED8" />}
            iconBg="#EFF6FF"
            accentColor="#2563EB"
          />
          <StatCard
            label="In Review"
            value={stats.inReview}
            icon={<Eye size={19} color={EVColors.warning} />}
            iconBg={EVColors.warningSoft}
            accentColor={EVColors.warning}
          />
          <StatCard
            label="In Progress"
            value={stats.inProgress}
            icon={<Clock size={19} color="#0284C7" />}
            iconBg="#ECFEFF"
            accentColor="#0284C7"
          />
          <StatCard
            label="Resolved"
            value={stats.resolved}
            icon={<CheckCircle2 size={19} color={EVColors.success} />}
            iconBg={EVColors.successSoft}
            accentColor={EVColors.success}
          />
          <StatCard
            label="Closed"
            value={stats.closed}
            icon={<Archive size={19} color="#475569" />}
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
                    Escalated Customer Complaints ({customerComplaints.length})
                  </Text>
                </View>
                <Pressable
                  onPress={() => router.push('/(company)/customer-complaints' as Href)}
                  hitSlop={8}>
                  <Text style={styles.viewAll}>Manage All →</Text>
                </Pressable>
              </View>

              {customerComplaints.length === 0 ? (
                <EmptyState
                  icon={<ClipboardList size={26} color={EVColors.electric} />}
                  title="No escalated customer complaints"
                  description="Complaints are handled directly by dealers first. Only tickets forwarded by dealers appear in this queue."
                />
              ) : (
                <View style={styles.list}>
                  {customerComplaints.slice(0, 4).map((item) => (
                    <ComplaintCard
                      key={item.id}
                      complaintId={item.complaintId}
                      title={item.title}
                      category={item.category}
                      customerName={item.customerName}
                      vehicleModel={`${item.vehicleBrand ? `${item.vehicleBrand} ` : ''}${item.vehicleModel}`}
                      dealerName={item.dealerName || item.dealerId || 'Unassigned'}
                      date={item.createdAt}
                      status={item.status}
                      priority={item.priority}
                      onPress={() => setSelected({ type: 'customer', data: item })}
                    />
                  ))}
                </View>
              )}
            </View>

            {/* Section B: Dealer Complaints */}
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
                  <Text style={styles.viewAll}>Manage All →</Text>
                </Pressable>
              </View>

              {dealerComplaints.length === 0 ? (
                <EmptyState
                  icon={<Building2 size={26} color={EVColors.electric} />}
                  title="No dealer escalations yet"
                  description="Escalations submitted by dealerships to the company will appear here."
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
                      priority={item.priority}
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
    gap: 12,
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
    fontSize: 17,
    fontWeight: '800',
    color: EVColors.navy,
  },
  viewAll: {
    fontSize: 13,
    fontWeight: '700',
    color: EVColors.electric,
  },
  list: {
    gap: 12,
  },
});
