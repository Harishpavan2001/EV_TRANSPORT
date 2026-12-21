import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';

import { EVColors } from '@/constants/evTheme';

interface EVLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  dark?: boolean;
}

export function EVLogo({
  size = 'md',
  showTagline = false,
  dark = true,
}: EVLogoProps) {
  const scale = size === 'lg' ? 1.25 : size === 'sm' ? 0.78 : 1;
  const arcWidth = Math.round(168 * scale);
  const arcHeight = Math.round(28 * scale);
  const fontSize = Math.round(30 * scale);

  return (
    <View style={styles.container}>
      <Svg width={arcWidth} height={arcHeight} viewBox="0 0 180 30">
        <Defs>
          <SvgGradient id="evArc" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={EVColors.cyanGlow} stopOpacity="0.2" />
            <Stop offset="35%" stopColor={EVColors.electricBright} stopOpacity="1" />
            <Stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <Stop offset="100%" stopColor={EVColors.electric} stopOpacity="0.2" />
          </SvgGradient>
        </Defs>
        {/* Sleek aerodynamic EV roofline silhouette */}
        <Path
          d="M 8 24 C 34 22, 54 6, 86 5 C 118 4, 140 16, 172 22"
          stroke="url(#evArc)"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M 52 17 C 70 11, 102 10, 128 16"
          stroke={EVColors.cyanGlow}
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
          opacity={0.75}
        />
      </Svg>

      <View style={styles.wordmarkRow}>
        <Text
          style={[
            styles.evText,
            { fontSize },
            !dark && { color: EVColors.electric },
          ]}>
          EV
        </Text>
        <Text
          style={[
            styles.dashText,
            { fontSize },
            !dark && { color: EVColors.navy },
          ]}>
          -
        </Text>
        <Text
          style={[
            styles.careText,
            { fontSize },
            !dark && { color: EVColors.navy },
          ]}>
          CARE
        </Text>
      </View>

      {showTagline ? (
        <View style={styles.taglineRow}>
          <View style={styles.taglineLine} />
          <Text
            style={[
              styles.tagline,
              !dark && { color: EVColors.textMuted },
            ]}>
            Drive Green, Stay Connected.
          </Text>
          <View style={styles.taglineLine} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: -6,
  },
  evText: {
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#38B6FF',
    letterSpacing: 1,
  },
  dashText: {
    fontWeight: '800',
    fontStyle: 'italic',
    color: '#93C5FD',
    marginHorizontal: 1,
  },
  careText: {
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#FFFFFF',
    letterSpacing: 1.2,
  },
  taglineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  taglineLine: {
    width: 18,
    height: 1,
    backgroundColor: 'rgba(56, 182, 255, 0.5)',
  },
  tagline: {
    fontSize: 11,
    fontWeight: '600',
    color: '#CBD5E1',
    letterSpacing: 0.4,
  },
});
