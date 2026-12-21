import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import {
  Building2,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react-native';

import { RoleBadge } from '@/components/ev/StatusBadge';
import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import { confirmAction } from '@/utils/confirmAction';

export default function CompanyProfileScreen() {
  const router = useRouter();
  const { profile, logout } = useAuth();

  if (!profile) return null;

  const handleLogout = async () => {
    const ok = await confirmAction('Logout', 'Are you sure you want to sign out of Company Admin?', 'Logout');
    if (!ok) return;
    await logout();
    router.replace('/(auth)/login' as Href);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>Company Admin Profile</Text>

      <View style={[styles.card, EVShadow.card]}>
        <View style={styles.topRow}>
          <View style={styles.iconCircle}>
            <ShieldCheck size={26} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.name}>{profile.fullName}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <RoleBadge role="company" />
              <Text style={styles.idText}>{profile.companyId || 'ADMIN'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Mail size={16} color={EVColors.textMuted} />
          <Text style={styles.infoText}>{profile.email}</Text>
        </View>
        <View style={styles.infoRow}>
          <Phone size={16} color={EVColors.textMuted} />
          <Text style={styles.infoText}>{profile.phone || 'Not provided'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Building2 size={16} color={EVColors.textMuted} />
          <Text style={styles.infoText}>
            Department: {profile.department || 'EV Service Operations'}
          </Text>
        </View>
        {profile.city ? (
          <View style={styles.infoRow}>
            <MapPin size={16} color={EVColors.textMuted} />
            <Text style={styles.infoText}>City: {profile.city}</Text>
          </View>
        ) : null}
      </View>

      <Pressable
        onPress={handleLogout}
        style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.85 }]}>
        <LogOut size={18} color={EVColors.danger} />
        <Text style={styles.logoutText}>Logout</Text>
      </Pressable>
    </ScrollView>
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
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: EVColors.navy,
  },
  card: {
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.lg,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 20,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: EVRadius.lg,
    backgroundColor: EVColors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 18,
    fontWeight: '800',
    color: EVColors.navy,
  },
  idText: {
    fontSize: 12,
    fontWeight: '700',
    color: EVColors.electricDark,
  },
  divider: {
    height: 1,
    backgroundColor: EVColors.border,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoText: {
    fontSize: 14,
    color: EVColors.textSecondary,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: EVColors.dangerSoft,
    borderColor: EVColors.dangerBorder,
    borderWidth: 1,
    paddingVertical: 14,
    borderRadius: EVRadius.md,
  },
  logoutText: {
    color: EVColors.danger,
    fontSize: 14,
    fontWeight: '700',
  },
});
