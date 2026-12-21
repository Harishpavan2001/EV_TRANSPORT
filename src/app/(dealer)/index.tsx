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
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Plus,
  Sparkles,
} from 'lucide-react-native';

import { ComplaintCard } from '@/components/ev/ComplaintCard';
import { ComplaintDetailModal } from '@/components/ev/ComplaintDetailModal';
import { DashboardHeader } from '@/components/ev/DashboardHeader';
import { EmptyState } from '@/components/ev/EmptyState';
import { StatCard } from '@/components/ev/StatCard';
import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import {
  fetchDealerAssignedComplaints,
  fetchDealerCompanyComplaints,
  subscribeDealerAssignedComplaints,
  subscribeDealerCompanyComplaints,
} from '@/services/firestoreService';
import {
  type CustomerComplaint,
  type DealerComplaint,
} from '@/types/models';
import { confirmAction } from '@/utils/confirmAction';

export default function DealerDashboardScreen() {
  const router = useRouter();
  const { profile, logout } = useAuth();

  const [customerComplaints, setCustomerComplaints] = useState<CustomerComplaint[]>([]);
  const [companyComplaints, setCompanyComplaints] = useState<DealerComplaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedComplaint, setSelectedComplaint] = useState<CustomerComplaint | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!profile?.dealerId) return;
      if (isRefresh) setRefreshing(true);
      setErrorMsg(null);
      try {
        const [assigned, mineToCompany] = await Promise.all([
          fetchDealerAssignedComplaints(profile.dealerId),
          fetchDealerCompanyComplaints(profile.dealerId),
        ]);
        setCustomerComplaints(assigned);
        setCompanyComplaints(mineToCompany);
        setSelectedComplaint((prev) =>
          prev ? assigned.find((c) => c.id === prev.id) ?? prev : null
        );
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to load dealership complaints.'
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
        setErrorMsg(
          'Your dealer profile is missing a "dealerId" field in Firestore. Please ask the administrator to add it.'
        );
      });
      return () => {
        active = false;
      };
    }

    const unsubAssigned = subscribeDealerAssignedComplaints(
      dealerId,
      (assigned) => {
        setCustomerComplaints(assigned);
        setSelectedComplaint((prev) =>
          prev ? assigned.find((c) => c.id === prev.id) ?? prev : null
        );
        setLoading(false);
      },
      (msg) => {
        setErrorMsg(msg);
        setLoading(false);
      }
    );

    const unsubCompany = subscribeDealerCompanyComplaints(
      dealerId,
      (mineToCompany) => setCompanyComplaints(mineToCompany),
      (msg) => setErrorMsg(msg)
    );

    return () => {
      unsubAssigned();
      unsubCompany();
    };
  }, [profile]);

  const stats = useMemo(() => {
    const total = customerComplaints.length;
    const newCount = customerComplaints.filter((c) => c.status === 'New').length;
    const inReview = customerComplaints.filter((c) => c.status === 'In Review').length;
    const inProgress = customerComplaints.filter((c) => c.status === 'In Progress').length;
    const escalated = customerComplaints.filter(
      (c) => c.escalationStatus === 'escalated'
    ).length;
    const resolved = customerComplaints.filter(
      (c) => c.status === 'Resolved' || c.status === 'Closed'
    ).length;
    return { total, newCount, inReview, inProgress, escalated, resolved };
  }, [customerComplaints]);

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
          title={profile.dealershipName || profile.fullName || 'Dealer Portal'}
          badgeText={profile.dealerId || 'NO DEALER ID'}
          subtitle={`Manager: ${profile.fullName}`}
          onRefreshPress={() => loadData(true)}
          refreshing={refreshing}
          onProfilePress={() => router.push('/(dealer)/profile' as Href)}
          onLogoutPress={handleLogout}
        />

        {errorMsg ? (
          <View style={styles.errorBox}>
            <AlertCircle size={18} color={EVColors.danger} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {/* 5 Live Dealer Stats */}
        <View style={styles.statsRow}>
          <StatCard
            label="Total Complaints"
            value={stats.total}
            icon={<ClipboardList size={20} color={EVColors.navy} />}
            iconBg="#E2E8F0"
            accentColor={EVColors.navy}
          />
          <StatCard
            label="New"
            value={stats.newCount}
            icon={<Sparkles size={20} color="#1D4ED8" />}
            iconBg="#EFF6FF"
            accentColor="#2563EB"
          />
          <StatCard
            label="In Review"
            value={stats.inReview}
            icon={<Eye size={20} color={EVColors.warning} />}
            iconBg={EVColors.warningSoft}
            accentColor={EVColors.warning}
          />
          <StatCard
            label="In Progress"
            value={stats.inProgress}
            icon={<Clock size={20} color="#0284C7" />}
            iconBg="#ECFEFF"
            accentColor="#0284C7"
          />
          <StatCard
            label="Resolved"
            value={stats.resolved}
            icon={<CheckCircle2 size={20} color={EVColors.success} />}
            iconBg={EVColors.successSoft}
            accentColor={EVColors.success}
            subtitle={stats.escalated > 0 ? `${stats.escalated} escalated to company` : undefined}
          />
        </View>

        {/* Escalation Card */}
        <View style={[styles.escalationCard, EVShadow.card]}>
          <View style={styles.escalationIcon}>
            <Building2 size={22} color={EVColors.electricLight} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.escalationTitle}>
              Dealer-to-Company Complaints ({companyComplaints.length})
            </Text>
            <Text style={styles.escalationSub}>
              Isolated channel for parts, warranty claims, and technical escalations.
            </Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Pressable
              onPress={() => router.push('/(dealer)/raise-company-complaint' as Href)}
              style={({ pressed }) => [
                styles.escalationBtn,
                pressed && { backgroundColor: EVColors.electricDark },
              ]}>
              <Plus size={16} color="#FFFFFF" />
              <Text style={styles.escalationBtnText}>Raise Complaint</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(dealer)/company-complaints' as Href)}
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed && { opacity: 0.85 },
              ]}>
              <Text style={styles.escalationBtnText}>My Escalations</Text>
              <ArrowRight size={15} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Recent Customer Complaints */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Customer Complaints</Text>
            <Pressable
              onPress={() => router.push('/(dealer)/complaints' as Href)}
              hitSlop={8}>
              <Text style={styles.viewAll}>View All →</Text>
            </Pressable>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color={EVColors.electric} style={{ marginTop: 20 }} />
          ) : customerComplaints.length === 0 ? (
            <EmptyState
              icon={<ClipboardList size={26} color={EVColors.electric} />}
              title="No assigned customer complaints"
              description="Complaints submitted by customers assigned to your Dealer ID will appear here."
            />
          ) : (
            <View style={styles.list}>
              {customerComplaints.slice(0, 5).map((item) => (
                <ComplaintCard
                  key={item.id}
                  complaintId={item.complaintId}
                  title={item.title}
                  category={item.category}
                  customerName={item.customerName}
                  vehicleModel={item.vehicleModel}
                  date={item.createdAt}
                  status={item.status}
                  priority={item.priority}
                  onPress={() => setSelectedComplaint(item)}
                />
              ))}
            </View>
          )}
        </View>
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
    gap: 16,
    paddingBottom: 32,
    maxWidth: 1120,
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
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  escalationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
    backgroundColor: EVColors.navy,
    borderRadius: EVRadius.lg,
    padding: 18,
  },
  escalationIcon: {
    width: 44,
    height: 44,
    borderRadius: EVRadius.md,
    backgroundColor: EVColors.navySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  escalationTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  escalationSub: {
    fontSize: 12,
    color: EVColors.textOnDarkMuted,
    lineHeight: 18,
  },
  escalationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: EVColors.electric,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: EVRadius.md,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: EVColors.navySoft,
    borderWidth: 1,
    borderColor: EVColors.navyMuted,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: EVRadius.md,
  },
  escalationBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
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
  viewAll: {
    fontSize: 13,
    fontWeight: '700',
    color: EVColors.electric,
  },
  list: {
    gap: 12,
  },
});
