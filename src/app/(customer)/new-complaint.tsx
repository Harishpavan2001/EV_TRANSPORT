import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import {
  AlertCircle,
  Car,
  CheckCircle2,
  FileText,
  Store,
} from 'lucide-react-native';

import { EmptyState } from '@/components/ev/EmptyState';
import { FormField } from '@/components/ev/FormField';
import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import {
  createCustomerComplaint,
  fetchCustomerVehicles,
} from '@/services/firestoreService';
import {
  CUSTOMER_COMPLAINT_CATEGORIES,
  type Vehicle,
} from '@/types/models';

export default function RaiseComplaintScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ vehicleId?: string }>();
  const { profile } = useAuth();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [category, setCategory] = useState<string>(CUSTOMER_COMPLAINT_CATEGORIES[0]);
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    fetchCustomerVehicles(profile.uid)
      .then((vList) => {
        if (!active) return;
        setVehicles(vList);
        if (vList.length > 0) {
          const fromParam =
            typeof params.vehicleId === 'string'
              ? vList.find((v) => v.id === params.vehicleId)
              : undefined;
          setSelectedVehicleId((fromParam ?? vList[0]).id);
        }
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to load registered vehicles.'
        );
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });
    return () => {
      active = false;
    };
  }, [profile, params.vehicleId]);

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);

  const handleSubmit = async () => {
    if (!profile) return;
    setErrorMsg(null);
    setSuccessId(null);

    if (!selectedVehicle) {
      setErrorMsg('Please select one of your registered vehicles.');
      return;
    }
    if (!selectedVehicle.dealerId?.trim()) {
      setErrorMsg(
        'This vehicle does not have a Dealer ID linked yet. Please add a vehicle with a valid Dealer ID so your complaint can be sent directly to the dealership.'
      );
      return;
    }
    if (description.trim().length < 10) {
      setErrorMsg('Please describe the complaint in at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const complaintTitle = `${category} issue - ${selectedVehicle.model}`;
      const complaintId = await createCustomerComplaint({
        customer: profile,
        dealerId: selectedVehicle.dealerId.trim().toUpperCase(),
        dealerName: selectedVehicle.dealerName || selectedVehicle.dealerId,
        vehicleId: selectedVehicle.vehicleId,
        vehicleBrand: selectedVehicle.brand || '',
        vehicleModel: selectedVehicle.model,
        registrationNumber: selectedVehicle.registrationNumber,
        category,
        title: complaintTitle,
        description,
        priority: 'Medium',
      });

      setSuccessId(complaintId);
      setDescription('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to submit complaint.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerBlock}>
          <Text style={styles.pageTitle}>Raise Complaint</Text>
          <Text style={styles.pageSubtitle}>
            Select a registered EV, choose a category, and submit your issue to Firestore.
          </Text>
        </View>

        {loadingInit ? (
          <ActivityIndicator size="large" color={EVColors.electric} style={{ marginTop: 32 }} />
        ) : vehicles.length === 0 ? (
          <EmptyState
            icon={<Car size={28} color={EVColors.electric} />}
            title="Register a vehicle first"
            description="For security, complaints can only be filed for your own registered electric vehicles. Add your EV in My Vehicles to continue."
            actionLabel="Go to My Vehicles"
            onAction={() => router.push('/(customer)/vehicles' as Href)}
          />
        ) : (
          <View style={[styles.card, EVShadow.card]}>
            {errorMsg ? (
              <View style={styles.errorBox}>
                <AlertCircle size={18} color={EVColors.danger} />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {successId ? (
              <View style={styles.successBox}>
                <CheckCircle2 size={22} color={EVColors.success} />
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.successTitle}>
                    Complaint Submitted Successfully!
                  </Text>
                  <Text style={styles.successText}>
                    Complaint ID: <Text style={{ fontWeight: '800' }}>{successId}</Text>
                    {'\n'}Sent directly to dealership:{' '}
                    <Text style={{ fontWeight: '700' }}>
                      {selectedVehicle?.dealerName || selectedVehicle?.dealerId}
                    </Text>
                    {'\n'}Initial Status: <Text style={{ fontWeight: '700' }}>New</Text> (with dealer)
                  </Text>
                  <Pressable
                    onPress={() => router.replace('/(customer)/complaints' as Href)}
                    style={styles.goDashBtn}>
                    <Text style={styles.goDashText}>View My Complaints</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {/* 1. Select Registered Vehicle */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Car size={17} color={EVColors.navy} />
                <Text style={styles.sectionTitle}>1. Select Registered Vehicle</Text>
              </View>
              <View style={styles.vehicleList}>
                {vehicles.map((v) => {
                  const active = selectedVehicleId === v.id;
                  return (
                    <Pressable
                      key={v.id}
                      onPress={() => setSelectedVehicleId(v.id)}
                      style={[styles.vehicleOption, active && styles.vehicleOptionActive]}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text
                          style={[
                            styles.vehicleOptionTitle,
                            active && { color: EVColors.electricDark },
                          ]}>
                          {v.brand ? `${v.brand} ` : ''}
                          {v.model}
                        </Text>
                        <Text style={styles.vehicleOptionMeta}>
                          {v.registrationNumber} • {v.vehicleId}
                        </Text>
                      </View>
                      <View style={styles.dealerBadge}>
                        <Store size={12} color={EVColors.textSecondary} />
                        <Text style={styles.dealerBadgeText}>
                          {v.dealerName || v.dealerId || 'Unassigned'}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 2. Complaint Category */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <FileText size={17} color={EVColors.navy} />
                <Text style={styles.sectionTitle}>2. Complaint Category</Text>
              </View>
              <View style={styles.chipWrap}>
                {CUSTOMER_COMPLAINT_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setCategory(cat)}
                      style={[styles.selectChip, active && styles.selectChipActive]}>
                      <Text
                        style={[
                          styles.selectChipText,
                          active && styles.selectChipTextActive,
                        ]}>
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 3. Complaint Description */}
            <View style={styles.section}>
              <FormField
                label="3. Complaint Description"
                placeholder="Describe the issue clearly (when it occurs, warning signs, error messages)..."
                value={description}
                onChangeText={setDescription}
                multiline
              />
            </View>

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={({ pressed }) => [
                styles.submitBtn,
                pressed && { backgroundColor: EVColors.electricDark },
                submitting && { opacity: 0.7 },
              ]}>
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>Submit Complaint</Text>
              )}
            </Pressable>
          </View>
        )}
      </ScrollView>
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
    maxWidth: 840,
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
  card: {
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.xl,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 20,
    gap: 20,
  },
  section: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: EVColors.navy,
  },
  vehicleList: {
    gap: 8,
  },
  vehicleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    padding: 13,
    borderRadius: EVRadius.md,
    borderWidth: 1.5,
    borderColor: EVColors.border,
    backgroundColor: EVColors.surfaceMuted,
  },
  vehicleOptionActive: {
    borderColor: EVColors.electric,
    backgroundColor: EVColors.electricSoft,
  },
  vehicleOptionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: EVColors.navy,
  },
  vehicleOptionMeta: {
    fontSize: 12,
    color: EVColors.textMuted,
  },
  dealerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: EVRadius.sm,
    borderWidth: 1,
    borderColor: EVColors.border,
  },
  dealerBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: EVColors.textSecondary,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: EVRadius.full,
    backgroundColor: EVColors.surfaceMuted,
    borderWidth: 1,
    borderColor: EVColors.border,
  },
  selectChipActive: {
    backgroundColor: EVColors.navy,
    borderColor: EVColors.navy,
  },
  selectChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: EVColors.textSecondary,
  },
  selectChipTextActive: {
    color: '#FFFFFF',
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
  successBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: EVColors.successSoft,
    borderColor: EVColors.successBorder,
    borderWidth: 1,
    borderRadius: EVRadius.md,
    padding: 14,
  },
  successTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: EVColors.success,
  },
  successText: {
    fontSize: 13,
    color: EVColors.textSecondary,
    lineHeight: 20,
  },
  goDashBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: EVColors.success,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: EVRadius.sm,
  },
  goDashText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  submitBtn: {
    backgroundColor: EVColors.electric,
    minHeight: 50,
    borderRadius: EVRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
