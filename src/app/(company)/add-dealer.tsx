import React, { useMemo, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import {
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  Hash,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Store,
  User,
  Users,
} from 'lucide-react-native';

import { FormField } from '@/components/ev/FormField';
import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';

const FIREBASE_AUTH_CONSOLE_URL =
  'https://console.firebase.google.com/project/mg-tata/authentication/users';
const FIREBASE_FIRESTORE_CONSOLE_URL =
  'https://console.firebase.google.com/project/mg-tata/firestore/databases/-default-/data';

const STEPS = [
  {
    number: '1',
    title: 'Create user in Firebase Authentication',
    description:
      'Open Firebase Console → Authentication → Users → click "Add user". Enter the dealer email and a strong temporary password.',
    icon: <KeyRound size={17} color={EVColors.electric} />,
  },
  {
    number: '2',
    title: 'Copy the Authentication UID',
    description:
      'After creating the user, copy the generated User UID from the Users table.',
    icon: <Copy size={17} color={EVColors.electric} />,
  },
  {
    number: '3',
    title: 'Create users/{uid} document in Firestore',
    description:
      'Open Firestore Database → select the "users" collection → click "Add document" and paste the copied Authentication UID as the Document ID.',
    icon: <Database size={17} color={EVColors.electric} />,
  },
  {
    number: '4',
    title: 'Assign role = "dealer" and dealership fields',
    description:
      'Add fields: uid, fullName, email, role ("dealer"), dealerId, dealershipName, phone, and city. Never store a password in Firestore.',
    icon: <ShieldCheck size={17} color={EVColors.electric} />,
  },
  {
    number: '5',
    title: 'Share login access securely',
    description:
      'Give the dealer their email address and ask them to set a private password using "Forgot password?" on the Dealer Login screen.',
    icon: <Users size={17} color={EVColors.electric} />,
  },
];

export default function AddDealerGuideScreen() {
  const router = useRouter();

  const [authUid, setAuthUid] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dealershipName, setDealershipName] = useState('');
  const [dealerId, setDealerId] = useState('');
  const [city, setCity] = useState('');
  const [copied, setCopied] = useState(false);

  const templateJson = useMemo(() => {
    const uidValue = authUid.trim() || '<PASTE_FIREBASE_AUTH_UID>';
    const docObj = {
      uid: uidValue,
      fullName: fullName.trim() || 'EV Care Dealer',
      email: email.trim().toLowerCase() || 'dealer@evcare.com',
      phone: phone.trim() || '+91 98765 00001',
      role: 'dealer',
      dealerId: dealerId.trim().toUpperCase() || 'DEALER002',
      dealershipName: dealershipName.trim() || 'EV Care Dealership',
      city: city.trim() || 'Chennai',
    };
    return JSON.stringify(docObj, null, 2);
  }, [authUid, fullName, email, phone, dealershipName, dealerId, city]);

  const handleCopyJson = async () => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(templateJson);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Text remains selectable below if clipboard API is unavailable
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerBlock}>
          <Text style={styles.pageTitle}>Add Dealer (Provisioning Guide)</Text>
          <Text style={styles.pageSubtitle}>
            Firebase Spark (free) plan compatible — no Cloud Functions or Blaze billing required.
          </Text>
        </View>

        {/* Notice Banner */}
        <View style={styles.sparkBanner}>
          <ShieldCheck size={19} color={EVColors.electricDark} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.sparkTitle}>Manual Console Provisioning Enabled</Text>
            <Text style={styles.sparkText}>
              To keep EV-CARE on the free Firebase Spark plan and prevent public or
              unauthorized client writes to privileged roles, dealer accounts must first
              be created manually in Firebase Console. Firestore Security Rules block
              customers and dealers from creating dealer or company profiles.
            </Text>
          </View>
        </View>

        {/* Quick Console Buttons */}
        <View style={styles.quickLinksRow}>
          <Pressable
            onPress={() => Linking.openURL(FIREBASE_AUTH_CONSOLE_URL)}
            style={({ pressed }) => [
              styles.primaryLinkBtn,
              pressed && { backgroundColor: EVColors.navyLight },
            ]}>
            <ExternalLink size={16} color="#FFFFFF" />
            <Text style={styles.primaryLinkText}>Open Firebase Authentication</Text>
          </Pressable>
          <Pressable
            onPress={() => Linking.openURL(FIREBASE_FIRESTORE_CONSOLE_URL)}
            style={({ pressed }) => [
              styles.secondaryLinkBtn,
              pressed && { backgroundColor: EVColors.electricSoft },
            ]}>
            <Database size={16} color={EVColors.electricDark} />
            <Text style={styles.secondaryLinkText}>Open Firestore Database</Text>
          </Pressable>
        </View>

        {/* Step-by-Step Guide */}
        <View style={[styles.card, EVShadow.card]}>
          <Text style={styles.cardTitle}>Step-by-Step Dealer Setup</Text>
          <View style={styles.stepsList}>
            {STEPS.map((step) => (
              <View key={step.number} style={styles.stepRow}>
                <View style={styles.stepNumCircle}>
                  <Text style={styles.stepNumText}>{step.number}</Text>
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={styles.stepTitleRow}>
                    {step.icon}
                    <Text style={styles.stepTitle}>{step.title}</Text>
                  </View>
                  <Text style={styles.stepDesc}>{step.description}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Firestore Document Template Builder (Local Preview Only) */}
        <View style={[styles.card, EVShadow.card]}>
          <View style={styles.templateHeader}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.cardTitle}>Firestore Document Field Helper</Text>
              <Text style={styles.helperSub}>
                Fill in dealership details to prepare the exact{' '}
                <Text style={{ fontWeight: '700' }}>users/{'{uid}'}</Text> document values
                (local preview only — does not write to Firestore or store passwords).
              </Text>
            </View>
          </View>

          <View style={styles.fieldsGrid}>
            <FormField
              label="Authentication UID (from step 2)"
              placeholder="Paste UID copied from Firebase Auth"
              value={authUid}
              onChangeText={setAuthUid}
              autoCapitalize="none"
              leftIcon={<KeyRound size={17} color={EVColors.textMuted} />}
            />
            <FormField
              label="Dealer Full Name"
              placeholder="e.g. EV Care Dealer"
              value={fullName}
              onChangeText={setFullName}
              leftIcon={<User size={17} color={EVColors.textMuted} />}
            />
            <FormField
              label="Email Address"
              placeholder="e.g. dealer@evcare.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              leftIcon={<Mail size={17} color={EVColors.textMuted} />}
            />
            <FormField
              label="Phone Number"
              placeholder="e.g. +91 98765 00001"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              leftIcon={<Phone size={17} color={EVColors.textMuted} />}
            />
            <FormField
              label="Dealership Name"
              placeholder="e.g. EV Care Chennai"
              value={dealershipName}
              onChangeText={setDealershipName}
              leftIcon={<Store size={17} color={EVColors.textMuted} />}
            />
            <FormField
              label="Dealer ID"
              placeholder="e.g. DEALER002"
              value={dealerId}
              onChangeText={setDealerId}
              autoCapitalize="characters"
              leftIcon={<Hash size={17} color={EVColors.textMuted} />}
            />
            <FormField
              label="City"
              placeholder="e.g. Chennai"
              value={city}
              onChangeText={setCity}
              leftIcon={<MapPin size={17} color={EVColors.textMuted} />}
            />
          </View>

          <View style={styles.codeCard}>
            <View style={styles.codeHeader}>
              <Text style={styles.codePath}>
                users/{authUid.trim() || '<PASTE_FIREBASE_AUTH_UID>'}
              </Text>
              {Platform.OS === 'web' ? (
                <Pressable onPress={handleCopyJson} style={styles.copyBtn}>
                  {copied ? (
                    <>
                      <CheckCircle2 size={14} color={EVColors.success} />
                      <Text style={[styles.copyBtnText, { color: EVColors.success }]}>
                        Copied
                      </Text>
                    </>
                  ) : (
                    <>
                      <Copy size={14} color="#FFFFFF" />
                      <Text style={styles.copyBtnText}>Copy JSON</Text>
                    </>
                  )}
                </Pressable>
              ) : null}
            </View>
            <Text selectable style={styles.codeText}>
              {templateJson}
            </Text>
          </View>

          <Text style={styles.reminderText}>
            Note: In Firestore Console, also add{' '}
            <Text style={{ fontWeight: '700' }}>createdAt</Text> and{' '}
            <Text style={{ fontWeight: '700' }}>updatedAt</Text> as Timestamp fields
            (optional but recommended). Make sure <Text style={{ fontWeight: '700' }}>dealerId</Text>{' '}
            is unique across all dealerships, and never save a password field in Firestore.
          </Text>

          <Pressable
            onPress={() => router.push('/(company)/directory' as Href)}
            style={styles.directoryBtn}>
            <Text style={styles.directoryBtnText}>Verify in Users Directory</Text>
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
    maxWidth: 860,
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
  sparkBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: EVColors.electricSoft,
    borderColor: EVColors.electricBorder,
    borderWidth: 1,
    borderRadius: EVRadius.lg,
    padding: 14,
  },
  sparkTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: EVColors.navy,
  },
  sparkText: {
    fontSize: 12,
    color: EVColors.textSecondary,
    lineHeight: 19,
  },
  quickLinksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  primaryLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: EVColors.navy,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: EVRadius.md,
  },
  primaryLinkText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: EVColors.surface,
    borderWidth: 1,
    borderColor: EVColors.electricBorder,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: EVRadius.md,
  },
  secondaryLinkText: {
    color: EVColors.electricDark,
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.xl,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 20,
    gap: 16,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: EVColors.navy,
  },
  stepsList: {
    gap: 14,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepNumCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: EVColors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stepNumText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  stepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: EVColors.navy,
  },
  stepDesc: {
    fontSize: 13,
    color: EVColors.textSecondary,
    lineHeight: 19,
  },
  templateHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  helperSub: {
    fontSize: 12,
    color: EVColors.textMuted,
    lineHeight: 18,
  },
  fieldsGrid: {
    gap: 12,
  },
  codeCard: {
    backgroundColor: EVColors.navy,
    borderRadius: EVRadius.md,
    overflow: 'hidden',
  },
  codeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: EVColors.navyLight,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  codePath: {
    fontSize: 12,
    fontWeight: '700',
    color: EVColors.electricLight,
    flex: 1,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: EVRadius.sm,
    backgroundColor: EVColors.navySoft,
  },
  copyBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  codeText: {
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
    fontSize: 12,
    color: '#E2E8F0',
    padding: 14,
    lineHeight: 19,
  },
  reminderText: {
    fontSize: 12,
    color: EVColors.textSecondary,
    lineHeight: 18,
  },
  directoryBtn: {
    backgroundColor: EVColors.electric,
    minHeight: 46,
    borderRadius: EVRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  directoryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
