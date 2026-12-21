import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect, type Href } from 'expo-router';

import { EVColors } from '@/constants/evTheme';
import { useAuth } from '@/context/AuthContext';

export default function IndexScreen() {
  const { profile, initializing } = useAuth();

  if (initializing) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={EVColors.electric} />
      </View>
    );
  }

  if (!profile) {
    return <Redirect href={'/(auth)/login' as Href} />;
  }

  if (profile.role === 'dealer') {
    return <Redirect href={'/(dealer)' as Href} />;
  }

  if (profile.role === 'company') {
    return <Redirect href={'/(company)' as Href} />;
  }

  return <Redirect href={'/(customer)' as Href} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: EVColors.background,
  },
});
