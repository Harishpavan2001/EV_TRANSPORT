import React from 'react';
import { Slot, type Href } from 'expo-router';
import {
  Car,
  ClipboardList,
  LayoutDashboard,
  PlusCircle,
  User,
} from 'lucide-react-native';

import { ResponsiveShell, type NavItem } from '@/components/ev/ResponsiveShell';

const CUSTOMER_NAV: NavItem[] = [
  {
    label: 'Dashboard',
    shortLabel: 'Home',
    href: '/(customer)' as Href,
    matchPath: 'index',
    icon: (color, size) => <LayoutDashboard size={size} color={color} />,
  },
  {
    label: 'My Vehicles',
    shortLabel: 'Vehicles',
    href: '/(customer)/vehicles' as Href,
    matchPath: '/vehicles',
    icon: (color, size) => <Car size={size} color={color} />,
  },
  {
    label: 'Raise Complaint',
    shortLabel: 'Raise',
    href: '/(customer)/new-complaint' as Href,
    matchPath: '/new-complaint',
    icon: (color, size) => <PlusCircle size={size} color={color} />,
  },
  {
    label: 'My Complaints',
    shortLabel: 'Tickets',
    href: '/(customer)/complaints' as Href,
    matchPath: '/complaints',
    icon: (color, size) => <ClipboardList size={size} color={color} />,
  },
  {
    label: 'Profile',
    shortLabel: 'Profile',
    href: '/(customer)/profile' as Href,
    matchPath: '/profile',
    icon: (color, size) => <User size={size} color={color} />,
  },
];

export default function CustomerLayout() {
  return (
    <ResponsiveShell role="customer" navItems={CUSTOMER_NAV}>
      <Slot />
    </ResponsiveShell>
  );
}
