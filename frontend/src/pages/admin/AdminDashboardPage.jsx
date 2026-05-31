import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Users, Store, Package, ShoppingBag, DollarSign, Wallet } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import api from '../../services/api'
import { formatCurrency } from '../../utils/helpers'
import { SkeletonTable } from '../../components/ui/Skeleton'

export default function AdminDashboardPage() {
  useEffect(() => { document.title = 'Admin Dashboard' }, [])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/admin/dashboard').then((res) => setStats(res.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="max-w-7xl mx-auto px-4 py-8"><SkeletonTable rows={3} cols={5} /></div>

  const cards = [
    { label: 'Total Users', value: stats.totalUsers, icon: Users, link: '/admin/users', color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Vendors', value: stats.totalVendors, icon: Store, link: '/admin/users?role=VENDOR', color: 'text-purple-600', bg: 'bg-purple-100' },
    { label: 'Products', value: stats.totalProducts, icon: Package, link: '/admin/categories', color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'Orders', value: stats.totalOrders, icon: ShoppingBag, link: '/admin/orders', color: 'text-orange-600', bg: 'bg-orange-100' },
    { label: 'Revenue', value: formatCurrency(stats.totalRevenue), icon: DollarSign, color: 'text-indigo-600', bg: 'bg-indigo-100' },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold mb-8">Admin Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {cards.map((card) => (
          <Link key={card.label} to={card.link} className="bg-white border rounded-xl p-6 hover:shadow-md transition">
            <div className={`w-12 h-12 ${card.bg} rounded-lg flex items-center justify-center mb-3`}>
              <card.icon className={`w-6 h-6 ${card.color}`} />
            </div>
            <p className="text-sm text-gray-500">{card.label}</p>
            <p className="text-2xl font-bold">{card.value}</p>
          </Link>
        ))}
      </div>

      {stats.revenueByDay?.length > 0 && (
        <div className="bg-white border rounded-xl p-6 mb-8">
          <h3 className="font-semibold mb-4">Daily Revenue</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={stats.revenueByDay}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} tickFormatter={(v) => v.slice(5)} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Bar dataKey="revenue" fill="#4f46e5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link to="/admin/users" className="bg-white border rounded-xl p-6 hover:shadow-md transition">
          <h3 className="font-semibold mb-2">Manage Users</h3>
          <p className="text-sm text-gray-500">View and manage users, approve vendors</p>
        </Link>
        <Link to="/admin/orders" className="bg-white border rounded-xl p-6 hover:shadow-md transition">
          <h3 className="font-semibold mb-2">Manage Orders</h3>
          <p className="text-sm text-gray-500">View orders, mark as paid, process refunds</p>
        </Link>
        <Link to="/admin/categories" className="bg-white border rounded-xl p-6 hover:shadow-md transition">
          <h3 className="font-semibold mb-2">Categories</h3>
          <p className="text-sm text-gray-500">Manage product categories</p>
        </Link>
        <Link to="/admin/payouts" className="bg-white border rounded-xl p-6 hover:shadow-md transition">
          <div className="flex items-center gap-2 mb-2">
            <Wallet className="w-5 h-5 text-indigo-600" />
            <h3 className="font-semibold">Payouts</h3>
          </div>
          <p className="text-sm text-gray-500">Generate and manage vendor payouts</p>
        </Link>
      </div>
    </div>
  )
}
