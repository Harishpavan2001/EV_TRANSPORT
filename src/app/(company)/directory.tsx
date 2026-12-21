import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import {
  Hash,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Store,
  UserPlus,
  Users,
} from 'lucide-react-native';

import { EmptyState } from '@/components/ev/EmptyState';
import { RoleBadge } from '@/components/ev/StatusBadge';
import { EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';
import { fetchAllUsers, subscribeAllUsers } from '@/services/firestoreService';
import type { UserProfile } from '@/types/models';
import { confirmAction } from '@/utils/confirmAction';

type DirectoryTab = 'All' | 'Customers' | 'Dealers' | 'Company';

export default function CompanyDirectoryScreen() {
  const router = useRouter();
  const { logout } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<DirectoryTab>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const list = await fetchAllUsers();
      setUsers(list);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeAllUsers(
      (list) => {
        setUsers(list);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsubscribe();
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (tab === 'Customers' && u.role !== 'customer') return false;
      if (tab === 'Dealers' && u.role !== 'dealer') return false;
      if (tab === 'Company' && u.role !== 'company') return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.dealerId ?? '').toLowerCase().includes(q) ||
        (u.dealershipName ?? '').toLowerCase().includes(q) ||
        (u.customerId ?? '').toLowerCase().includes(q) ||
        (u.city ?? '').toLowerCase().includes(q)
      );
    });
  }, [users, tab, searchQuery]);

  const handleLogout = async () => {
    const ok = await confirmAction('Logout', 'Are you sure you want to log out?', 'Logout');
    if (!ok) return;
    await logout();
    router.replace('/(auth)/login' as Href);
  };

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
          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>Users Directory</Text>
            <Text style={styles.pageSubtitle}>
              {users.filter((u) => u.role === 'customer').length} Customers •{' '}
              {users.filter((u) => u.role === 'dealer').length} Dealers •{' '}
              {users.filter((u) => u.role === 'company').length} Admins
            </Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => router.push('/(company)/add-dealer' as Href)}
              style={({ pressed }) => [
                styles.addBtn,
                pressed && { backgroundColor: EVColors.electricDark },
              ]}>
              <UserPlus size={16} color="#FFFFFF" />
              <Text style={styles.addBtnText}>Add Dealer</Text>
            </Pressable>
            <Pressable onPress={handleLogout} style={styles.logoutBtn}>
              <LogOut size={16} color={EVColors.danger} />
              <Text style={styles.logoutText}>Logout</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.noteBox}>
          <ShieldCheck size={17} color={EVColors.electricDark} />
          <Text style={styles.noteText}>
            On the Firebase Spark (free) plan, dealer accounts are created in Firebase Console.
            Tap <Text style={{ fontWeight: '700' }}>Add Dealer</Text> for step-by-step setup and
            a ready-to-copy Firestore JSON template.
          </Text>
        </View>

        <View style={styles.searchBox}>
          <Search size={17} color={EVColors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search name, email, Dealer ID, dealership, or city..."
            placeholderTextColor={EVColors.textMuted}
            style={styles.searchInput}
          />
        </View>

        <View style={styles.tabsRow}>
          {(['All', 'Customers', 'Dealers', 'Company'] as DirectoryTab[]).map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[styles.tab, tab === t && styles.tabActive]}>
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text>
            </Pressable>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={EVColors.electric} style={{ marginTop: 24 }} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users size={26} color={EVColors.electric} />}
            title="No users found"
            description="No accounts match the selected filter or search query."
          />
        ) : (
          <View style={styles.list}>
            {filtered.map((user) => {
              const code =
                user.role === 'customer'
                  ? user.customerId
                  : user.role === 'dealer'
                    ? user.dealerId
                    : user.companyId || 'ADMIN';
              return (
                <View key={user.uid} style={[styles.card, EVShadow.card]}>
                  <View style={styles.cardTop}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>
                        {(user.dealershipName || user.fullName || 'U').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={styles.userName}>
                        {user.role === 'dealer'
                          ? user.dealershipName || user.fullName
                          : user.fullName}
                      </Text>
                      <View style={styles.badgeRow}>
                        <RoleBadge role={user.role} />
                        {code ? (
                          <View style={styles.codeBadge}>
                            <Hash size={11} color={EVColors.electricDark} />
                            <Text style={styles.idText}>{code}</Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  </View>

                  <View style={styles.detailsGrid}>
                    {user.role === 'dealer' ? (
                      <View style={styles.metaRow}>
                        <Store size={14} color={EVColors.textMuted} />
                        <Text style={styles.metaText}>
                          Manager: {user.fullName}
                          {user.dealershipName ? ` • ${user.dealershipName}` : ''}
                        </Text>
                      </View>
                    ) : null}
                    <View style={styles.metaRow}>
                      <Mail size={14} color={EVColors.textMuted} />
                      <Text style={styles.metaText}>{user.email}</Text>
                    </View>
                    <View style={styles.metaRow}>
                      <Phone size={14} color={EVColors.textMuted} />
                      <Text style={styles.metaText}>{user.phone || 'Not provided'}</Text>
                    </View>
                    <View style={styles.metaRow}>
                      <MapPin size={14} color={EVColors.textMuted} />
                      <Text style={styles.metaText}>{user.city || 'Not specified'}</Text>
                    </View>
                  </View>
                </View>
              );
            })}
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: EVRadius.md,
    backgroundColor: EVColors.electric,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: EVColors.navy,
  },
  pageSubtitle: {
    fontSize: 13,
    color: EVColors.textMuted,
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: EVRadius.md,
    backgroundColor: EVColors.dangerSoft,
    borderWidth: 1,
    borderColor: EVColors.dangerBorder,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '600',
    color: EVColors.danger,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: EVColors.electricSoft,
    borderColor: EVColors.electricBorder,
    borderWidth: 1,
    borderRadius: EVRadius.md,
    padding: 12,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    color: EVColors.navy,
    lineHeight: 18,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: EVColors.surface,
    borderWidth: 1,
    borderColor: EVColors.border,
    borderRadius: EVRadius.md,
    paddingHorizontal: 14,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: EVColors.textPrimary,
    paddingVertical: 8,
  },
  tabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: EVRadius.full,
    backgroundColor: EVColors.surface,
    borderWidth: 1,
    borderColor: EVColors.border,
  },
  tabActive: {
    backgroundColor: EVColors.navy,
    borderColor: EVColors.navy,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: EVColors.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  list: {
    gap: 10,
  },
  card: {
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.lg,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 16,
    gap: 10,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: EVColors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
    color: EVColors.navy,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  codeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: EVColors.electricSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: EVRadius.sm,
  },
  idText: {
    fontSize: 12,
    fontWeight: '700',
    color: EVColors.electricDark,
  },
  detailsGrid: {
    gap: 6,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: EVColors.border,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    fontSize: 13,
    color: EVColors.textSecondary,
  },
});
