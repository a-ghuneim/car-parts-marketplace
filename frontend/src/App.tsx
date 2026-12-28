import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import MarketplaceLayout from '@/layouts/MarketplaceLayout';
import AdminOrderDetail from '@/pages/AdminOrderDetail';
import AdminOrders from '@/pages/AdminOrders';
import AdminProducts from '@/pages/AdminProducts';
import AdminSellers from '@/pages/AdminSellers';
import AdminUsers from '@/pages/AdminUsers';
import Cart from '@/pages/Cart';
import Categories from '@/pages/Categories';
import Checkout from '@/pages/Checkout';
import CreateProduct from '@/pages/CreateProduct';
import Contact from '@/pages/Contact';
import HelpCentre from '@/pages/HelpCentre';
import Login from '@/pages/Login';
import NotFound from '@/pages/NotFound';
import OrderDetail from '@/pages/OrderDetail';
import Orders from '@/pages/Orders';
import Profile from '@/pages/Profile';
import ProductDetails from '@/pages/ProductDetails';
import ReferenceManager from '@/pages/ReferenceManager';
import Register from '@/pages/Register';
import Returns from '@/pages/Returns';
import SellerOrderDetail from '@/pages/SellerOrderDetail';
import SellerOrders from '@/pages/SellerOrders';
import SellerProducts from '@/pages/SellerProducts';
import Shop from '@/pages/Shop';
import Store from '@/pages/Store';

// Bigger pages download only when someone opens them
const Home = lazy(() => import('@/pages/home/Home'));
const Styleguide = lazy(() => import('@/pages/styleguide/Styleguide'));
const ProtectedLayout = lazy(() => import('@/layouts/ProtectedLayout'));
const Overview = lazy(() => import('@/pages/dashboard/Overview'));

export default function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <Routes>
          {/* Public marketplace */}
          <Route element={<MarketplaceLayout />}>
            <Route index element={<Home />} />
            <Route path="shop" element={<Shop />} />
            <Route path="products/:id" element={<ProductDetails />} />
            <Route path="categories" element={<Categories />} />
            <Route path="cart" element={<Cart />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="sell" element={<Store />} />
            <Route path="profile" element={<Profile />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="help" element={<HelpCentre />} />
            <Route path="returns" element={<Returns />} />
            <Route path="contact" element={<Contact />} />
            <Route path="styleguide" element={<Styleguide />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Seller dashboard */}
          <Route path="dashboard" element={<ProtectedLayout />}>
            <Route index element={<Overview role="seller" />} />
            <Route path="listings" element={<SellerProducts />} />
            <Route path="listings/new" element={<CreateProduct />} />
            <Route path="listings/:id" element={<CreateProduct />} />
            <Route path="orders" element={<SellerOrders />} />
            <Route path="orders/:id" element={<SellerOrderDetail />} />
            <Route path="settings" element={<Store dashboard />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Admin dashboard */}
          <Route path="admin" element={<ProtectedLayout admin />}>
            <Route index element={<Overview role="admin" />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="categories" element={<ReferenceManager />} />
            <Route
              path="car-models"
              element={<ReferenceManager key="models" title="Vehicle models" path="/admin/car-models" description={false} />}
            />
            <Route
              path="car-makes"
              element={<ReferenceManager key="makes" title="Manufacturers" path="/admin/car-makes" description={false} />}
            />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="orders/:id" element={<AdminOrderDetail />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="sellers" element={<AdminSellers />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </MotionConfig>
    </LazyMotion>
  );
}
