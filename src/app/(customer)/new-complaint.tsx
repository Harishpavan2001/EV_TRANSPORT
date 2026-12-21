import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import {
  AlertCircle,
  Car,
  CheckCircle2,
  ImagePlus,
  Store,
  X,
} from 'lucide-react-native';

import { EmptyState } from '@/components/ev/EmptyState';
import { FormField } from '@/components/ev/FormField';
import { EVColors, EVGradients, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import {
  createCustomerComplaint,
  fetchCustomerVehicles,
} from '@/services/firestoreService';
import {
  CUSTOMER_COMPLAINT_CATEGORIES,
  type Vehicle,
} from '@/types/models';

const VEHICLE_THUMB = require('@/assets/images/ev/customer-ev-hero.jpg');

export default function RaiseComplaintScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ vehicleId?: string }>();
  const { profile } = useAuth();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [category, setCategory] = useState<string>(CUSTOMER_COMPLAINT_CATEGORIES[0]);
  const [customTitle, setCustomTitle] = useState('');
  const [description, setDescription] = useState('');
  const [previewImageName, setPreviewImageName] = useState<string | null>(null);
  const [previewImageUri, setPreviewImageUri] = useState<string | null>(null);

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

  const handleChooseImageUi = () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/png,image/jpeg,image/webp';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) return;
        setPreviewImageName(file.name);
        const url = URL.createObjectURL(file);
        setPreviewImageUri(url);
      };
      input.click();
    } else {
      setPreviewImageName('Local image preview (Spark plan: cloud upload disabled)');
    }
  };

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
      const complaintTitle =
        customTitle.trim() || `${category} issue - ${selectedVehicle.model}`;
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
      setCustomTitle('');
      setDescription('');
      setPreviewImageName(null);
      setPreviewImageUri(null);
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
            Submitted directly to your vehicle&apos;s assigned dealership.
          </Text>
        </View>

        {loadingInit ? (
          <ActivityIndicator size="large" color={EVColors.electric} style={{ marginTop: 32 }} />
        ) : vehicles.length === 0 ? (
          <EmptyState
            icon={<Car size={28} color={EVColors.electric} />}
            title="Register a vehicle first"
            description="Complaints can only be filed for your own registered electric vehicles. Add your EV in My Vehicles to continue."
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
                    {'\n'}Initial Status: <Text style={{ fontWeight: '700' }}>New</Text>
                  </Text>
                  <Pressable
                    onPress={() => router.replace('/(customer)/complaints' as Href)}
                    style={styles.goDashBtn}>
                    <Text style={styles.goDashText}>View My Complaints</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {/* 1. Select Vehicle */}
            <View style={styles.section}>
              <Text style={styles.label}>Select Vehicle</Text>
              <View style={styles.vehicleList}>
                {vehicles.map((v) => {
                  const active = selectedVehicleId === v.id;
                  return (
                    <Pressable
                      key={v.id}
                      onPress={() => setSelectedVehicleId(v.id)}
                      style={[styles.vehicleOption, active && styles.vehicleOptionActive]}>
                      <Image source={VEHICLE_THUMB} style={styles.vehicleThumb} resizeMode="cover" />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.vehicleReg}>{v.registrationNumber}</Text>
                        <Text style={styles.vehicleModel}>
                          {v.brand ? `${v.brand} ` : ''}
                          {v.model}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Store size={11} color={EVColors.textMuted} />
                          <Text style={styles.vehicleDealer}>
                            {v.dealerName || v.dealerId || 'Unassigned'}
                          </Text>
                        </View>
                      </View>
                      <View
                        style={[
                          styles.radioOuter,
                          active && styles.radioOuterActive,
                        ]}>
                        {active ? <View style={styles.radioInner} /> : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 2. Complaint Category */}
            <View style={styles.section}>
              <Text style={styles.label}>Complaint Category</Text>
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

            {/* 3. Complaint Title */}
            <FormField
              label="Complaint Title"
              placeholder="Enter complaint title (optional)"
              value={customTitle}
              onChangeText={setCustomTitle}
            />

            {/* 4. Description */}
            <FormField
              label="Description"
              placeholder="Describe your issue in detail..."
              value={description}
              onChangeText={setDescription}
              multiline
            />

            {/* 5. Upload Image (Optional - UI preview only, preserves Firestore schema) */}
            <View style={styles.section}>
              <Text style={styles.label}>Upload Image (Optional)</Text>
              {previewImageName ? (
                <View style={styles.previewBox}>
                  {previewImageUri ? (
                    <Image source={{ uri: previewImageUri }} style={styles.previewImg} />
                  ) : null}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.previewName} numberOfLines={1}>
                      {previewImageName}
                    </Text>
                    <Text style={styles.previewHint}>
                      Attached for preview (cloud image storage requires Firebase Storage).
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      setPreviewImageName(null);
                      setPreviewImageUri(null);
                    }}
                    hitSlop={8}>
                    <X size={18} color={EVColors.textMuted} />
                  </Pressable>
                </View>
              ) : (
                <Pressable onPress={handleChooseImageUi} style={styles.uploadZone}>
                  <View style={styles.uploadIconCircle}>
                    <ImagePlus size={22} color={EVColors.electric} />
                  </View>
                  <Text style={styles.uploadTitle}>Choose Image</Text>
                  <Text style={styles.uploadSubtitle}>
                    JPG, PNG up to 5MB (local preview)
                  </Text>
                </Pressable>
              )}
            </View>

            {/* Submit Button */}
            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={({ pressed }) => [
                styles.submitWrap,
                EVShadow.glow,
                pressed && { opacity: 0.9 },
                submitting && { opacity: 0.7 },
              ]}>
              <LinearGradient
                colors={[...EVGradients.primaryBtn]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.submitGradient}>
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitText}>Submit Complaint</Text>
                )}
              </LinearGradient>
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
    gap: 14,
    paddingBottom: 36,
    maxWidth: 780,
    width: '100%',
    alignSelf: 'center',
  },
  headerBlock: {
    gap: 3,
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
    padding: 18,
    gap: 18,
  },
  section: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: EVColors.navy,
  },
  vehicleList: {
    gap: 8,
  },
  vehicleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: EVRadius.lg,
    borderWidth: 1.5,
    borderColor: EVColors.border,
    backgroundColor: EVColors.surfaceMuted,
  },
  vehicleOptionActive: {
    borderColor: EVColors.electric,
    backgroundColor: EVColors.electricSoft,
  },
  vehicleThumb: {
    width: 64,
    height: 48,
    borderRadius: EVRadius.sm,
    backgroundColor: EVColors.navyDeep,
  },
  vehicleReg: {
    fontSize: 14,
    fontWeight: '800',
    color: EVColors.navy,
  },
  vehicleModel: {
    fontSize: 12,
    fontWeight: '600',
    color: EVColors.textSecondary,
  },
  vehicleDealer: {
    fontSize: 11,
    color: EVColors.textMuted,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: EVColors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: EVColors.electric,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: EVColors.electric,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: EVRadius.full,
    backgroundColor: EVColors.surfaceMuted,
    borderWidth: 1,
    borderColor: EVColors.border,
  },
  selectChipActive: {
    backgroundColor: EVColors.electric,
    borderColor: EVColors.electric,
  },
  selectChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: EVColors.textSecondary,
  },
  selectChipTextActive: {
    color: '#FFFFFF',
  },
  uploadZone: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: EVColors.electricBorder,
    backgroundColor: '#F3F8FF',
    borderRadius: EVRadius.lg,
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 5,
  },
  uploadIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  uploadTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: EVColors.electric,
  },
  uploadSubtitle: {
    fontSize: 11,
    color: EVColors.textMuted,
  },
  previewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: EVColors.electricSoft,
    borderWidth: 1,
    borderColor: EVColors.electricBorder,
    borderRadius: EVRadius.md,
    padding: 10,
  },
  previewImg: {
    width: 52,
    height: 52,
    borderRadius: EVRadius.sm,
  },
  previewName: {
    fontSize: 13,
    fontWeight: '700',
    color: EVColors.navy,
  },
  previewHint: {
    fontSize: 11,
    color: EVColors.textMuted,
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
  submitWrap: {
    borderRadius: EVRadius.md,
    overflow: 'hidden',
    marginTop: 4,
  },
  submitGradient: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
