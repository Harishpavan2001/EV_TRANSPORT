import React, { useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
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
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertCircle,
  Leaf,
  Lock,
  Mail,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react-native';

import { EVLogo } from '@/components/ev/EVLogo';
import { FormField } from '@/components/ev/FormField';
import {
  DESKTOP_BREAKPOINT,
  EVColors,
  EVGradients,
  EVRadius,
  EVShadow,
} from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';

const LOGIN_HERO = require('@/assets/images/ev/login-ev-hero.jpg');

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

  if (isDesktop) {
    return (
      <View style={styles.desktopRoot}>
        {/* Dramatic full-bleed EV desktop hero left side */}
        <ImageBackground source={LOGIN_HERO} resizeMode="cover" style={styles.desktopHero}>
          <LinearGradient
            colors={['rgba(4,16,34,0.88)', 'rgba(6,24,54,0.58)', 'rgba(4,16,34,0.92)']}
            style={styles.desktopHeroOverlay}>
            <View style={{ alignItems: 'flex-start' }}>
              <EVLogo size="lg" showTagline dark />
            </View>

            <View style={styles.desktopHeroText}>
              <Text style={styles.desktopHeadline}>
                Electric Vehicle Complaint Management System
              </Text>
              <Text style={styles.desktopLead}>
                One secure connected platform uniting EV owners, authorized dealerships, and
                company service teams.
              </Text>

              <View style={styles.pillarsRow}>
                <View style={styles.pillar}>
                  <View style={styles.pillarIcon}>
                    <Leaf size={17} color="#4ADE80" />
                  </View>
                  <Text style={styles.pillarLabel}>Green Future</Text>
                </View>
                <View style={styles.pillar}>
                  <View style={styles.pillarIcon}>
                    <ShieldCheck size={17} color="#38B6FF" />
                  </View>
                  <Text style={styles.pillarLabel}>Trusted Support</Text>
                </View>
                <View style={styles.pillar}>
                  <View style={styles.pillarIcon}>
                    <Zap size={17} color="#60A5FA" />
                  </View>
                  <Text style={styles.pillarLabel}>Smart Service</Text>
                </View>
              </View>
            </View>

            <View style={styles.ecoFooter}>
              <Leaf size={15} color="#4ADE80" />
              <Text style={styles.ecoText}>Your EV. Our Care.</Text>
            </View>
          </LinearGradient>
        </ImageBackground>

        {/* Right glass/navy sign-in panel */}
        <LinearGradient colors={[...EVGradients.loginBg]} style={styles.desktopFormSide}>
          <View style={styles.desktopFormInner}>
            <View style={styles.welcomeHeader}>
              <Text style={styles.welcomeTitle}>Welcome Back!</Text>
              <Text style={styles.welcomeSubtitle}>Sign in to your account</Text>
            </View>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <AlertCircle size={18} color="#FCA5A5" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <View style={styles.formFields}>
              <FormField
                label=""
                placeholder="Email Address"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                leftIcon={<Mail size={18} color={EVColors.navyLight} />}
              />
              <FormField
                label=""
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                isPassword
                autoComplete="password"
                leftIcon={<Lock size={18} color={EVColors.navyLight} />}
              />

              <View style={styles.forgotRow}>
                <Pressable onPress={openForgotModal} hitSlop={8}>
                  <Text style={styles.forgotLink}>Forgot Password?</Text>
                </Pressable>
              </View>

              <Pressable
                onPress={handleLogin}
                disabled={submitting}
                style={({ pressed }) => [
                  styles.loginBtnWrap,
                  EVShadow.glow,
                  pressed && { opacity: 0.9 },
                  submitting && { opacity: 0.7 },
                ]}>
                <LinearGradient
                  colors={[...EVGradients.primaryBtn]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.loginBtnGradient}>
                  {submitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.loginBtnText}>Login</Text>
                  )}
                </LinearGradient>
              </Pressable>
            </View>

            <View style={styles.orRow}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>OR</Text>
              <View style={styles.orLine} />
            </View>

            <Link href={'/(auth)/signup' as Href} asChild>
              <Pressable style={({ pressed }) => [styles.createBtn, pressed && { opacity: 0.8 }]}>
                <Text style={styles.createBtnText}>Create Customer Account</Text>
              </Pressable>
            </Link>

            <Text style={styles.autoRoleHint}>
              Your role (Customer, Dealer, or Company Admin) is detected automatically after sign-in.
            </Text>
          </View>
        </LinearGradient>

        {/* Forgot Password Modal */}
        <ForgotPasswordModal
          visible={forgotVisible}
          email={resetEmail}
          loading={resetLoading}
          feedback={resetFeedback}
          onChangeEmail={setResetEmail}
          onSubmit={handlePasswordReset}
          onClose={() => setForgotVisible(false)}
        />
      </View>
    );
  }

  // Mobile layout closely mirroring the EV-CARE Reference Image
  return (
    <LinearGradient colors={[...EVGradients.loginBg]} style={styles.mobileRoot}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={styles.mobileScroll}
            keyboardShouldPersistTaps="handled">
            <View style={styles.mobileTopContent}>
              <View style={styles.mobileLogo}>
                <EVLogo size="md" showTagline dark />
              </View>

              <View style={styles.welcomeHeader}>
                <Text style={styles.welcomeTitle}>Welcome Back!</Text>
                <Text style={styles.welcomeSubtitle}>Sign in to your account</Text>
              </View>

              {errorMsg ? (
                <View style={styles.errorBox}>
                  <AlertCircle size={18} color="#FCA5A5" />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              ) : null}

              <View style={styles.formFields}>
                <FormField
                  label=""
                  placeholder="Email Address"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                  leftIcon={<Mail size={18} color={EVColors.navyLight} />}
                />

                <FormField
                  label=""
                  placeholder="Password"
                  value={password}
                  onChangeText={setPassword}
                  isPassword
                  autoComplete="password"
                  leftIcon={<Lock size={18} color={EVColors.navyLight} />}
                />

                <View style={styles.forgotRow}>
                  <Pressable onPress={openForgotModal} hitSlop={8}>
                    <Text style={styles.forgotLink}>Forgot Password?</Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={handleLogin}
                  disabled={submitting}
                  style={({ pressed }) => [
                    styles.loginBtnWrap,
                    EVShadow.glow,
                    pressed && { opacity: 0.9 },
                    submitting && { opacity: 0.7 },
                  ]}>
                  <LinearGradient
                    colors={[...EVGradients.primaryBtn]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.loginBtnGradient}>
                    {submitting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.loginBtnText}>Login</Text>
                    )}
                  </LinearGradient>
                </Pressable>
              </View>

              <View style={styles.orRow}>
                <View style={styles.orLine} />
                <Text style={styles.orText}>OR</Text>
                <View style={styles.orLine} />
              </View>

              <Link href={'/(auth)/signup' as Href} asChild>
                <Pressable style={({ pressed }) => [styles.createBtn, pressed && { opacity: 0.8 }]}>
                  <Text style={styles.createBtnText}>Create Customer Account</Text>
                </Pressable>
              </Link>
            </View>

            {/* Bottom Electric Car Skyline Hero Image matching reference */}
            <ImageBackground
              source={LOGIN_HERO}
              resizeMode="cover"
              style={styles.mobileCarHero}>
              <LinearGradient
                colors={['rgba(7, 31, 69, 0.95)', 'rgba(7, 31, 69, 0.15)', 'rgba(4, 16, 34, 0.85)']}
                style={styles.mobileCarOverlay}>
                <View style={styles.ecoFooter}>
                  <Leaf size={14} color="#4ADE80" />
                  <Text style={styles.ecoText}>Your EV. Our Care.</Text>
                </View>
              </LinearGradient>
            </ImageBackground>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <ForgotPasswordModal
        visible={forgotVisible}
        email={resetEmail}
        loading={resetLoading}
        feedback={resetFeedback}
        onChangeEmail={setResetEmail}
        onSubmit={handlePasswordReset}
        onClose={() => setForgotVisible(false)}
      />
    </LinearGradient>
  );
}

