import { Link } from 'react-router-dom'
import { ChevronRight, Home } from 'lucide-react'

export default function Breadcrumbs({ items = [] }) {
  if (items.length === 0) {
    const path = window.location.pathname
    const segments = path.split('/').filter(Boolean)
    if (segments.length === 0) return null

    const labels = {
      catalog: 'Catalog',
      cart: 'Cart',
      checkout: 'Checkout',
      login: 'Sign In',
      register: 'Create Account',
      'my-account': 'My Account',
      purchases: 'My Purchases',
      vendor: 'Vendor',
      products: 'Products',
      sales: 'Sales',
      store: 'Store Settings',
      payouts: 'Payouts',
      admin: 'Admin',
      users: 'Users',
      orders: 'Orders',
      categories: 'Categories',
    }

    items = segments.map((seg, i) => ({
      label: labels[seg] || seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, ' '),
      href: '/' + segments.slice(0, i + 1).join('/'),
    }))
  }

  return (
    <nav className="flex items-center gap-1 text-sm text-gray-500 mb-6" aria-label="Breadcrumb">
      <Link to="/" className="hover:text-indigo-600"><Home className="w-4 h-4" /></Link>
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1">
          <ChevronRight className="w-4 h-4" />
          {i === items.length - 1 ? (
            <span className="text-gray-900 font-medium">{item.label}</span>
          ) : (
            <Link to={item.href} className="hover:text-indigo-600">{item.label}</Link>
          )}
        </span>
      ))}
    </nav>
  )
}
