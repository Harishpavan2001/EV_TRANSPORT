import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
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
  Car,
  CheckCircle2,
  Hash,
  Plus,
  Store,
  X,
} from 'lucide-react-native';

import { EmptyState } from '@/components/ev/EmptyState';
import { FormField } from '@/components/ev/FormField';
import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import {
  createVehicle,
  fetchCustomerVehicles,
  fetchDealers,
  subscribeCustomerVehicles,
} from '@/services/firestoreService';
import {
  VEHICLE_BRANDS,
  type UserProfile,
  type Vehicle,
  type VehicleBrand,
} from '@/types/models';

const VEHICLE_BANNER = require('@/assets/images/ev/customer-ev-hero.jpg');

export default function CustomerVehiclesScreen() {
  const router = useRouter();
  const { profile } = useAuth();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [dealers, setDealers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Add Vehicle form modal
  const [modalOpen, setModalOpen] = useState(false);
  const [brand, setBrand] = useState<VehicleBrand>('Tata');
  const [model, setModel] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [vin, setVin] = useState('');
  const [dealerName, setDealerName] = useState('');
  const [dealerId, setDealerId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!profile) return;
      if (isRefresh) setRefreshing(true);
      setErrorMsg(null);
      try {
        const [vList, dList] = await Promise.all([
          fetchCustomerVehicles(profile.uid),
          fetchDealers().catch(() => [] as UserProfile[]),
        ]);
        setVehicles(vList);
        setDealers(dList);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to load your vehicles.'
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
    let active = true;
    const unsubVehicles = subscribeCustomerVehicles(
      profile.uid,
      (vList) => {
        setVehicles(vList);
        setLoading(false);
      },
      (msg) => {
        setErrorMsg(msg);
        setLoading(false);
      }
    );
    fetchDealers()
      .then((dList) => {
        if (active) setDealers(dList);
      })
      .catch(() => {
        if (active) setDealers([]);
      });
    return () => {
      active = false;
      unsubVehicles();
    };
  }, [profile]);

  const resetForm = () => {
    setBrand('Tata');
    setModel('');
    setRegistrationNumber('');
    setVin('');
    setDealerName('');
    setDealerId('');
    setFormError(null);
  };

  const handleSelectDealer = (dealer: UserProfile) => {
    setDealerName(dealer.dealershipName || dealer.fullName);
    setDealerId(dealer.dealerId || '');
  };

  const handleAddVehicle = async () => {
    if (!profile) return;
    setFormError(null);

    if (!model.trim()) {
      setFormError('Please enter the vehicle model name.');
      return;
    }
    if (!registrationNumber.trim()) {
      setFormError('Please enter the registration number.');
      return;
    }
    if (vin.trim().length < 5) {
      setFormError('Please enter a valid VIN / Chassis number.');
      return;
    }
    if (!dealerName.trim()) {
      setFormError('Please enter or select your dealer name.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createVehicle({
        customerUid: profile.uid,
        customerId: profile.customerId ?? '',
        brand,
        model,
        registrationNumber,
        vin,
        dealerName,
        dealerId,
      });
      setVehicles((prev) => [created, ...prev]);
      setSuccessMsg(
        `Vehicle added successfully: ${created.brand} ${created.model} (${created.vehicleId}).`
      );
      resetForm();
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to save vehicle.'
      );
    } finally {
      setSubmitting(false);
    }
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
        <View style={styles.headerRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.pageTitle}>My Vehicles ({vehicles.length})</Text>
            <Text style={styles.pageSubtitle}>
              Manage your registered electric vehicles linked to {profile.customerId || 'your account'}.
            </Text>
          </View>
          <Pressable
            onPress={() => {
              resetForm();
              setSuccessMsg(null);
              setModalOpen(true);
            }}
            style={({ pressed }) => [
              styles.addBtn,
              pressed && { backgroundColor: EVColors.electricDark },
            ]}>
            <Plus size={18} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Add Vehicle</Text>
          </Pressable>
        </View>

        {successMsg ? (
          <View style={styles.successBox}>
            <CheckCircle2 size={18} color={EVColors.success} />
            <Text style={styles.successText}>{successMsg}</Text>
            <Pressable onPress={() => setSuccessMsg(null)} hitSlop={8}>
              <X size={16} color={EVColors.success} />
            </Pressable>
          </View>
        ) : null}

        {errorMsg ? (
          <View style={styles.errorBox}>
            <AlertCircle size={18} color={EVColors.danger} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator size="large" color={EVColors.electric} style={{ marginTop: 28 }} />
        ) : vehicles.length === 0 ? (
          <EmptyState
            icon={<Car size={28} color={EVColors.electric} />}
            title="No vehicles registered yet"
            description="Register your Tata, MG, or other electric vehicle first so you can raise complaints and track service history."
            actionLabel="Add My First Vehicle"
            onAction={() => {
              resetForm();
              setModalOpen(true);
            }}
          />
        ) : (
          <View style={styles.grid}>
            {vehicles.map((v) => (
              <View key={v.id} style={[styles.card, EVShadow.card]}>
                <View style={styles.vehicleImgWrap}>
                  <Image source={VEHICLE_BANNER} style={styles.vehicleImg} resizeMode="cover" />
                  <View style={styles.vehicleImgBadge}>
                    <Text style={styles.brandText}>{v.brand || 'EV'}</Text>
                  </View>
                </View>
                <View style={styles.cardTop}>
                  <View style={styles.iconCircle}>
                    <Car size={22} color={EVColors.electric} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.vehicleIdText}>{v.vehicleId}</Text>
                    <Text style={styles.modelText}>{v.model}</Text>
                  </View>
                </View>

                <View style={styles.detailList}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Registration</Text>
                    <Text style={styles.detailValue}>{v.registrationNumber}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Hash size={13} color={EVColors.textMuted} />
                      <Text style={styles.detailLabel}>VIN / Chassis</Text>
                    </View>
                    <Text style={styles.detailValue}>{v.vin || '—'}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Store size={13} color={EVColors.textMuted} />
                      <Text style={styles.detailLabel}>Dealer</Text>
                    </View>
                    <Text style={styles.detailValue} numberOfLines={1}>
                      {v.dealerName || v.dealerId || 'Not assigned'}
                      {v.dealerId ? ` (${v.dealerId})` : ''}
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/(customer)/new-complaint',
                      params: { vehicleId: v.id },
                    } as Href)
                  }
                  style={({ pressed }) => [
                    styles.raiseBtn,
                    pressed && { backgroundColor: EVColors.navyLight },
                  ]}>
                  <Text style={styles.raiseBtnText}>Raise Complaint for This Vehicle</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Add Vehicle Modal */}
      <Modal
        visible={modalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <View style={[styles.modalCard, EVShadow.raised]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Electric Vehicle</Text>
              <Pressable onPress={() => setModalOpen(false)} hitSlop={8}>
                <X size={20} color={EVColors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              {formError ? (
                <View style={styles.errorBox}>
                  <AlertCircle size={17} color={EVColors.danger} />
                  <Text style={styles.errorText}>{formError}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Vehicle Brand</Text>
              <View style={styles.brandGrid}>
                {VEHICLE_BRANDS.map((b) => {
                  const active = brand === b;
                  return (
                    <Pressable
                      key={b}
                      onPress={() => setBrand(b)}
                      style={[styles.brandOption, active && styles.brandOptionActive]}>
                      <Text
                        style={[
                          styles.brandOptionText,
                          active && styles.brandOptionTextActive,
                        ]}>
                        {b}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <FormField
                label="Model Name"
                placeholder={
                  brand === 'Tata'
                    ? 'e.g. Nexon EV Max, Punch EV'
                    : brand === 'MG'
                      ? 'e.g. ZS EV, Windsor EV'
                      : 'e.g. EV Model Name'
                }
                value={model}
                onChangeText={setModel}
              />

              <FormField
                label="Registration Number"
                placeholder="e.g. TN 01 EV 2026"
                value={registrationNumber}
                onChangeText={setRegistrationNumber}
                autoCapitalize="characters"
              />

              <FormField
                label="VIN / Chassis Number"
                placeholder="e.g. MAT627098N1A12345"
                value={vin}
                onChangeText={setVin}
                autoCapitalize="characters"
              />

              {dealers.length > 0 ? (
                <View style={{ gap: 6 }}>
                  <Text style={styles.label}>Quick Select Dealership (Optional)</Text>
                  <View style={styles.chipWrap}>
                    {dealers.map((d) => {
                      const active = dealerId !== '' && dealerId === d.dealerId;
                      return (
                        <Pressable
                          key={d.uid}
                          onPress={() => handleSelectDealer(d)}
                          style={[styles.dealerChip, active && styles.dealerChipActive]}>
                          <Text
                            style={[
                              styles.dealerChipText,
                              active && styles.dealerChipTextActive,
                            ]}>
                            {d.dealershipName || d.fullName}
                            {d.dealerId ? ` (${d.dealerId})` : ''}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              <FormField
                label="Dealer Name"
                placeholder="e.g. EV Care Motors Chennai"
                value={dealerName}
                onChangeText={setDealerName}
              />

              <FormField
                label="Dealer ID (Optional — if available)"
                placeholder="e.g. DLR-001"
                value={dealerId}
                onChangeText={setDealerId}
                autoCapitalize="characters"
              />

              <Pressable
                onPress={handleAddVehicle}
                disabled={submitting}
                style={({ pressed }) => [
                  styles.submitBtn,
                  pressed && { backgroundColor: EVColors.electricDark },
                  submitting && { opacity: 0.7 },
                ]}>
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitText}>Save Vehicle</Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    paddingBottom: 36,
    maxWidth: 1120,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: EVRadius.md,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: EVColors.successSoft,
    borderColor: EVColors.successBorder,
    borderWidth: 1,
    borderRadius: EVRadius.md,
    padding: 12,
  },
  successText: {
    flex: 1,
    fontSize: 13,
    color: EVColors.success,
    fontWeight: '600',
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
  grid: {
    gap: 12,
  },
  card: {
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.lg,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 14,
    gap: 12,
  },
  vehicleImgWrap: {
    width: '100%',
    height: 124,
    borderRadius: EVRadius.md,
    overflow: 'hidden',
    backgroundColor: EVColors.navyDeep,
    position: 'relative',
  },
  vehicleImg: {
    width: '100%',
    height: '100%',
  },
  vehicleImgBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: EVColors.navy,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: EVRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(56,182,255,0.4)',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: EVRadius.md,
    backgroundColor: EVColors.electricSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandBadge: {
    backgroundColor: EVColors.navy,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: EVRadius.sm,
  },
  brandText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  vehicleIdText: {
    fontSize: 12,
    fontWeight: '700',
    color: EVColors.textMuted,
  },
  modelText: {
    fontSize: 17,
    fontWeight: '800',
    color: EVColors.navy,
  },
  detailList: {
    backgroundColor: EVColors.surfaceMuted,
    borderRadius: EVRadius.md,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 12,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  detailLabel: {
    fontSize: 12,
    color: EVColors.textMuted,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 13,
    color: EVColors.textPrimary,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },
  raiseBtn: {
    backgroundColor: EVColors.navy,
    paddingVertical: 11,
    borderRadius: EVRadius.md,
    alignItems: 'center',
  },
  raiseBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 58, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  modalCard: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '90%',
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.xl,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: EVColors.border,
    backgroundColor: EVColors.surfaceMuted,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: EVColors.navy,
  },
  modalBody: {
    padding: 18,
    gap: 12,
    paddingBottom: 28,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: EVColors.textPrimary,
  },
  brandGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  brandOption: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: EVRadius.md,
    borderWidth: 1.5,
    borderColor: EVColors.border,
    backgroundColor: EVColors.surfaceMuted,
    alignItems: 'center',
  },
  brandOptionActive: {
    borderColor: EVColors.electric,
    backgroundColor: EVColors.electricSoft,
  },
  brandOptionText: {
    fontSize: 14,
    fontWeight: '700',
    color: EVColors.textSecondary,
  },
  brandOptionTextActive: {
    color: EVColors.electricDark,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dealerChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: EVRadius.full,
    backgroundColor: EVColors.surfaceMuted,
    borderWidth: 1,
    borderColor: EVColors.border,
  },
  dealerChipActive: {
    backgroundColor: EVColors.navy,
    borderColor: EVColors.navy,
  },
  dealerChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: EVColors.textSecondary,
  },
  dealerChipTextActive: {
    color: '#FFFFFF',
  },
  submitBtn: {
    backgroundColor: EVColors.electric,
    minHeight: 48,
    borderRadius: EVRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
