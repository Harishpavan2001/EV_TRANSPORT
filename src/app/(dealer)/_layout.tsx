import React from 'react';
import { Slot, type Href } from 'expo-router';
import {
  Building2,
  ClipboardList,
  LayoutDashboard,
  PlusCircle,
  User,
} from 'lucide-react-native';

import { ResponsiveShell, type NavItem } from '@/components/ev/ResponsiveShell';

const DEALER_NAV: NavItem[] = [
  {
    label: 'Dashboard',
    shortLabel: 'Home',
    href: '/(dealer)' as Href,
    matchPath: 'index',
    icon: (color, size) => <LayoutDashboard size={size} color={color} />,
  },
  {
    label: 'Customer Complaints',
    shortLabel: 'Cases',
    href: '/(dealer)/complaints' as Href,
    matchPath: '/complaints',
    icon: (color, size) => <ClipboardList size={size} color={color} />,
  },
  {
    label: 'Raise Company Complaint',
    shortLabel: 'Escalate',
    href: '/(dealer)/raise-company-complaint' as Href,
    matchPath: '/raise-company-complaint',
    icon: (color, size) => <PlusCircle size={size} color={color} />,
  },
  {
    label: 'My Company Complaints',
    shortLabel: 'Company',
    href: '/(dealer)/company-complaints' as Href,
    matchPath: '/company-complaints',
    icon: (color, size) => <Building2 size={size} color={color} />,
  },
  {
    label: 'Profile',
    shortLabel: 'Profile',
    href: '/(dealer)/profile' as Href,
    matchPath: '/profile',
    icon: (color, size) => <User size={size} color={color} />,
  },
];

export default function DealerLayout() {
  return (
    <ResponsiveShell role="dealer" navItems={DEALER_NAV}>
      <Slot />
    </ResponsiveShell>
  );
}
