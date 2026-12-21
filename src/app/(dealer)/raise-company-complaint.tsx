import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  FileText,
  ShieldCheck,
} from 'lucide-react-native';

import { FormField } from '@/components/ev/FormField';
import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import { createDealerComplaint } from '@/services/firestoreService';
import {
  COMPLAINT_PRIORITIES,
  DEALER_COMPLAINT_CATEGORIES,
  type ComplaintPriority,
} from '@/types/models';

export default function RaiseCompanyComplaintScreen() {
  const router = useRouter();
  const { profile } = useAuth();

  const [category, setCategory] = useState<string>(DEALER_COMPLAINT_CATEGORIES[0]);
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [relatedVehicleModel, setRelatedVehicleModel] = useState('');
  const [relatedCustomerComplaintId, setRelatedCustomerComplaintId] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!profile) return;
    setErrorMsg(null);
    setSuccessId(null);

    if (!profile.dealerId) {
      setErrorMsg(
        'Your dealer profile is missing a Dealer ID. Please contact the Company Administrator.'
      );
      return;
    }
    if (!subject.trim()) {
      setErrorMsg('Please enter a subject for your company complaint.');
      return;
    }
    if (description.trim().length < 10) {
      setErrorMsg('Please enter a detailed description (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const complaintId = await createDealerComplaint({
        dealer: profile,
        category,
        priority,
        title: subject,
        description,
        relatedVehicleModel,
        relatedCustomerComplaintId,
      });
      setSuccessId(complaintId);
      setSubject('');
      setDescription('');
      setRelatedVehicleModel('');
      setRelatedCustomerComplaintId('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to submit complaint to company.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!profile) return null;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerBlock}>
          <Text style={styles.pageTitle}>Raise Company Complaint</Text>
          <Text style={styles.pageSubtitle}>
            Submit spare parts, warranty, billing, or technical escalations to EV CARE Company Admin.
          </Text>
        </View>

        <View style={styles.infoBanner}>
          <ShieldCheck size={17} color={EVColors.electricDark} />
          <Text style={styles.infoBannerText}>
            Submitting as{' '}
            <Text style={{ fontWeight: '700' }}>
              {profile.dealershipName || profile.fullName} ({profile.dealerId || 'No ID'})
            </Text>
            . Saved strictly to <Text style={{ fontWeight: '700' }}>dealerComplaints</Text> — never
            visible to customers.
          </Text>
        </View>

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
                  Company Complaint Submitted!
                </Text>
                <Text style={styles.successText}>
                  Dealer Complaint ID:{' '}
                  <Text style={{ fontWeight: '800' }}>{successId}</Text>
                  {'\n'}Initial Status: <Text style={{ fontWeight: '700' }}>New</Text>
                </Text>
                <Pressable
                  onPress={() => router.replace('/(dealer)/company-complaints' as Href)}
                  style={styles.goListBtn}>
                  <Text style={styles.goListText}>View My Company Complaints</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Building2 size={17} color={EVColors.navy} />
              <Text style={styles.sectionTitle}>Complaint Category</Text>
            </View>
            <View style={styles.chipWrap}>
              {DEALER_COMPLAINT_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Priority</Text>
            <View style={styles.chipWrap}>
              {COMPLAINT_PRIORITIES.map((p) => {
                const active = priority === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setPriority(p)}
                    style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {p}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <FileText size={17} color={EVColors.navy} />
              <Text style={styles.sectionTitle}>Escalation Details</Text>
            </View>
            <FormField
              label="Subject"
              placeholder="e.g. Delayed BMS controller replacement shipment"
              value={subject}
              onChangeText={setSubject}
            />
            <FormField
              label="Detailed Description"
              placeholder="Include part numbers, vehicle batch, warranty reference, and impact on customer delivery..."
              value={description}
              onChangeText={setDescription}
              multiline
            />
            <FormField
              label="Related Vehicle Model (Optional)"
              placeholder="e.g. Tata Nexon EV Max"
              value={relatedVehicleModel}
              onChangeText={setRelatedVehicleModel}
            />
            <FormField
              label="Linked Customer Complaint ID (Optional)"
              placeholder="e.g. CMP-XXXXXX"
              value={relatedCustomerComplaintId}
              onChangeText={setRelatedCustomerComplaintId}
              autoCapitalize="characters"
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
              <Text style={styles.submitText}>Submit to Company</Text>
            )}
          </Pressable>
        </View>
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
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: EVColors.electricSoft,
    borderColor: EVColors.electricBorder,
    borderWidth: 1,
    borderRadius: EVRadius.md,
    padding: 12,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12,
    color: EVColors.navy,
    lineHeight: 18,
  },
  card: {
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.xl,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 20,
    gap: 18,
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
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: EVColors.textPrimary,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: EVRadius.full,
    backgroundColor: EVColors.surfaceMuted,
    borderWidth: 1,
    borderColor: EVColors.border,
  },
  chipActive: {
    backgroundColor: EVColors.navy,
    borderColor: EVColors.navy,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: EVColors.textSecondary,
  },
  chipTextActive: {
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
  goListBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: EVColors.success,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: EVRadius.sm,
  },
  goListText: {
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
