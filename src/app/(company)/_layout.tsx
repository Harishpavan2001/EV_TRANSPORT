import React from 'react';
import { Slot, type Href } from 'expo-router';
import {
  Building2,
  ClipboardList,
  LayoutDashboard,
  User,
  UserPlus,
  Users,
} from 'lucide-react-native';

import { ResponsiveShell, type NavItem } from '@/components/ev/ResponsiveShell';

const COMPANY_NAV: NavItem[] = [
  {
    label: 'Overview',
    shortLabel: 'Home',
    href: '/(company)' as Href,
    matchPath: 'index',
    icon: (color, size) => <LayoutDashboard size={size} color={color} />,
  },
  {
    label: 'Escalated Complaints',
    shortLabel: 'Escalated',
    href: '/(company)/customer-complaints' as Href,
    matchPath: '/customer-complaints',
    icon: (color, size) => <ClipboardList size={size} color={color} />,
  },
  {
    label: 'Dealer Complaints',
    shortLabel: 'Dealers',
    href: '/(company)/dealer-complaints' as Href,
    matchPath: '/dealer-complaints',
    icon: (color, size) => <Building2 size={size} color={color} />,
  },
  {
    label: 'Users Directory',
    shortLabel: 'Users',
    href: '/(company)/directory' as Href,
    matchPath: '/directory',
    icon: (color, size) => <Users size={size} color={color} />,
  },
  {
    label: 'Add Dealer',
    shortLabel: 'Add',
    href: '/(company)/add-dealer' as Href,
    matchPath: '/add-dealer',
    icon: (color, size) => <UserPlus size={size} color={color} />,
  },
  {
    label: 'Profile',
    shortLabel: 'Profile',
    href: '/(company)/profile' as Href,
    matchPath: '/profile',
    icon: (color, size) => <User size={size} color={color} />,
  },
];

export default function CompanyLayout() {
  return (
    <ResponsiveShell role="company" navItems={COMPANY_NAV}>
      <Slot />
    </ResponsiveShell>
  );
}
