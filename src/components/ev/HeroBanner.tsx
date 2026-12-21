import React from 'react';
import {
  ImageBackground,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { EVColors, EVGradients, EVRadius, EVShadow } from '@/constants/evTheme';

interface HeroBannerProps {
  title: string;
  subtitle?: string;
  badgeText?: string;
  image: ImageSourcePropType;
  height?: number;
  rightSlot?: React.ReactNode;
  style?: ViewStyle;
}

export function HeroBanner({
  title,
  subtitle,
  badgeText,
  image,
  height = 176,
  rightSlot,
  style,
}: HeroBannerProps) {
  return (
    <View style={[styles.outer, EVShadow.raised, { minHeight: height }, style]}>
      <ImageBackground
        source={image}
        resizeMode="cover"
        style={[styles.bg, { minHeight: height }]}>
        <LinearGradient
          colors={[...EVGradients.heroOverlay]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[styles.gradient, { minHeight: height }]}>
          <View style={styles.contentRow}>
            <View style={styles.textCol}>
              {badgeText ? (
                <View style={styles.badge}>
                  <View style={styles.badgeDot} />
                  <Text style={styles.badgeText}>{badgeText}</Text>
                </View>
              ) : null}
              <Text style={styles.title} numberOfLines={2}>
                {title}
              </Text>
              {subtitle ? (
                <Text style={styles.subtitle} numberOfLines={2}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
          </View>
        </LinearGradient>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderRadius: EVRadius.xl,
    overflow: 'hidden',
    backgroundColor: EVColors.navyDeep,
  },
  bg: {
    width: '100%',
    justifyContent: 'center',
  },
  gradient: {
    width: '100%',
    paddingHorizontal: 22,
    paddingVertical: 20,
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 14,
  },
  textCol: {
    flex: 1,
    minWidth: 190,
    gap: 6,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(0, 149, 255, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(56, 182, 255, 0.45)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: EVRadius.full,
    marginBottom: 2,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: EVColors.cyanGlow,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E0F2FE',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: '#E2E8F0',
    lineHeight: 19,
    maxWidth: 460,
  },
  rightSlot: {
    alignItems: 'flex-end',
  },
});