function ForgotPasswordModal({
  visible,
  email,
  loading,
  feedback,
  onChangeEmail,
  onSubmit,
  onClose,
}: {
  visible: boolean;
  email: string;
  loading: boolean;
  feedback: { type: 'success' | 'error'; text: string } | null;
  onChangeEmail: (val: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={[styles.modalCard, EVShadow.raised]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Reset Password</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color={EVColors.textSecondary} />
            </Pressable>
          </View>
          <Text style={styles.modalDesc}>
            Enter your registered email address and we will send you a Firebase password
            reset link.
          </Text>

          {feedback ? (
            <View
              style={[
                styles.modalFeedback,
                feedback.type === 'error'
                  ? styles.modalFeedbackErr
                  : styles.modalFeedbackOk,
              ]}>
              <Text
                style={[
                  styles.modalFeedbackText,
                  { color: feedback.type === 'error' ? EVColors.danger : EVColors.success },
                ]}>
                {feedback.text}
              </Text>
            </View>
          ) : null}

          <FormField
            label="Registered Email"
            placeholder="name@example.com"
            value={email}
            onChangeText={onChangeEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            leftIcon={<Mail size={18} color={EVColors.textMuted} />}
          />

          <Pressable
            onPress={onSubmit}
            disabled={loading}
            style={({ pressed }) => [
              styles.loginBtnWrap,
              pressed && { opacity: 0.9 },
              loading && { opacity: 0.7 },
            ]}>
            <LinearGradient
              colors={[...EVGradients.primaryBtn]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.loginBtnGradient}>
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.loginBtnText}>Send Reset Link</Text>
              )}
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  desktopRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: EVColors.navyDeep,
  },
  desktopHero: {
    flex: 1.2,
  },
  desktopHeroOverlay: {
    flex: 1,
    padding: 48,
    justifyContent: 'space-between',
  },
  desktopHeroText: {
    gap: 16,
    maxWidth: 520,
  },
  desktopHeadline: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 44,
    letterSpacing: -0.6,
  },
  desktopLead: {
    fontSize: 15,
    color: '#CBD5E1',
    lineHeight: 24,
  },
  pillarsRow: {
    flexDirection: 'row',
    gap: 18,
    marginTop: 8,
  },
  pillar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pillarIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(56,182,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillarLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  desktopFormSide: {
    flex: 0.85,
    minWidth: 420,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(56, 182, 255, 0.2)',
  },
  desktopFormInner: {
    width: '100%',
    maxWidth: 390,
    gap: 18,
  },
  mobileRoot: {
    flex: 1,
  },
  mobileScroll: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  mobileTopContent: {
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 18,
    gap: 16,
  },
  mobileLogo: {
    alignItems: 'center',
    marginBottom: 6,
  },
  welcomeHeader: {
    alignItems: 'center',
    gap: 4,
  },
  welcomeTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: '#BFD2EE',
    fontWeight: '500',
  },
  formFields: {
    gap: 12,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(220, 38, 38, 0.20)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.45)',
    borderRadius: EVRadius.md,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#FECACA',
    fontWeight: '500',
    lineHeight: 18,
  },
  forgotRow: {
    alignItems: 'flex-end',
    marginTop: -2,
  },
  forgotLink: {
    fontSize: 13,
    fontWeight: '600',
    color: '#93C5FD',
  },
  loginBtnWrap: {
    borderRadius: EVRadius.md,
    overflow: 'hidden',
    marginTop: 4,
  },
  loginBtnGradient: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(191, 219, 254, 0.25)',
  },
  orText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#CBD5E1',
    letterSpacing: 1,
  },
  createBtn: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  createBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#E0F2FE',
  },
  autoRoleHint: {
    fontSize: 12,
    color: '#9FB6D8',
    textAlign: 'center',
    lineHeight: 17,
  },
  mobileCarHero: {
    width: '100%',
    height: 196,
    marginTop: 4,
  },
  mobileCarOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 14,
  },
  ecoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ecoText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E2E8F0',
    letterSpacing: 0.4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 18, 38, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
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
  modalFeedback: {
    padding: 12,
    borderRadius: EVRadius.md,
    borderWidth: 1,
  },
  modalFeedbackErr: {
    backgroundColor: EVColors.dangerSoft,
    borderColor: EVColors.dangerBorder,
  },
  modalFeedbackOk: {
    backgroundColor: EVColors.successSoft,
    borderColor: EVColors.successBorder,
  },
  modalFeedbackText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
