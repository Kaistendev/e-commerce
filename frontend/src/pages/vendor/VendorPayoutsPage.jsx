import { useState, useEffect } from 'react'
import { DollarSign, Clock, CheckCircle } from 'lucide-react'
import api from '../../services/api'
import { formatCurrency, formatDate } from '../../utils/helpers'
import toast from 'react-hot-toast'

export default function VendorPayoutsPage() {
  const [payouts, setPayouts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { document.title = 'My Payouts' }, [])

  useEffect(() => {
    setLoading(true)
    api.get('/payouts').then((res) => setPayouts(res.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const stats = {
    total: payouts.reduce((s, p) => s + Number(p.amount), 0),
    pending: payouts.filter((p) => p.status === 'PENDING').reduce((s, p) => s + Number(p.amount), 0),
    paid: payouts.filter((p) => p.status === 'PAID').reduce((s, p) => s + Number(p.amount), 0),
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold mb-8">My Payouts</h1>

      <div className="grid grid-cols-3 gap-6 mb-8">
        <div className="bg-white border rounded-xl p-6">
          <DollarSign className="w-8 h-8 text-indigo-600 mb-2" />
          <p className="text-sm text-gray-500">Total Earned</p>
          <p className="text-2xl font-bold">{formatCurrency(stats.total)}</p>
        </div>
        <div className="bg-white border rounded-xl p-6">
          <Clock className="w-8 h-8 text-yellow-600 mb-2" />
          <p className="text-sm text-gray-500">Pending</p>
          <p className="text-2xl font-bold text-yellow-600">{formatCurrency(stats.pending)}</p>
        </div>
        <div className="bg-white border rounded-xl p-6">
          <CheckCircle className="w-8 h-8 text-green-600 mb-2" />
          <p className="text-sm text-gray-500">Paid Out</p>
          <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.paid)}</p>
        </div>
      </div>

      <div className="bg-white border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Period</th>
              <th className="text-right px-4 py-3 text-sm font-medium text-gray-500">Amount</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Status</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Created</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Paid Date</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {payouts.map((payout) => (
              <tr key={payout.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm text-gray-500">
                  {formatDate(payout.periodStart)} - {formatDate(payout.periodEnd)}
                </td>
                <td className="px-4 py-3 text-sm text-right font-medium">{formatCurrency(payout.amount)}</td>
                <td className="px-4 py-3 text-sm">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    payout.status === 'PAID' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                  }`}>{payout.status}</span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-500">{formatDate(payout.createdAt)}</td>
                <td className="px-4 py-3 text-sm text-gray-500">{payout.paidAt ? formatDate(payout.paidAt) : '-'}</td>
              </tr>
            ))}
            {payouts.length === 0 && (
              <tr><td colSpan={5} className="text-center py-10 text-gray-500">No payouts yet</td></tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  )
}
