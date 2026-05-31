import { useState, useEffect } from 'react'
import { DollarSign, Plus, CheckCircle, Clock } from 'lucide-react'
import api from '../../services/api'
import { formatCurrency, formatDate, getStatusColor } from '../../utils/helpers'
import toast from 'react-hot-toast'

export default function AdminPayoutsPage() {
  const [payouts, setPayouts] = useState([])
  const [loading, setLoading] = useState(true)
  const [vendors, setVendors] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ vendorId: '', periodStart: '', periodEnd: '' })

  useEffect(() => { document.title = 'Payouts | Admin' }, [])

  const fetchPayouts = () => {
    setLoading(true)
    api.get('/payouts').then((res) => setPayouts(res.data)).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchPayouts()
    api.get('/admin/users?role=VENDOR&limit=100').then((res) => setVendors(res.data.users || res.data)).catch(() => {})
  }, [])

  const handleGenerate = async (e) => {
    e.preventDefault()
    try {
      await api.post('/payouts/generate', form)
      toast.success('Payout generated!')
      setShowModal(false)
      fetchPayouts()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate payout')
    }
  }

  const handleMarkPaid = async (id) => {
    try {
      await api.put(`/payouts/${id}/paid`)
      toast.success('Marked as paid')
      fetchPayouts()
    } catch (err) {
      toast.error('Failed to mark as paid')
    }
  }

  const stats = {
    total: payouts.reduce((s, p) => s + Number(p.amount), 0),
    pending: payouts.filter((p) => p.status === 'PENDING').reduce((s, p) => s + Number(p.amount), 0),
    paid: payouts.filter((p) => p.status === 'PAID').reduce((s, p) => s + Number(p.amount), 0),
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">Payouts</h1>
        <button onClick={() => setShowModal(true)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 flex items-center gap-2">
          <Plus className="w-4 h-4" /> Generate Payout
        </button>
      </div>

      <div className="grid grid-cols-3 gap-6 mb-8">
        <div className="bg-white border rounded-xl p-6">
          <p className="text-sm text-gray-500">Total Payouts</p>
          <p className="text-2xl font-bold">{formatCurrency(stats.total)}</p>
        </div>
        <div className="bg-white border rounded-xl p-6">
          <p className="text-sm text-gray-500">Pending</p>
          <p className="text-2xl font-bold text-yellow-600">{formatCurrency(stats.pending)}</p>
        </div>
        <div className="bg-white border rounded-xl p-6">
          <p className="text-sm text-gray-500">Paid</p>
          <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.paid)}</p>
        </div>
      </div>

      <div className="bg-white border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Vendor</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Period</th>
              <th className="text-right px-4 py-3 text-sm font-medium text-gray-500">Amount</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Status</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Date</th>
              <th className="text-right px-4 py-3 text-sm font-medium text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {payouts.map((payout) => (
              <tr key={payout.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{payout.vendor?.storeName || 'Unknown'}</td>
                <td className="px-4 py-3 text-sm text-gray-500">
                  {formatDate(payout.periodStart)} - {formatDate(payout.periodEnd)}
                </td>
                <td className="px-4 py-3 text-sm text-right font-medium">{formatCurrency(payout.amount)}</td>
                <td className="px-4 py-3 text-sm">{payout.status}</td>
                <td className="px-4 py-3 text-sm text-gray-500">{formatDate(payout.createdAt)}</td>
                <td className="px-4 py-3 text-right">
                  {payout.status === 'PENDING' && (
                    <button onClick={() => handleMarkPaid(payout.id)}
                      className="text-green-600 hover:bg-green-50 px-3 py-1 rounded text-sm flex items-center gap-1 ml-auto">
                      <CheckCircle className="w-4 h-4" /> Mark Paid
                    </button>
                  )}
                  {payout.status === 'PAID' && (
                    <span className="text-xs text-gray-400 flex items-center gap-1 justify-end">
                      <Clock className="w-4 h-4" /> Paid {payout.paidAt ? formatDate(payout.paidAt) : ''}
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {payouts.length === 0 && (
              <tr><td colSpan={6} className="text-center py-10 text-gray-500">No payouts yet</td></tr>
            )}
          </tbody>
        </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">Generate Payout</h2>
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Vendor</label>
                <select value={form.vendorId} onChange={(e) => setForm({ ...form, vendorId: e.target.value })} required
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none">
                  <option value="">Select vendor</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>{v.storeName || v.name} ({v.email})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Period Start</label>
                <input type="date" value={form.periodStart} onChange={(e) => setForm({ ...form, periodStart: e.target.value })} required
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Period End</label>
                <input type="date" value={form.periodEnd} onChange={(e) => setForm({ ...form, periodEnd: e.target.value })} required
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Generate</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
