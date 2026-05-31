import { Link } from 'react-router-dom'
import { useState } from 'react'
import { ShoppingCart, Menu, X, User, LogOut, Package, Store, LayoutDashboard } from 'lucide-react'
import useAuthStore from '../../store/authStore'
import useCartStore from '../../store/cartStore'
import NotificationBell from './NotificationBell'

export default function Navbar() {
  const { user, logout, isAuthenticated, isAdmin, isVendor } = useAuthStore()
  const count = useCartStore((s) => s.count)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)

  return (
    <nav className="bg-white shadow-sm border-b sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="text-xl font-bold text-indigo-600">
              DigitalMarket
            </Link>
            <div className="hidden md:flex ml-10 space-x-6">
              <Link to="/catalog" className="text-gray-600 hover:text-indigo-600">Catalog</Link>
              {isAdmin() && (
                <Link to="/admin" className="text-gray-600 hover:text-indigo-600">Admin</Link>
              )}
              {isVendor() && (
                <Link to="/vendor/products" className="text-gray-600 hover:text-indigo-600">Vendor</Link>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <Link to="/cart" className="relative p-2 text-gray-600 hover:text-indigo-600">
              <ShoppingCart className="w-6 h-6" />
              {count > 0 && (
                <span className="absolute -top-1 -right-1 bg-indigo-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {count}
                </span>
              )}
            </Link>

            {isAuthenticated() ? (
              <>
              <NotificationBell />
              <div className="relative">
                <button onClick={() => setDropdownOpen(!dropdownOpen)} className="flex items-center space-x-2 p-2 text-gray-600 hover:text-indigo-600">
                  <User className="w-5 h-5" />
                  <span className="hidden sm:block">{user?.name}</span>
                </button>
                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border py-1 z-50">
                    <Link to="/my-account" className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setDropdownOpen(false)}>
                      <Package className="w-4 h-4 mr-2" /> My Purchases
                    </Link>
                    {isVendor() && (
                      <Link to="/vendor/products" className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setDropdownOpen(false)}>
                        <Store className="w-4 h-4 mr-2" /> My Store
                      </Link>
                    )}
                    {isAdmin() && (
                      <Link to="/admin" className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setDropdownOpen(false)}>
                        <LayoutDashboard className="w-4 h-4 mr-2" /> Dashboard
                      </Link>
                    )}
                    <hr className="my-1" />
                    <button onClick={logout} className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50">
                      <LogOut className="w-4 h-4 mr-2" /> Logout
                    </button>
                  </div>
                )}
              </div>
              </>
            ) : (
              <Link to="/login" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700">
                Sign In
              </Link>
            )}

            <button className="md:hidden p-2" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle mobile menu">
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden pb-4 space-y-2">
            <Link to="/catalog" className="block px-3 py-2 text-gray-600 hover:bg-gray-50 rounded" onClick={() => setMobileOpen(false)}>Catalog</Link>
            {isAuthenticated() && (
              <Link to="/my-account" className="block px-3 py-2 text-gray-600 hover:bg-gray-50 rounded" onClick={() => setMobileOpen(false)}>My Purchases</Link>
            )}
            {isVendor() && (
              <Link to="/vendor/products" className="block px-3 py-2 text-gray-600 hover:bg-gray-50 rounded" onClick={() => setMobileOpen(false)}>Vendor Panel</Link>
            )}
            {isAdmin() && (
              <Link to="/admin" className="block px-3 py-2 text-gray-600 hover:bg-gray-50 rounded" onClick={() => setMobileOpen(false)}>Admin Panel</Link>
            )}
          </div>
        )}
      </div>
    </nav>
  )
}
