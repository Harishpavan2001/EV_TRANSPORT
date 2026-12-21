import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { EVColors } from '@/constants/evTheme';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types/models';

SplashScreen.preventAutoHideAsync().catch(() => {});

const ROLE_HOME: Record<UserRole, Href> = {
  customer: '/(customer)' as Href,
  dealer: '/(dealer)' as Href,
  company: '/(company)' as Href,
};

function RouteGuard() {
  const { profile, initializing } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (initializing) return;

    SplashScreen.hideAsync().catch(() => {});

    const rootSegment = segments[0] as string | undefined;
    const inAuthGroup = rootSegment === '(auth)';
    const inCustomerGroup = rootSegment === '(customer)';
    const inDealerGroup = rootSegment === '(dealer)';
    const inCompanyGroup = rootSegment === '(company)';

    if (!profile || !(profile.role in ROLE_HOME)) {
      if (inCustomerGroup || inDealerGroup || inCompanyGroup || !rootSegment) {
        router.replace('/(auth)/login' as Href);
      }
      return;
    }

    const expectedGroup = `(${profile.role})`;
    const inWrongGroup =
      inAuthGroup ||
      (inCustomerGroup && expectedGroup !== '(customer)') ||
      (inDealerGroup && expectedGroup !== '(dealer)') ||
      (inCompanyGroup && expectedGroup !== '(company)') ||
      !rootSegment;

    if (inWrongGroup) {
      router.replace(ROLE_HOME[profile.role]);
    }
  }, [profile, initializing, segments, router]);

  if (initializing) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={EVColors.electric} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(customer)" />
      <Stack.Screen name="(dealer)" />
      <Stack.Screen name="(company)" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <RouteGuard />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: EVColors.background,
  },
});
