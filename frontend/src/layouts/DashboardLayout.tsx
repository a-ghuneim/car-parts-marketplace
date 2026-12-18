import { useCallback, useState } from 'react';
import { Outlet } from 'react-router-dom';
import PageTransition from '@/components/layout/PageTransition';
import Sidebar from '@/components/layout/Sidebar';
import { Button, IconButton } from '@/components/ui';
import { useSession } from '@/context/Session';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useStoredFlag } from '@/hooks/useStoredFlag';
import { cx } from '@/lib/cx';
import type { SessionUser, SidebarItem } from '@/types';
import './layouts.css';

interface DashboardLayoutProps {
  navItems: SidebarItem[];
  heading: string;
  user?: SessionUser;
}

/** Seller and admin dashboards: sidebar, top bar and content area. */
export default function DashboardLayout({ navItems, heading, user = { name: 'Guest' } }: DashboardLayoutProps) {
  const { logout } = useSession();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useStoredFlag('partline.sidebar-collapsed');
  const wide = useMediaQuery('(min-width: 1024px)'); // same breakpoint as layouts.css
  const showDrawer = drawerOpen && !wide;
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  return (
    <div className={cx('dash', collapsed && 'is-collapsed')}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Sidebar
        items={navItems}
        heading={heading}
        open={showDrawer}
        onClose={closeDrawer}
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed(!collapsed)}
      />

      <div className="dash__body">
        <header className="dash__topbar">
          <IconButton
            className="dash__menu"
            icon="menu"
            iconSize={24}
            label="Open menu"
            aria-expanded={showDrawer}
            aria-controls="dashboard-sidebar"
            onClick={() => setDrawerOpen(true)}
          />
          <p className="dash__title">{heading}</p>
          <span className="dash__user">
            <span className="dash__user-name">{user.name}</span>
            <span className="dash__avatar" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span>
          </span>
          <Button size="sm" onClick={logout}>Log out</Button>
        </header>

        <main id="main" className="dash__content" tabIndex={-1}>
          <PageTransition><Outlet /></PageTransition>
        </main>
      </div>
    </div>
  );
}
