import { Platform, type ViewStyle } from 'react-native';

import type { ComplaintPriority, ComplaintStatus, UserRole } from '@/types/models';

export const EVColors = {
  // Brand Palette (Matches EV-CARE Reference Image)
  navyDeep: '#051226',
  navy: '#081B38',
  navyLight: '#0E2A54',
  navySoft: '#163A6E',
  navyMuted: '#2C528A',

  electric: '#0066FF',
  electricBright: '#0095FF',
  electricDark: '#0050CC',
  electricLight: '#38B6FF',
  electricSoft: '#EBF4FF',
  electricBorder: '#BFDBFE',
  cyanGlow: '#00D2FF',

  // Neutrals
  background: '#EFF4FB',
  surface: '#FFFFFF',
  surfaceMuted: '#F5F8FD',
  border: '#E1E9F4',
  borderStrong: '#C6D4E8',

  textPrimary: '#0A192F',
  textSecondary: '#475569',
  textMuted: '#64748B',
  textOnDark: '#FFFFFF',
  textOnDarkMuted: '#CBD5E1',

  // Semantic
  success: '#059669',
  successSoft: '#E8FBF2',
  successBorder: '#A7F3D0',
  warning: '#D97706',
  warningSoft: '#FFF6E5',
  warningBorder: '#FDE68A',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  dangerBorder: '#FECACA',
  info: '#0284C7',
  infoSoft: '#E6F5FE',
  infoBorder: '#BAE6FD',
  purple: '#7C3AED',
  purpleSoft: '#F3EEFF',
  purpleBorder: '#DDD6FE',
} as const;

export const EVGradients = {
  header: ['#061630', '#0A2857', '#0D3B82'] as const,
  loginBg: ['#041022', '#071F45', '#0B3573'] as const,
  primaryBtn: ['#0088FF', '#005EFF'] as const,
  heroOverlay: ['rgba(5, 18, 38, 0.92)', 'rgba(8, 27, 56, 0.72)', 'rgba(8, 27, 56, 0.12)'] as const,
  heroOverlayBottom: ['rgba(5, 18, 38, 0.10)', 'rgba(5, 18, 38, 0.88)'] as const,
  cardAccent: ['#EBF4FF', '#FFFFFF'] as const,
};

export const StatusStyles: Record<
  ComplaintStatus,
  { bg: string; text: string; border: string; dot: string }
> = {
  New: {
    bg: '#FFF4E5',
    text: '#C25900',
    border: '#FFD8A8',
    dot: '#F97316',
  },
  'In Review': {
    bg: '#FFF8E1',
    text: '#B45309',
    border: '#FDE68A',
    dot: '#EAB308',
  },
  'In Progress': {
    bg: '#E6F4FF',
    text: '#0062CC',
    border: '#B8DCFF',
    dot: '#0080FF',
  },
  Resolved: {
    bg: '#E6F9F0',
    text: '#047857',
    border: '#A7F3D0',
    dot: '#10B981',
  },
  Closed: {
    bg: '#F1F5F9',
    text: '#475569',
    border: '#CBD5E1',
    dot: '#64748B',
  },
};

export const PriorityStyles: Record<
  ComplaintPriority,
  { bg: string; text: string; border: string }
> = {
  Low: { bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' },
  Medium: { bg: '#EBF4FF', text: '#0062CC', border: '#BFDBFE' },
  High: { bg: '#FFF4E5', text: '#C2410C', border: '#FED7AA' },
  Critical: { bg: '#FEF2F2', text: '#B91C1C', border: '#FECACA' },
};

export const RoleMeta: Record<
  UserRole,
  { label: string; shortLabel: string; description: string; accent: string; softBg: string }
> = {
  customer: {
    label: 'Customer',
    shortLabel: 'Customer',
    description: 'Raise complaints, track EV repairs & view service responses',
    accent: '#0066FF',
    softBg: '#EBF4FF',
  },
  dealer: {
    label: 'Dealer',
    shortLabel: 'Dealer',
    description: 'Manage assigned customer cases & escalate issues to company',
    accent: '#0284C7',
    softBg: '#E0F2FE',
  },
  company: {
    label: 'Company Admin',
    shortLabel: 'Company Admin',
    description: 'Oversee all customer & dealer complaints across the network',
    accent: '#081B38',
    softBg: '#E2E8F0',
  },
};

export const EVRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  full: 999,
} as const;

export const EVShadow = {
  card: Platform.select<ViewStyle>({
    web: {
      boxShadow: '0 4px 16px rgba(6, 22, 48, 0.06)',
    } as ViewStyle,
    default: {
      shadowColor: '#061630',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.07,
      shadowRadius: 10,
      elevation: 3,
    },
  }),
  raised: Platform.select<ViewStyle>({
    web: {
      boxShadow: '0 12px 32px rgba(6, 22, 48, 0.14)',
    } as ViewStyle,
    default: {
      shadowColor: '#061630',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.14,
      shadowRadius: 14,
      elevation: 6,
    },
  }),
  glow: Platform.select<ViewStyle>({
    web: {
      boxShadow: '0 6px 20px rgba(0, 102, 255, 0.30)',
    } as ViewStyle,
    default: {
      shadowColor: '#0066FF',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.28,
      shadowRadius: 10,
      elevation: 4,
    },
  }),
};

export const DESKTOP_BREAKPOINT = 900;
