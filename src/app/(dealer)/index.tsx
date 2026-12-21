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
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import {
  AlertCircle,
  AlertTriangle,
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
import { EmptyState } from '@/components/ev/EmptyState';
import { HeroBanner } from '@/components/ev/HeroBanner';
import { StatCard } from '@/components/ev/StatCard';
import { EscalationBadge, StatusBadge } from '@/components/ev/StatusBadge';
import {
  DESKTOP_BREAKPOINT,
  EVColors,
  EVGradients,
  EVRadius,
  EVShadow,
} from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import {
  fetchDealerAssignedComplaints,
  fetchDealerCompanyComplaints,
  subscribeDealerAssignedComplaints,
  subscribeDealerCompanyComplaints,
} from '@/services/firestoreService';
import type { CustomerComplaint, DealerComplaint } from '@/types/models';
import { formatShortDate } from '@/utils/idGenerator';

const DEALER_HERO = require('@/assets/images/ev/dealer-building-hero.jpg');
const VEHICLE_THUMB = require('@/assets/images/ev/customer-ev-hero.jpg');

export default function DealerDashboardScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;
  const router = useRouter();
  const { profile } = useAuth();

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
        {/* Dealership Showroom Hero Banner matching Reference */}
        <HeroBanner
          title="Welcome, Dealer!"
          subtitle={profile.dealershipName || profile.fullName || 'EV Dealership Service Portal'}
          badgeText={profile.dealerId || 'NO DEALER ID'}
          image={DEALER_HERO}
          height={isDesktop ? 196 : 164}
        />

        {errorMsg ? (
          <View style={styles.errorBox}>
            <AlertCircle size={18} color={EVColors.danger} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {/* KPI Cards matching Reference */}
        <View style={styles.statsRow}>
          <StatCard
            label="Total"
            value={stats.total}
            icon={<ClipboardList size={19} color={EVColors.navy} />}
            iconBg="#E2E8F0"
            accentColor={EVColors.navy}
          />
          <StatCard
            label="New"
            value={stats.newCount}
            icon={<Sparkles size={19} color="#C25900" />}
            iconBg="#FFF4E5"
            accentColor="#F97316"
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
            icon={<Clock size={19} color={EVColors.info} />}
            iconBg={EVColors.infoSoft}
            accentColor={EVColors.info}
          />
          <StatCard
            label="Resolved"
            value={stats.resolved}
            icon={<CheckCircle2 size={19} color={EVColors.success} />}
            iconBg={EVColors.successSoft}
            accentColor={EVColors.success}
          />
          <StatCard
            label="Escalated"
            value={stats.escalated}
            icon={<AlertTriangle size={19} color={EVColors.purple} />}
            iconBg={EVColors.purpleSoft}
            accentColor={EVColors.purple}
          />
        </View>

        {/* Escalation Action Card */}
        <LinearGradient
          colors={[...EVGradients.header]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.escalationCard, EVShadow.card]}>
          <View style={styles.escalationIcon}>
            <Building2 size={22} color={EVColors.cyanGlow} />
          </View>
          <View style={{ flex: 1, minWidth: 180, gap: 2 }}>
            <Text style={styles.escalationTitle}>
              Dealer-to-Company Complaints ({companyComplaints.length})
            </Text>
            <Text style={styles.escalationSub}>
              Separate channel for spare parts, warranty claims & factory escalations.
            </Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Pressable
              onPress={() => router.push('/(dealer)/raise-company-complaint' as Href)}
              style={({ pressed }) => [
                styles.escalationBtn,
                pressed && { opacity: 0.9 },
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
        </LinearGradient>

        {/* Customer Complaints (Table on Desktop, Cards on Mobile) */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Customer Complaints</Text>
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
          ) : isDesktop ? (
            <View style={[styles.tableCard, EVShadow.card]}>
              <View style={styles.tableHeader}>
                <Text style={[styles.th, { flex: 1.1 }]}>Complaint ID</Text>
                <Text style={[styles.th, { flex: 1.3 }]}>Customer</Text>
                <Text style={[styles.th, { flex: 1.4 }]}>Vehicle</Text>
                <Text style={[styles.th, { flex: 1.1 }]}>Category</Text>
                <Text style={[styles.th, { flex: 0.9 }]}>Date</Text>
                <Text style={[styles.th, { flex: 1.1 }]}>Status</Text>
                <Text style={[styles.th, { flex: 1.1 }]}>Escalation</Text>
              </View>
              {customerComplaints.slice(0, 8).map((item, idx) => (
                <Pressable
                  key={item.id}
                  onPress={() => setSelectedComplaint(item)}
                  style={({ pressed }) => [
                    styles.tableRow,
                    idx % 2 === 1 && styles.tableRowAlt,
                    pressed && { backgroundColor: EVColors.electricSoft },
                  ]}>
                  <Text style={[styles.tdBold, { flex: 1.1 }]}>{item.complaintId}</Text>
                  <Text style={[styles.td, { flex: 1.3 }]} numberOfLines={1}>
                    {item.customerName}
                  </Text>
                  <Text style={[styles.td, { flex: 1.4 }]} numberOfLines={1}>
                    {item.vehicleBrand ? `${item.vehicleBrand} ` : ''}
                    {item.vehicleModel}
                  </Text>
                  <Text style={[styles.td, { flex: 1.1 }]} numberOfLines={1}>
                    {item.category}
                  </Text>
                  <Text style={[styles.tdMuted, { flex: 0.9 }]}>
                    {formatShortDate(item.createdAt)}
                  </Text>
                  <View style={{ flex: 1.1 }}>
                    <StatusBadge status={item.status} />
                  </View>
                  <View style={{ flex: 1.1 }}>
                    <EscalationBadge status={item.escalationStatus} compact />
                    {item.escalationStatus !== 'escalated' ? (
                      <Text style={styles.tdMuted}>With Dealer</Text>
                    ) : null}
                  </View>
                </Pressable>
              ))}
            </View>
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
                  escalationStatus={item.escalationStatus}
                  thumbnail={VEHICLE_THUMB}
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
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  escalationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
    borderRadius: EVRadius.xl,
    padding: 18,
  },
  escalationIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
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
    color: '#CBD5E1',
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
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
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
