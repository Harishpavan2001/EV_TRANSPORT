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
  ArrowRight,
  Car,
  CheckCircle2,
  Clock,
  FileText,
} from 'lucide-react-native';

import { ComplaintCard } from '@/components/ev/ComplaintCard';
import { ComplaintDetailModal } from '@/components/ev/ComplaintDetailModal';
import { EmptyState } from '@/components/ev/EmptyState';
import { HeroBanner } from '@/components/ev/HeroBanner';
import { StatCard } from '@/components/ev/StatCard';
import { DESKTOP_BREAKPOINT, EVColors, EVGradients, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import {
  fetchCustomerComplaints,
  fetchCustomerVehicles,
  subscribeCustomerComplaints,
  subscribeCustomerVehicles,
} from '@/services/firestoreService';
import {
  isPendingStatus,
  isResolvedStatus,
  type ComplaintStatus,
  type CustomerComplaint,
} from '@/types/models';

const CUSTOMER_HERO = require('@/assets/images/ev/customer-ev-hero.jpg');

export default function CustomerDashboardScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;
  const router = useRouter();
  const { profile } = useAuth();

  const [complaints, setComplaints] = useState<CustomerComplaint[]>([]);
  const [vehicleCount, setVehicleCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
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

  if (!profile) return null;

  const firstName = (profile.fullName || 'Customer').split(' ')[0];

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
        {/* Automotive Hero Banner matching Reference */}
        <HeroBanner
          title={`Hello, ${firstName}!`}
          subtitle="Keep your EV running smoothly with real-time dealer & service support."
          badgeText={profile.customerId || 'EV OWNER'}
          image={CUSTOMER_HERO}
          height={isDesktop ? 196 : 162}
        />

        {/* Reference KPI layout: 3-up top + full-width Resolved on mobile; 4-up on desktop */}
        {isDesktop ? (
          <View style={styles.statsRow}>
            <StatCard
              label="Vehicles"
              value={vehicleCount}
              icon={<Car size={21} color={EVColors.electric} />}
              iconBg={EVColors.electricSoft}
              accentColor={EVColors.electric}
            />
            <StatCard
              label="Complaints"
              value={stats.total}
              icon={<FileText size={21} color={EVColors.info} />}
              iconBg={EVColors.infoSoft}
              accentColor={EVColors.info}
            />
            <StatCard
              label="Pending"
              value={stats.pending}
              icon={<Clock size={21} color={EVColors.warning} />}
              iconBg={EVColors.warningSoft}
              accentColor={EVColors.warning}
            />
            <StatCard
              label="Resolved"
              value={stats.resolved}
              icon={<CheckCircle2 size={21} color={EVColors.success} />}
              iconBg={EVColors.successSoft}
              accentColor={EVColors.success}
            />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <View style={styles.statsRow}>
              <StatCard
                label="Vehicles"
                value={vehicleCount}
                icon={<Car size={20} color={EVColors.electric} />}
                iconBg={EVColors.electricSoft}
                accentColor={EVColors.electric}
              />
              <StatCard
                label="Complaints"
                value={stats.total}
                icon={<FileText size={20} color={EVColors.info} />}
                iconBg={EVColors.infoSoft}
                accentColor={EVColors.info}
              />
              <StatCard
                label="Pending"
                value={stats.pending}
                icon={<Clock size={20} color={EVColors.warning} />}
                iconBg={EVColors.warningSoft}
                accentColor={EVColors.warning}
              />
            </View>
            <StatCard
              label="Resolved"
              value={stats.resolved}
              icon={<CheckCircle2 size={22} color={EVColors.success} />}
              iconBg={EVColors.successSoft}
              accentColor={EVColors.success}
              centered
            />
          </View>
        )}

        {/* Prominent Raise Complaint Pill Button matching Reference */}
        <Pressable
          onPress={() => router.push('/(customer)/new-complaint' as Href)}
          style={({ pressed }) => [
            styles.ctaWrap,
            EVShadow.glow,
            pressed && { opacity: 0.92 },
          ]}>
          <LinearGradient
            colors={[...EVGradients.primaryBtn]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaGradient}>
            <Text style={styles.ctaText}>Raise Complaint</Text>
            <ArrowRight size={20} color="#FFFFFF" />
          </LinearGradient>
        </Pressable>

        {/* Recent Complaints */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Complaints</Text>
            <Pressable
              onPress={() => router.push('/(customer)/complaints' as Href)}
              hitSlop={8}>
              <Text style={styles.viewAll}>View All →</Text>
            </Pressable>
          </View>

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {loading ? (
            <ActivityIndicator size="large" color={EVColors.electric} style={{ marginTop: 20 }} />
          ) : complaints.length === 0 ? (
            <EmptyState
              icon={<FileText size={26} color={EVColors.electric} />}
              title="No complaints submitted yet"
              description='Tap "Raise Complaint" to report an issue with your electric vehicle.'
              actionLabel="Raise Complaint"
              onAction={() => router.push('/(customer)/new-complaint' as Href)}
            />
          ) : (
            <View style={styles.list}>
              {complaints.slice(0, 5).map((item) => (
                <ComplaintCard
                  key={item.id}
                  complaintId={item.complaintId}
                  title={item.title}
                  category={item.category}
                  vehicleModel={item.vehicleModel}
                  dealerName={item.dealerName}
                  date={item.createdAt}
                  status={item.status}
                  escalationStatus={item.escalationStatus}
                  thumbnail={CUSTOMER_HERO}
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
    gap: 10,
  },
  ctaWrap: {
    borderRadius: EVRadius.full,
    overflow: 'hidden',
  },
  ctaGradient: {
    minHeight: 54,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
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
    gap: 10,
  },
});
