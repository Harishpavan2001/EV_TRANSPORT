import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react-native';

import { EVLogo } from '@/components/ev/EVLogo';
import { FormField } from '@/components/ev/FormField';
import { EVColors, EVGradients, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import type { UserProfile } from '@/types/models';

export default function CustomerSignupScreen() {
  const router = useRouter();
  const { registerCustomer, activatePendingSession } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdProfile, setCreatedProfile] = useState<UserProfile | null>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const goToCustomerDashboard = (profileToActivate: UserProfile) => {
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    activatePendingSession(null, profileToActivate);
    router.replace('/(customer)' as Href);
  };

  const handleSignup = async () => {
    setErrorMsg(null);
    setCreatedProfile(null);

    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (phone.trim().length < 8) {
      setErrorMsg('Please enter a valid phone number.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter carefully.');
      return;
    }

    setSubmitting(true);
    try {
      const savedProfile = await registerCustomer({
        fullName,
        email,
        phone,
        password,
        deferRedirect: true,
      });
      setCreatedProfile(savedProfile);
      redirectTimerRef.current = setTimeout(() => {
        goToCustomerDashboard(savedProfile);
      }, 1800);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Registration failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LinearGradient colors={[...EVGradients.loginBg]} style={styles.root}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled">
            <View style={styles.logoWrap}>
              <EVLogo size="md" showTagline dark />
            </View>

            <View style={[styles.card, EVShadow.raised]}>
              <Link href={'/(auth)/login' as Href} asChild>
                <Pressable style={styles.backBtn} hitSlop={8}>
                  <ArrowLeft size={18} color={EVColors.navy} />
                  <Text style={styles.backText}>Back to Login</Text>
                </Pressable>
              </Link>

              <View style={styles.titleBlock}>
                <Text style={styles.title}>Create Customer Account</Text>
                <Text style={styles.subtitle}>
                  Register your EV profile with an auto-generated Customer ID.
                </Text>
              </View>

              <View style={styles.noticeBox}>
                <ShieldCheck size={16} color={EVColors.electricDark} />
                <Text style={styles.noticeText}>
                  Public registration creates a <Text style={{ fontWeight: '700' }}>Customer</Text>{' '}
                  account only. Dealer and Company Admin accounts are created by the administrator.
                </Text>
              </View>

              {errorMsg ? (
                <View style={styles.errorBox}>
                  <AlertCircle size={18} color={EVColors.danger} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              ) : null}

              {createdProfile ? (
                <View style={styles.successBox}>
                  <CheckCircle2 size={22} color={EVColors.success} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={styles.successTitle}>
                      Customer Account Created Successfully!
                    </Text>
                    <Text style={styles.successText}>
                      Firebase Authentication and your Firestore profile (Customer ID:{' '}
                      <Text style={{ fontWeight: '700' }}>{createdProfile.customerId}</Text>)
                      have been saved. Redirecting to your dashboard...
                    </Text>
                    <Pressable
                      onPress={() => goToCustomerDashboard(createdProfile)}
                      style={styles.goDashBtn}>
                      <Text style={styles.goDashText}>Go to Dashboard Now</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={styles.form}>
                  <FormField
                    label="Full Name"
                    placeholder="e.g. Arjun Kumar"
                    value={fullName}
                    onChangeText={setFullName}
                    autoCapitalize="words"
                    leftIcon={<User size={18} color={EVColors.textMuted} />}
                  />
                  <FormField
                    label="Email Address"
                    placeholder="e.g. arjun@example.com"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    autoComplete="email"
                    leftIcon={<Mail size={18} color={EVColors.textMuted} />}
                  />
                  <FormField
                    label="Phone Number"
                    placeholder="e.g. +91 98765 43210"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    leftIcon={<Phone size={18} color={EVColors.textMuted} />}
                  />
                  <FormField
                    label="Password"
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChangeText={setPassword}
                    isPassword
                    leftIcon={<Lock size={18} color={EVColors.textMuted} />}
                  />
                  <FormField
                    label="Confirm Password"
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    isPassword
                    leftIcon={<Lock size={18} color={EVColors.textMuted} />}
                  />

                  <Pressable
                    onPress={handleSignup}
                    disabled={submitting}
                    style={({ pressed }) => [
                      styles.submitBtnWrap,
                      EVShadow.glow,
                      pressed && { opacity: 0.9 },
                      submitting && { opacity: 0.7 },
                    ]}>
                    <LinearGradient
                      colors={[...EVGradients.primaryBtn]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.submitBtnGradient}>
                      {submitting ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text style={styles.submitText}>Create Customer Account</Text>
                      )}
                    </LinearGradient>
                  </Pressable>
                </View>
              )}

              <View style={styles.footerRow}>
                <Text style={styles.footerHint}>Already have an account? </Text>
                <Link href={'/(auth)/login' as Href} asChild>
                  <Pressable hitSlop={8}>
                    <Text style={styles.footerLink}>Sign In</Text>
                  </Pressable>
                </Link>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    paddingVertical: 28,
    gap: 18,
  },
  logoWrap: {
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.xl,
    padding: 24,
    gap: 16,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 13,
    fontWeight: '700',
    color: EVColors.navy,
  },
  titleBlock: {
    gap: 3,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: EVColors.navy,
  },
  subtitle: {
    fontSize: 13,
    color: EVColors.textMuted,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: EVColors.electricSoft,
    borderWidth: 1,
    borderColor: EVColors.electricBorder,
    borderRadius: EVRadius.md,
    padding: 12,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    color: EVColors.navy,
    lineHeight: 18,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: EVColors.dangerSoft,
    borderWidth: 1,
    borderColor: EVColors.dangerBorder,
    borderRadius: EVRadius.md,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: EVColors.danger,
    fontWeight: '500',
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: EVColors.successSoft,
    borderWidth: 1,
    borderColor: EVColors.successBorder,
    borderRadius: EVRadius.md,
    padding: 16,
  },
  successTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: EVColors.success,
  },
  successText: {
    fontSize: 13,
    color: EVColors.textSecondary,
    lineHeight: 19,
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
    fontSize: 13,
    fontWeight: '700',
  },
  form: {
    gap: 13,
  },
  submitBtnWrap: {
    borderRadius: EVRadius.md,
    overflow: 'hidden',
    marginTop: 6,
  },
  submitBtnGradient: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerHint: {
    fontSize: 13,
    color: EVColors.textSecondary,
  },
  footerLink: {
    fontSize: 13,
    fontWeight: '700',
    color: EVColors.electric,
  },
});
