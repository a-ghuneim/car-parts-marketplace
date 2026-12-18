import { useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Icon, IconButton } from '@/components/ui';
import { useModalFocus } from '@/hooks/useModalFocus';
import { cx } from '@/lib/cx';
import type { SidebarItem } from '@/types';
import Brand from './Brand';
import NutRail from './NutRail';

interface SidebarProps {
  items: SidebarItem[];
  heading: string;
  /** Phone and tablet drawer */
  open: boolean;
  onClose: () => void;
  /** Desktop icon-only mode */
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

/** Dashboard navigation. A fixed column on desktop that can shrink to icons, a slide-in drawer below 1024px. */
export default function Sidebar({ items, heading, open, onClose, collapsed, onToggleCollapsed }: SidebarProps) {
  const asideRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  useModalFocus(asideRef, open, onClose);

  return (
    <>
      <div className={cx('sidebar-overlay', open && 'is-open')} onClick={onClose} aria-hidden="true" />
      <aside id="dashboard-sidebar" ref={asideRef} className={cx('sidebar on-ink', open && 'is-open')} aria-label={heading}>
        <div className="sidebar__head">
          <Brand onClick={onClose} />
          <IconButton className="sidebar__close" icon="close" label="Close menu" onClick={onClose} />
        </div>

        <nav ref={navRef} className="sidebar__nav" aria-label={heading}>
          <NutRail containerRef={navRef} orientation="vertical" />
          <ul>
            {items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className="sidebar__link"
                  data-rail
                  data-tip={item.label}
                  onClick={onClose}
                >
                  <Icon name={item.icon} size={22} />
                  <span className="sidebar__label">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar__foot">
          <Link to="/" className="sidebar__link" data-tip="Back to marketplace" onClick={onClose}>
            <Icon name="store" size={22} />
            <span className="sidebar__label">Back to marketplace</span>
          </Link>
          <button
            type="button"
            className="sidebar__link sidebar__collapse"
            data-tip="Expand sidebar"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={onToggleCollapsed}
          >
            <Icon name="collapse" size={22} />
            <span className="sidebar__label">Collapse sidebar</span>
          </button>
        </div>
      </aside>
    </>
  );
}
