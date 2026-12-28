import type { IconName } from '@/components/ui/Icon';

export interface LinkItem {
  to: string;
  label: string;
}

export interface MainNavItem extends LinkItem {
  /** Opens the categories panel on wide screens instead of following the link */
  opensCategories?: boolean;
}

export interface SidebarItem extends LinkItem {
  icon: IconName;
  /** Match the route exactly, for index pages such as /dashboard */
  end?: boolean;
}

export interface FooterColumn {
  title: string;
  links: LinkItem[];
}

export interface ListingDraft {
  name: string;
  price: string;
  condition: 'NEW' | 'USED';
}

/** The signed-in user, as the layouts need it. Extend this when auth is built. */
export interface SessionUser {
  name: string;
}
