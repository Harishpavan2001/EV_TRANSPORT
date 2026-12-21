import React, { useEffect, useState } from 'react';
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
  Car,
  ChevronRight,
  LogOut,
  Mail,
  Phone,
  Shield,
  User,
} from 'lucide-react-native';

import { FormField } from '@/components/ev/FormField';
import { RoleBadge } from '@/components/ev/StatusBadge';
import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import { fetchCustomerVehicles, updateUserProfile } from '@/services/firestoreService';
import type { Vehicle } from '@/types/models';
import { confirmAction } from '@/utils/confirmAction';

export default function CustomerProfileScreen() {
  const router = useRouter();
  const { profile, logout, refreshProfile } = useAuth();

  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [city, setCity] = useState(profile?.city ?? '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  useEffect(() => {
    if (!profile?.uid) return;
    let active = true;
    fetchCustomerVehicles(profile.uid)
      .then((list) => {
        if (active) setVehicles(list);
      })
      .catch(() => {
        if (active) setVehicles([]);
      });
    return () => {
      active = false;
    };
  }, [profile?.uid]);

  const handleSave = async () => {
    if (!profile?.uid) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      await updateUserProfile(profile.uid, {
        fullName: fullName.trim(),
        phone: phone.trim(),
        city: city.trim(),
      });
      await refreshProfile();
      setSavedMsg('Profile updated successfully.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    const ok = await confirmAction('Sign Out', 'Are you sure you want to sign out of EV CARE?', 'Sign Out');
    if (!ok) return;
    await logout();
    router.replace('/(auth)/login' as Href);
  };

  if (!profile) return null;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>Customer Profile</Text>

      {/* Primary Profile Summary (Task 1) */}
      <View style={[styles.card, EVShadow.card]}>
        <View style={styles.profileTop}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(profile.fullName || 'C').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.name}>{profile.fullName}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <RoleBadge role={profile.role} />
              <Text style={styles.idText}>{profile.customerId || '—'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.summaryGrid}>
          <View style={styles.summaryItem}>
            <User size={15} color={EVColors.electric} />
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryLabel}>Full Name</Text>
              <Text style={styles.summaryValue}>{profile.fullName || '—'}</Text>
            </View>
          </View>
          <View style={styles.summaryItem}>
            <Shield size={15} color={EVColors.electric} />
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryLabel}>Customer ID</Text>
              <Text style={styles.summaryValue}>{profile.customerId || '—'}</Text>
            </View>
          </View>
          <View style={styles.summaryItem}>
            <Mail size={15} color={EVColors.electric} />
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryLabel}>Email</Text>
              <Text style={styles.summaryValue}>{profile.email || '—'}</Text>
            </View>
          </View>
          <View style={styles.summaryItem}>
            <Phone size={15} color={EVColors.electric} />
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryLabel}>Phone Number</Text>
              <Text style={styles.summaryValue}>{profile.phone || '—'}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Edit Contact Info */}
      <View style={[styles.card, EVShadow.card]}>
        <Text style={styles.cardTitle}>Edit Contact Details</Text>
        {savedMsg ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{savedMsg}</Text>
          </View>
        ) : null}
        <FormField
          label="Full Name"
          value={fullName}
          onChangeText={setFullName}
          leftIcon={<User size={17} color={EVColors.textMuted} />}
        />
        <FormField
          label="Phone Number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          leftIcon={<Phone size={17} color={EVColors.textMuted} />}
        />
        <FormField
          label="City"
          placeholder="e.g. Chennai"
          value={city}
          onChangeText={setCity}
        />
        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.9 }]}>
          {saving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.saveBtnText}>Save Changes</Text>
          )}
        </Pressable>
      </View>

      {/* Registered Vehicles Shortcut */}
      <View style={[styles.card, EVShadow.card]}>
        <View style={styles.vehiclesHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Car size={18} color={EVColors.navy} />
            <Text style={styles.cardTitle}>My Vehicles ({vehicles.length})</Text>
          </View>
          <Pressable
            onPress={() => router.push('/(customer)/vehicles' as Href)}
            style={styles.manageBtn}>
            <Text style={styles.manageBtnText}>Manage Vehicles</Text>
            <ChevronRight size={15} color={EVColors.electric} />
          </Pressable>
        </View>
        {vehicles.length === 0 ? (
          <Text style={styles.muted}>
            No vehicles added yet. Go to My Vehicles to register your Tata, MG, or other EV.
          </Text>
        ) : (
          vehicles.slice(0, 3).map((v) => (
            <View key={v.id} style={styles.vehicleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.vehicleModel}>
                  {v.brand ? `${v.brand} ` : ''}
                  {v.model}
                </Text>
                <Text style={styles.vehicleMeta}>
                  {v.registrationNumber} • {v.vehicleId}
                </Text>
              </View>
              <Text style={styles.dealerTag}>
                {v.dealerName || v.dealerId || 'Unassigned'}
              </Text>
            </View>
          ))
        )}
      </View>

      <Pressable
        onPress={handleLogout}
        style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.85 }]}>
        <LogOut size={18} color={EVColors.danger} />
        <Text style={styles.logoutText}>Sign Out of EV CARE</Text>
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
    paddingBottom: 36,
    maxWidth: 780,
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
    padding: 18,
    gap: 14,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: EVColors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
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
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  summaryItem: {
    flex: 1,
    minWidth: 200,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: EVColors.surfaceMuted,
    borderWidth: 1,
    borderColor: EVColors.border,
    borderRadius: EVRadius.md,
    padding: 12,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: EVColors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '700',
    color: EVColors.navy,
    marginTop: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: EVColors.navy,
  },
  successBox: {
    backgroundColor: EVColors.successSoft,
    borderColor: EVColors.successBorder,
    borderWidth: 1,
    padding: 10,
    borderRadius: EVRadius.md,
  },
  successText: {
    fontSize: 13,
    color: EVColors.success,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: EVColors.navy,
    paddingVertical: 12,
    borderRadius: EVRadius.md,
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  vehiclesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  manageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  manageBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: EVColors.electric,
  },
  muted: {
    fontSize: 13,
    color: EVColors.textMuted,
  },
  vehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: EVColors.surfaceMuted,
    padding: 12,
    borderRadius: EVRadius.md,
    borderWidth: 1,
    borderColor: EVColors.border,
  },
  vehicleModel: {
    fontSize: 14,
    fontWeight: '700',
    color: EVColors.navy,
  },
  vehicleMeta: {
    fontSize: 12,
    color: EVColors.textMuted,
    marginTop: 2,
  },
  dealerTag: {
    fontSize: 11,
    fontWeight: '700',
    color: EVColors.electricDark,
    backgroundColor: EVColors.electricSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: EVRadius.sm,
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
