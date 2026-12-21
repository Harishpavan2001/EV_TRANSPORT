import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Link, useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertCircle,
  Lock,
  Mail,
  ShieldCheck,
  Store,
  User,
  X,
  Zap,
} from 'lucide-react-native';

import { FormField } from '@/components/ev/FormField';
import {
  DESKTOP_BREAKPOINT,
  EVColors,
  EVRadius,
  EVShadow,
} from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';

export default function CommonLoginScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;
  const router = useRouter();
  const { login, sendPasswordReset } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Forgot Password modal state
  const [forgotVisible, setForgotVisible] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleLogin = async () => {
    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const profile = await login(email, password);
      if (profile.role === 'customer') {
        router.replace('/(customer)' as Href);
      } else if (profile.role === 'dealer') {
        router.replace('/(dealer)' as Href);
      } else if (profile.role === 'company') {
        router.replace('/(company)' as Href);
      } else {
        setErrorMsg('Your account role is invalid. Access denied.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async () => {
    const target = resetEmail.trim();
    if (!target) {
      setResetFeedback({ type: 'error', text: 'Please enter your registered email address.' });
      return;
    }
    setResetLoading(true);
    setResetFeedback(null);
    try {
      await sendPasswordReset(target);
      setResetFeedback({
        type: 'success',
        text: 'Password reset link sent! Please check your email inbox.',
      });
    } catch (err) {
      setResetFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to send reset link.',
      });
    } finally {
      setResetLoading(false);
    }
  };

  const openForgotModal = () => {
    setResetEmail(email.trim());
    setResetFeedback(null);
    setForgotVisible(true);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            isDesktop && styles.scrollContentDesktop,
          ]}
          keyboardShouldPersistTaps="handled">
          <View style={[styles.shell, isDesktop && styles.shellDesktop]}>
            {/* Brand Hero Panel */}
            <View style={[styles.hero, isDesktop && styles.heroDesktop]}>
              <View style={styles.logoRow}>
                <View style={styles.logoIcon}>
                  <Zap size={28} color="#FFFFFF" fill="#FFFFFF" />
                </View>
                <View>
                  <Text style={styles.brandTitle}>EV CARE</Text>
                  <Text style={styles.brandSubtitle}>
                    Electric Vehicle Complaint Management
                  </Text>
                </View>
              </View>

              {isDesktop ? (
                <View style={styles.heroPoints}>
                  <Text style={styles.heroHeading}>
                    One Secure Portal for Customers, Dealers & Admins
                  </Text>
                  <Text style={styles.heroBody}>
                    Sign in with your EV CARE credentials. Your dashboard is opened
                    automatically based on your verified account role in Firestore.
                  </Text>
                  <View style={styles.featureList}>
                    <View style={styles.featureItem}>
                      <ShieldCheck size={18} color={EVColors.electricLight} />
                      <Text style={styles.featureText}>
                        Automatic Firestore role detection & route protection
                      </Text>
                    </View>
                    <View style={styles.featureItem}>
                      <User size={18} color={EVColors.electricLight} />
                      <Text style={styles.featureText}>
                        Track vehicles, complaints, and service responses
                      </Text>
                    </View>
                    <View style={styles.featureItem}>
                      <Store size={18} color={EVColors.electricLight} />
                      <Text style={styles.featureText}>
                        Isolated dealer-to-company escalation channel
                      </Text>
                    </View>
                  </View>
                </View>
              ) : null}
            </View>

            {/* Common Login Form */}
            <View style={[styles.formPanel, isDesktop && styles.formPanelDesktop, EVShadow.raised]}>
              <View style={styles.headerBlock}>
                <Text style={styles.panelTitle}>Sign in to EV CARE</Text>
                <Text style={styles.panelSubtitle}>
                  Enter your email and password to access your dashboard automatically.
                </Text>
              </View>

              {errorMsg ? (
                <View style={styles.errorBox}>
                  <AlertCircle size={18} color={EVColors.danger} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              ) : null}

              <View style={styles.loginForm}>
                <FormField
                  label="Email Address"
                  placeholder="Enter your email address"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                  leftIcon={<Mail size={18} color={EVColors.textMuted} />}
                />

                <FormField
                  label="Password"
                  placeholder="Enter your password"
                  value={password}
                  onChangeText={setPassword}
                  isPassword
                  autoComplete="password"
                  leftIcon={<Lock size={18} color={EVColors.textMuted} />}
                />

                <View style={styles.forgotRow}>
                  <Pressable onPress={openForgotModal} hitSlop={8}>
                    <Text style={styles.linkText}>Forgot Password?</Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={handleLogin}
                  disabled={submitting}
                  style={({ pressed }) => [
                    styles.loginButton,
                    pressed && styles.loginButtonPressed,
                    submitting && { opacity: 0.7 },
                  ]}>
                  {submitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.loginButtonText}>Login</Text>
                  )}
                </Pressable>
              </View>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>New EV owner?</Text>
                <View style={styles.dividerLine} />
              </View>

              <Link href={'/(auth)/signup' as Href} asChild>
                <Pressable
                  style={({ pressed }) => [
                    styles.signupButton,
                    pressed && { backgroundColor: EVColors.electricSoft },
                  ]}>
                  <Text style={styles.signupButtonText}>Create Customer Account</Text>
                </Pressable>
              </Link>

              <View style={styles.roleNoteBox}>
                <ShieldCheck size={16} color={EVColors.navy} />
                <Text style={styles.roleNoteText}>
                  Your role (Customer, Dealer, or Company Admin) is verified automatically
                  after sign-in. Dealer and Company Admin accounts are managed by the
                  administrator.
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Forgot Password Modal */}
      <Modal
        visible={forgotVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setForgotVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, EVShadow.raised]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reset Password</Text>
              <Pressable onPress={() => setForgotVisible(false)} hitSlop={8}>
                <X size={20} color={EVColors.textSecondary} />
              </Pressable>
            </View>
            <Text style={styles.modalDesc}>
              Enter your registered email address and we will send you a Firebase password
              reset link.
            </Text>

            {resetFeedback ? (
              <View
                style={[
                  styles.feedbackBox,
                  resetFeedback.type === 'error'
                    ? styles.errorBox
                    : styles.successBox,
                ]}>
                <Text
                  style={[
                    styles.errorText,
                    resetFeedback.type === 'success' && { color: EVColors.success },
                  ]}>
                  {resetFeedback.text}
                </Text>
              </View>
            ) : null}

            <FormField
              label="Registered Email"
              placeholder="name@example.com"
              value={resetEmail}
              onChangeText={setResetEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              leftIcon={<Mail size={18} color={EVColors.textMuted} />}
            />

            <Pressable
              onPress={handlePasswordReset}
              disabled={resetLoading}
              style={({ pressed }) => [
                styles.loginButton,
                pressed && styles.loginButtonPressed,
                resetLoading && { opacity: 0.7 },
              ]}>
              {resetLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.loginButtonText}>Send Reset Link</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: EVColors.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 16,
    justifyContent: 'center',
    paddingBottom: 32,
  },
  scrollContentDesktop: {
    alignItems: 'center',
    padding: 32,
  },
  shell: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    gap: 16,
  },
  shellDesktop: {
    maxWidth: 1000,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 0,
    borderRadius: EVRadius.xl,
    overflow: 'hidden',
    backgroundColor: EVColors.surface,
    borderWidth: 1,
    borderColor: EVColors.border,
  },
  hero: {
    backgroundColor: EVColors.navy,
    borderRadius: EVRadius.xl,
    padding: 22,
    justifyContent: 'center',
  },
  heroDesktop: {
    width: '44%',
    borderRadius: 0,
    padding: 38,
    justifyContent: 'space-between',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  logoIcon: {
    width: 50,
    height: 50,
    borderRadius: EVRadius.lg,
    backgroundColor: EVColors.electric,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1.2,
  },
  brandSubtitle: {
    fontSize: 12,
    color: EVColors.textOnDarkMuted,
    marginTop: 2,
    fontWeight: '500',
  },
  heroPoints: {
    gap: 18,
    marginTop: 36,
  },
  heroHeading: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 30,
  },
  heroBody: {
    fontSize: 14,
    color: EVColors.textOnDarkMuted,
    lineHeight: 22,
  },
  featureList: {
    gap: 12,
    marginTop: 6,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureText: {
    flex: 1,
    fontSize: 13,
    color: '#E2E8F0',
    fontWeight: '500',
  },
  formPanel: {
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.xl,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 24,
    gap: 16,
  },
  formPanelDesktop: {
    flex: 1,
    borderRadius: 0,
    borderWidth: 0,
    padding: 38,
    justifyContent: 'center',
    boxShadow: 'none',
    elevation: 0,
  } as object,
  headerBlock: {
    gap: 4,
  },
  panelTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: EVColors.navy,
  },
  panelSubtitle: {
    fontSize: 13,
    color: EVColors.textMuted,
    lineHeight: 19,
  },
  loginForm: {
    gap: 14,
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
  successBox: {
    backgroundColor: EVColors.successSoft,
    borderWidth: 1,
    borderColor: EVColors.successBorder,
    borderRadius: EVRadius.md,
    padding: 12,
  },
  feedbackBox: {
    borderRadius: EVRadius.md,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: EVColors.danger,
    fontWeight: '500',
    lineHeight: 18,
  },
  forgotRow: {
    alignItems: 'flex-end',
    marginTop: -4,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: EVColors.electric,
  },
  loginButton: {
    backgroundColor: EVColors.navy,
    minHeight: 50,
    borderRadius: EVRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  loginButtonPressed: {
    backgroundColor: EVColors.navyLight,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: EVColors.border,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '600',
    color: EVColors.textMuted,
  },
  signupButton: {
    minHeight: 46,
    borderRadius: EVRadius.md,
    borderWidth: 1.5,
    borderColor: EVColors.electric,
    backgroundColor: EVColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signupButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: EVColors.electric,
  },
  roleNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: EVColors.surfaceMuted,
    borderRadius: EVRadius.md,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 12,
  },
  roleNoteText: {
    flex: 1,
    fontSize: 12,
    color: EVColors.textSecondary,
    lineHeight: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 58, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.xl,
    padding: 24,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: EVColors.navy,
  },
  modalDesc: {
    fontSize: 13,
    color: EVColors.textSecondary,
    lineHeight: 19,
  },
});
