import { AnimatePresence, m, useMotionValueEvent, useScroll } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Button, Icon } from '@/components/ui';
import { accountNav, mainNav } from '@/config/navigation';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useModalFocus } from '@/hooks/useModalFocus';
import { cx } from '@/lib/cx';
import { springPanel } from '@/lib/motion';
import { dashboardPath, useSession } from '@/context/Session';
import Brand from './Brand';
import CategoryMenu from './CategoryMenu';
import LogoutButton from './LogoutButton';
import MobileMenu from './MobileMenu';
import NutRail from './NutRail';
import SearchForm from './SearchForm';
import './navbar.css';

/** Above this width the links sit in the bar. Below it they move into the menu. */
const WIDE_NAV = '(min-width: 1180px)';

interface NavbarProps {
  /** Signed-in user, or null to show the log in links */
  cartCount?: number;
}

export default function Navbar({ cartCount = 0 }: NavbarProps) {
  const { state } = useSession();
  const user = state.data?.user;
  const dashboard = dashboardPath(state.data);
  const accountLinks = user
    ? accountNav.filter((link) => !link.customerOnly || user.role === 'CUSTOMER')
    : [];
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tuckedAway, setTuckedAway] = useState(false);
  const { pathname, search } = useLocation();

  const headerRef = useRef<HTMLElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  const wide = useMediaQuery(WIDE_NAV);
  const showMenu = menuOpen && !wide;
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useModalFocus(headerRef, showMenu, closeMenu);

  // Any navigation closes whatever is open
  useEffect(() => {
    setCategoriesOpen(false);
    setMenuOpen(false);
  }, [pathname, search]);

  // Close the categories panel on Esc or a click elsewhere
  useEffect(() => {
    if (!categoriesOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setCategoriesOpen(false);
    const onPointer = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setCategoriesOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [categoriesOpen]);

  // Slide out of the way when reading down, come back on the way up
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (y) => {
    const goingDown = y > (scrollY.getPrevious() ?? 0);
    const inUse = Boolean(headerRef.current?.querySelector(':focus-visible'));
    setTuckedAway(goingDown && y > 320 && !inUse && !categoriesOpen && !showMenu);
  });

  return (
    <m.header
      ref={headerRef}
      className="navbar on-brand"
      initial={false}
      animate={{ y: tuckedAway ? '-110%' : '0%' }}
      transition={springPanel}
    >
      <div className="navbar__inner" ref={innerRef}>
        <Brand />
        <SearchForm />

        <nav className="navbar__links" aria-label="Main">
          {mainNav.map((item) =>
            item.opensCategories ? (
              <button
                key={item.to}
                type="button"
                className="navbar__link"
                data-rail
                aria-expanded={categoriesOpen}
                aria-controls="category-menu"
                onClick={() => setCategoriesOpen((open) => !open)}
              >
                {item.label}
                <Icon name="chevronDown" size={16} className="navbar__chevron" />
              </button>
            ) : (
              <NavLink key={item.to} to={item.to} className="navbar__link" data-rail>{item.label}</NavLink>
            ),
          )}
        </nav>

        <div className="navbar__account">
          {user ? (
            <>
              {dashboard && (
                <Link to={dashboard} className="navbar__link" data-rail>
                  <Icon name="user" size={18} /> {user.name}
                </Link>
              )}
              {accountLinks.map((link) => (
                <NavLink key={link.to} to={link.to} className="navbar__link" data-rail>{link.label}</NavLink>
              ))}
              <LogoutButton variant="dark" size="sm" />
            </>
          ) : (
            <>
              <NavLink to="/login" className="navbar__link" data-rail>Log in</NavLink>
              <Button as={Link} to="/register" variant="dark" size="sm">Create account</Button>
            </>
          )}
        </div>

        <NavLink to="/cart" className="navbar__cart" aria-label={`Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`} data-rail>
          <Icon name="cart" size={24} />
          {cartCount > 0 && <span key={cartCount} className="navbar__badge">{cartCount > 99 ? '99+' : cartCount}</span>}
        </NavLink>

        <button
          type="button"
          className={cx('navbar__toggle', showMenu && 'is-open')}
          aria-expanded={showMenu}
          aria-controls="mobile-menu"
          aria-label={showMenu ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span /><span /><span />
        </button>

        <NutRail containerRef={innerRef} />
      </div>

      <AnimatePresence>{categoriesOpen && <CategoryMenu key="categories" />}</AnimatePresence>
      <AnimatePresence>
        {showMenu && <MobileMenu key="menu" accountLinks={accountLinks} onNavigate={closeMenu} />}
      </AnimatePresence>
    </m.header>
  );
}
