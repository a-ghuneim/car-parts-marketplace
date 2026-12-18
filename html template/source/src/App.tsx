import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { adminNav, sellerNav } from '@/config/navigation';
import MarketplaceLayout from '@/layouts/MarketplaceLayout';
import NotFound from '@/pages/NotFound';
import Placeholder from '@/pages/Placeholder';

// Bigger pages download only when someone opens them
const Home = lazy(() => import('@/pages/home/Home'));
const Styleguide = lazy(() => import('@/pages/styleguide/Styleguide'));
const DashboardLayout = lazy(() => import('@/layouts/DashboardLayout'));
const Overview = lazy(() => import('@/pages/dashboard/Overview'));

export default function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <Routes>
          {/* Public marketplace */}
          <Route element={<MarketplaceLayout />}>
            <Route index element={<Home />} />
            <Route path="shop" element={<Placeholder title="Shop parts" />} />
            <Route path="categories" element={<Placeholder title="Categories" />} />
            <Route path="cart" element={<Placeholder title="Cart" />} />
            <Route path="sell" element={<Placeholder title="Sell your parts" />} />
            <Route path="login" element={<Placeholder title="Log in" />} />
            <Route path="register" element={<Placeholder title="Create account" />} />
            <Route path="help" element={<Placeholder title="Help centre" />} />
            <Route path="returns" element={<Placeholder title="Returns" />} />
            <Route path="contact" element={<Placeholder title="Contact us" />} />
            <Route path="styleguide" element={<Styleguide />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Seller dashboard */}
          <Route path="dashboard" element={<DashboardLayout navItems={sellerNav} heading="Seller dashboard" />}>
            <Route index element={<Overview role="seller" />} />
            <Route path="listings" element={<Placeholder title="My listings" />} />
            <Route path="orders" element={<Placeholder title="Orders" />} />
            <Route path="messages" element={<Placeholder title="Messages" />} />
            <Route path="settings" element={<Placeholder title="Settings" />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Admin dashboard */}
          <Route path="admin" element={<DashboardLayout navItems={adminNav} heading="Admin" />}>
            <Route index element={<Overview role="admin" />} />
            <Route path="products" element={<Placeholder title="Products" />} />
            <Route path="categories" element={<Placeholder title="Categories" />} />
            <Route path="orders" element={<Placeholder title="Orders" />} />
            <Route path="users" element={<Placeholder title="Users" />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </MotionConfig>
    </LazyMotion>
  );
}
