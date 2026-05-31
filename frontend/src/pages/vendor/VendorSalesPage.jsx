import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { DollarSign, TrendingUp, ShoppingBag, Wallet } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import api from '../../services/api'
import { formatCurrency, formatDate } from '../../utils/helpers'
import { SkeletonTable } from '../../components/ui/Skeleton'

export default function VendorSalesPage() {
  useEffect(() => { document.title = 'Sales Report' }, [])
  const [data, setData] = useState({ totalSales: 0, totalCommission: 0, totalOrders: 0, orders: [], salesByDay: [] })
  const [period, setPeriod] = useState('month')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.get(`/vendors/sales?period=${period}`).then((res) => setData(res.data)).catch(() => {}).finally(() => setLoading(false))
  }, [period])

  const stats = [
    { label: 'Total Sales', value: formatCurrency(data.totalSales), icon: DollarSign, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'Commission', value: formatCurrency(data.totalCommission), icon: TrendingUp, color: 'text-indigo-600', bg: 'bg-indigo-100' },
    { label: 'Orders', value: data.totalOrders, icon: ShoppingBag, color: 'text-blue-600', bg: 'bg-blue-100' },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">Sales Report</h1>
        <div className="flex gap-3">
          <Link to="/vendor/payouts" className="flex items-center gap-2 text-sm px-4 py-2 border rounded-lg hover:bg-gray-50">
            <Wallet className="w-4 h-4" /> Payouts
          </Link>
        <select value={period} onChange={(e) => setPeriod(e.target.value)}
          className="px-3 py-2 border rounded-lg text-sm outline-none">
          <option value="day">Today</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
          <option value="year">This Year</option>
        </select>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6 mb-8">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white border rounded-xl p-6">
            <div className={`w-12 h-12 ${stat.bg} rounded-lg flex items-center justify-center mb-3`}>
              <stat.icon className={`w-6 h-6 ${stat.color}`} />
            </div>
            <p className="text-sm text-gray-500">{stat.label}</p>
            <p className="text-2xl font-bold">{stat.value}</p>
          </div>
        ))}
      </div>

      {data.salesByDay.length > 0 && (
        <div className="bg-white border rounded-xl p-6 mb-8">
          <h3 className="font-semibold mb-4">Daily Sales</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data.salesByDay}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} tickFormatter={(v) => v.slice(5)} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Bar dataKey="sales" fill="#4f46e5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {loading ? (
        <SkeletonTable rows={4} cols={5} />
      ) : (
        <div className="bg-white border rounded-xl overflow-hidden">
          <h3 className="font-semibold px-4 pt-4 pb-2">Recent Sales</h3>
          <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Order</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Date</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Product</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-gray-500">Price</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-gray-500">Commission</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.orders.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm">{item.order?.orderNumber}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{formatDate(item.createdAt)}</td>
                  <td className="px-4 py-3 text-sm">{item.productName}</td>
                  <td className="px-4 py-3 text-sm text-right">{formatCurrency(item.price)}</td>
                  <td className="px-4 py-3 text-sm text-right text-gray-500">{formatCurrency(item.commission)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  )
}
