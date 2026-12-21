import { Platform, type ViewStyle } from 'react-native';

import type { ComplaintPriority, ComplaintStatus, UserRole } from '@/types/models';

export const EVColors = {
  // Brand Palette (Automotive SaaS)
  navy: '#0B1F3A',
  navyLight: '#132D52',
  navySoft: '#1E3A5F',
  navyMuted: '#334E6F',

  electric: '#0077FF',
  electricDark: '#005FCC',
  electricLight: '#3898FF',
  electricSoft: '#EBF4FF',
  electricBorder: '#BFDBFE',

  // Neutrals
  background: '#F4F6FA',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',

  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  textOnDark: '#FFFFFF',
  textOnDarkMuted: '#CBD5E1',

  // Semantic
  success: '#059669',
  successSoft: '#ECFDF5',
  successBorder: '#A7F3D0',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  warningBorder: '#FDE68A',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  dangerBorder: '#FECACA',
  info: '#0284C7',
  infoSoft: '#F0F9FF',
  infoBorder: '#BAE6FD',
} as const;

export const StatusStyles: Record<
  ComplaintStatus,
  { bg: string; text: string; border: string; dot: string }
> = {
  New: {
    bg: '#EFF6FF',
    text: '#1D4ED8',
    border: '#BFDBFE',
    dot: '#2563EB',
  },
  'In Review': {
    bg: '#FFFBEB',
    text: '#B45309',
    border: '#FDE68A',
    dot: '#D97706',
  },
  'In Progress': {
    bg: '#ECFEFF',
    text: '#0369A1',
    border: '#A5F3FC',
    dot: '#0284C7',
  },
  Resolved: {
    bg: '#ECFDF5',
    text: '#047857',
    border: '#A7F3D0',
    dot: '#059669',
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
  Medium: { bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  High: { bg: '#FFF7ED', text: '#C2410C', border: '#FED7AA' },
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
    accent: '#0077FF',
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
    accent: '#0B1F3A',
    softBg: '#E2E8F0',
  },
};

export const EVRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

export const EVShadow = {
  card: Platform.select<ViewStyle>({
    web: {
      boxShadow: '0 2px 12px rgba(11, 31, 58, 0.06)',
    } as ViewStyle,
    default: {
      shadowColor: '#0B1F3A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
  }),
  raised: Platform.select<ViewStyle>({
    web: {
      boxShadow: '0 8px 24px rgba(11, 31, 58, 0.10)',
    } as ViewStyle,
    default: {
      shadowColor: '#0B1F3A',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 4,
    },
  }),
};

export const DESKTOP_BREAKPOINT = 900;
