import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import useAuthStore from './store/authStore'
import useCartStore from './store/cartStore'

import Layout from './components/layout/Layout'
import HomePage from './pages/catalog/HomePage'
import CatalogPage from './pages/catalog/CatalogPage'
import ProductPage from './pages/catalog/ProductPage'
import TypePage from './pages/catalog/TypePage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import CartPage from './pages/cart/CartPage'
import CheckoutPage from './pages/checkout/CheckoutPage'
import DashboardPage from './pages/dashboard/DashboardPage'
import PurchasesPage from './pages/dashboard/PurchasesPage'
import VendorProductsPage from './pages/vendor/VendorProductsPage'
import VendorSalesPage from './pages/vendor/VendorSalesPage'
import VendorStorePage from './pages/vendor/VendorStorePage'
import VendorPayoutsPage from './pages/vendor/VendorPayoutsPage'
import VendorPublicPage from './pages/catalog/VendorPublicPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import AdminOrdersPage from './pages/admin/AdminOrdersPage'
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage'
import AdminPayoutsPage from './pages/admin/AdminPayoutsPage'

function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, user } = useAuthStore()
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />
  }
  if (roles && !roles.includes(user?.role)) {
    return <Navigate to="/" replace />
  }
  return children
}

export default function App() {
  const fetchMe = useAuthStore((s) => s.fetchMe)
  const fetchCart = useCartStore((s) => s.fetchCart)
  const token = useAuthStore((s) => s.token)

  useEffect(() => {
    if (token) fetchMe()
    fetchCart()
  }, [])

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/catalog/:id" element={<ProductPage />} />
        <Route path="/type/:type" element={<TypePage />} />
        <Route path="/stores/:slug" element={<VendorPublicPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route path="/checkout" element={
          <ProtectedRoute><CheckoutPage /></ProtectedRoute>
        } />
        <Route path="/my-account" element={
          <ProtectedRoute><DashboardPage /></ProtectedRoute>
        } />
        <Route path="/my-account/purchases" element={
          <ProtectedRoute><PurchasesPage /></ProtectedRoute>
        } />

        <Route path="/vendor/products" element={
          <ProtectedRoute roles={['VENDOR', 'ADMIN']}><VendorProductsPage /></ProtectedRoute>
        } />
        <Route path="/vendor/sales" element={
          <ProtectedRoute roles={['VENDOR', 'ADMIN']}><VendorSalesPage /></ProtectedRoute>
        } />
        <Route path="/vendor/store" element={
          <ProtectedRoute roles={['VENDOR', 'ADMIN']}><VendorStorePage /></ProtectedRoute>
        } />
        <Route path="/vendor/payouts" element={
          <ProtectedRoute roles={['VENDOR', 'ADMIN']}><VendorPayoutsPage /></ProtectedRoute>
        } />

        <Route path="/admin" element={
          <ProtectedRoute roles={['ADMIN']}><AdminDashboardPage /></ProtectedRoute>
        } />
        <Route path="/admin/users" element={
          <ProtectedRoute roles={['ADMIN']}><AdminUsersPage /></ProtectedRoute>
        } />
        <Route path="/admin/orders" element={
          <ProtectedRoute roles={['ADMIN']}><AdminOrdersPage /></ProtectedRoute>
        } />
        <Route path="/admin/categories" element={
          <ProtectedRoute roles={['ADMIN']}><AdminCategoriesPage /></ProtectedRoute>
        } />
        <Route path="/admin/payouts" element={
          <ProtectedRoute roles={['ADMIN']}><AdminPayoutsPage /></ProtectedRoute>
        } />
      </Route>
    </Routes>
  )
}
