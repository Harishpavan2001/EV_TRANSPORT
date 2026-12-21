import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
  Car,
  CheckCircle2,
  Clock,
  FileText,
  Plus,
  Search,
} from 'lucide-react-native';

import { ComplaintCard } from '@/components/ev/ComplaintCard';
import { ComplaintDetailModal } from '@/components/ev/ComplaintDetailModal';
import { DashboardHeader } from '@/components/ev/DashboardHeader';
import { EmptyState } from '@/components/ev/EmptyState';
import { FilterChips } from '@/components/ev/FilterChips';
import { StatCard } from '@/components/ev/StatCard';
import { EscalationBadge } from '@/components/ev/StatusBadge';
import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import {
  fetchCustomerComplaints,
  fetchCustomerVehicles,
  subscribeCustomerComplaints,
  subscribeCustomerVehicles,
} from '@/services/firestoreService';
import {
  COMPLAINT_STATUSES,
  isPendingStatus,
  isResolvedStatus,
  type ComplaintStatus,
  type CustomerComplaint,
} from '@/types/models';
import { confirmAction } from '@/utils/confirmAction';

const FILTER_OPTIONS = ['All', ...COMPLAINT_STATUSES] as const;
type FilterOption = (typeof FILTER_OPTIONS)[number];

export default function CustomerDashboardScreen() {
  const router = useRouter();
  const { profile, logout } = useAuth();

  const [complaints, setComplaints] = useState<CustomerComplaint[]>([]);
  const [vehicleCount, setVehicleCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<FilterOption>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState<CustomerComplaint | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!profile) return;
      if (isRefresh) setRefreshing(true);
      setErrorMsg(null);
      try {
        const [list, vehicles] = await Promise.all([
          fetchCustomerComplaints(profile.uid),
          fetchCustomerVehicles(profile.uid).catch(() => []),
        ]);
        setComplaints(list);
        setVehicleCount(vehicles.length);
        setSelectedComplaint((prev) =>
          prev ? list.find((c) => c.id === prev.id) ?? prev : null
        );
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to load complaints right now.'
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
    const unsubVehicles = subscribeCustomerVehicles(
      profile.uid,
      (vList) => setVehicleCount(vList.length)
    );
    return () => {
      unsubComplaints();
      unsubVehicles();
    };
  }, [profile]);

  const stats = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter((c) => isPendingStatus(c.status as ComplaintStatus)).length;
    const resolved = complaints.filter((c) => isResolvedStatus(c.status as ComplaintStatus)).length;
    return { total, pending, resolved };
  }, [complaints]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.complaintId.toLowerCase().includes(q) ||
        item.vehicleModel.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q)
      );
    });
  }, [complaints, statusFilter, searchQuery]);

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
          title={`Welcome, ${profile.fullName || 'Customer'}`}
          badgeText={profile.customerId || 'CUSTOMER'}
          subtitle="Track your EV service tickets and responses"
          onRefreshPress={() => loadData(true)}
          refreshing={refreshing}
          onProfilePress={() => router.push('/(customer)/profile' as Href)}
          onLogoutPress={handleLogout}
        />

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <StatCard
            label="My Vehicles"
            value={vehicleCount}
            icon={<Car size={20} color={EVColors.electric} />}
            iconBg={EVColors.electricSoft}
            accentColor={EVColors.electric}
          />
          <StatCard
            label="Total Complaints"
            value={stats.total}
            icon={<FileText size={20} color={EVColors.navy} />}
            iconBg="#E2E8F0"
            accentColor={EVColors.navy}
          />
          <StatCard
            label="Pending"
            value={stats.pending}
            icon={<Clock size={20} color={EVColors.warning} />}
            iconBg={EVColors.warningSoft}
            accentColor={EVColors.warning}
          />
          <StatCard
            label="Resolved"
            value={stats.resolved}
            icon={<CheckCircle2 size={20} color={EVColors.success} />}
            iconBg={EVColors.successSoft}
            accentColor={EVColors.success}
          />
        </View>

        {/* Primary Action Banner */}
        <View style={[styles.ctaCard, EVShadow.card]}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.ctaTitle}>Manage Vehicles & Raise Complaints</Text>
            <Text style={styles.ctaSub}>
              Register your Tata, MG, or other EV and track dealer & company responses in real time.
            </Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Pressable
              onPress={() => router.push('/(customer)/vehicles' as Href)}
              style={({ pressed }) => [
                styles.secondaryCtaBtn,
                pressed && { opacity: 0.85 },
              ]}>
              <Car size={17} color="#FFFFFF" />
              <Text style={styles.ctaButtonText}>My Vehicles</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(customer)/new-complaint' as Href)}
              style={({ pressed }) => [
                styles.ctaButton,
                pressed && { backgroundColor: EVColors.electricDark },
              ]}>
              <Plus size={18} color="#FFFFFF" />
              <Text style={styles.ctaButtonText}>Raise New Complaint</Text>
            </Pressable>
          </View>
        </View>

        {/* My Complaints Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Complaints ({filtered.length})</Text>
          </View>

          <View style={styles.searchBox}>
            <Search size={17} color={EVColors.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search by ID, vehicle model, or category..."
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
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {loading ? (
            <ActivityIndicator size="large" color={EVColors.electric} style={{ marginTop: 24 }} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<FileText size={26} color={EVColors.electric} />}
              title={
                complaints.length === 0 ? 'No complaints submitted yet' : 'No matching complaints'
              }
              description={
                complaints.length === 0
                  ? 'Tap "Raise New Complaint" to report an issue with your electric vehicle.'
                  : 'Try clearing your search or switching the status filter above.'
              }
              actionLabel={complaints.length === 0 ? 'Raise New Complaint' : undefined}
              onAction={
                complaints.length === 0
                  ? () => router.push('/(customer)/new-complaint' as Href)
                  : undefined
              }
            />
          ) : (
            <View style={styles.list}>
              {filtered.map((item) => (
                <View key={item.id} style={{ gap: 6 }}>
                  {item.escalationStatus === 'escalated' ? (
                    <EscalationBadge status={item.escalationStatus} />
                  ) : null}
                  <ComplaintCard
                    complaintId={item.complaintId}
                    title={item.title}
                    category={item.category}
                    vehicleModel={item.vehicleModel}
                    dealerName={item.dealerName}
                    date={item.createdAt}
                    status={item.status}
                    priority={item.priority}
                    onPress={() => setSelectedComplaint(item)}
                  />
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <ComplaintDetailModal
        visible={!!selectedComplaint}
        complaint={selectedComplaint ? { type: 'customer', data: selectedComplaint } : null}
        currentUser={profile}
        canUpdateStatus={false}
        canRespond={false}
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
    gap: 16,
    paddingBottom: 32,
    maxWidth: 1120,
    width: '100%',
    alignSelf: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  ctaCard: {
    backgroundColor: EVColors.navy,
    borderRadius: EVRadius.lg,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },
  ctaTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  ctaSub: {
    fontSize: 13,
    color: EVColors.textOnDarkMuted,
    lineHeight: 19,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: EVColors.electric,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: EVRadius.md,
  },
  secondaryCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: EVColors.navySoft,
    borderWidth: 1,
    borderColor: EVColors.navyMuted,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: EVRadius.md,
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: EVColors.navy,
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
    backgroundColor: EVColors.dangerSoft,
    borderColor: EVColors.dangerBorder,
    borderWidth: 1,
    borderRadius: EVRadius.md,
    padding: 12,
  },
  errorText: {
    fontSize: 13,
    color: EVColors.danger,
  },
  list: {
    gap: 12,
  },
});
