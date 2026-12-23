import type { FooterColumn, MainNavItem, SidebarItem } from '@/types';

// Navigation is data, so pages and roles can change it without touching components.

export const mainNav: MainNavItem[] = [
  { to: '/shop', label: 'Shop parts' },
  { to: '/categories', label: 'Categories', opensCategories: true },
  { to: '/sell', label: 'Sell' },
];

export const sellerNav: SidebarItem[] = [
  { to: '/dashboard/listings/new', label: 'Create product', icon: 'box' },
  { to: '/dashboard', label: 'Overview', icon: 'grid', end: true },
  { to: '/dashboard/listings', label: 'My listings', icon: 'box' },
  { to: '/dashboard/orders', label: 'Orders', icon: 'receipt' },
  { to: '/dashboard/messages', label: 'Messages', icon: 'chat' },
  { to: '/dashboard/settings', label: 'Settings', icon: 'settings' },
];

export const adminNav: SidebarItem[] = [
  { to: '/admin/car-models', label: 'Vehicle models', icon: 'grid' },
  { to: '/admin/car-makes', label: 'Manufacturers', icon: 'grid' },
  { to: '/admin/sellers', label: 'Seller applications', icon: 'grid' },
  { to: '/admin', label: 'Overview', icon: 'grid', end: true },
  { to: '/admin/products', label: 'Products', icon: 'box' },
  { to: '/admin/categories', label: 'Categories', icon: 'tag' },
  { to: '/admin/orders', label: 'Orders', icon: 'receipt' },
  { to: '/admin/users', label: 'Users', icon: 'users' },
];

export const footerColumns: FooterColumn[] = [
  {
    title: 'Shop',
    links: [
      { to: '/shop', label: 'All parts' },
      { to: '/categories', label: 'Categories' },
      { to: '/shop?condition=used', label: 'Used parts' },
    ],
  },
  {
    title: 'Sell',
    links: [
      { to: '/sell', label: 'Start selling' },
    ],
  },
  {
    title: 'Support',
    links: [
      { to: '/help', label: 'Help centre' },
      { to: '/returns', label: 'Returns' },
      { to: '/contact', label: 'Contact us' },
    ],
  },
];
