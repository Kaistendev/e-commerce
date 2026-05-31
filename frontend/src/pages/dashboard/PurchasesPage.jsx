import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Download, RefreshCw, ExternalLink, RotateCcw } from 'lucide-react'
import api from '../../services/api'
import { formatDate, formatCurrency, getStatusColor } from '../../utils/helpers'
import { SkeletonTable } from '../../components/ui/Skeleton'
import toast from 'react-hot-toast'

export default function PurchasesPage() {
  useEffect(() => { document.title = 'My Purchases' }, [])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [refundModal, setRefundModal] = useState(null)
  const [refundReason, setRefundReason] = useState('')

  useEffect(() => {
    api.get('/orders/my-orders').then((res) => setOrders(res.data.orders)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const handleDownload = async (token) => {
    try {
      const response = await api.get(`/downloads/token/${token}`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'download')
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      toast.success('Download started')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Download failed')
    }
  }

  const regenerateLink = async (orderItemId) => {
    try {
      await api.post(`/downloads/regenerate/${orderItemId}`)
      toast.success('New download link generated!')
      const res = await api.get('/orders/my-orders')
      setOrders(res.data.orders)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to regenerate')
    }
  }

  const submitRefund = async () => {
    if (!refundReason.trim()) { toast.error('Please provide a reason'); return }
    try {
      await api.post(`/orders/${refundModal.id}/refund-request`, { reason: refundReason })
      toast.success('Refund request submitted')
      setRefundModal(null)
      setRefundReason('')
      const res = await api.get('/orders/my-orders')
      setOrders(res.data.orders)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to request refund')
    }
  }

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-8"><SkeletonTable rows={4} cols={4} /></div>

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold mb-8">My Purchases</h1>

      {orders.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-gray-500 mb-4">No purchases yet</p>
          <Link to="/catalog" className="text-indigo-600 hover:text-indigo-800 font-medium">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <div key={order.id} className="bg-white border rounded-xl overflow-hidden">
              <div className="p-4 bg-gray-50 flex justify-between items-center">
                <div>
                  <span className="font-medium">{order.orderNumber}</span>
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="text-sm text-gray-500">{formatDate(order.createdAt)}</span>
                  {order.refundRequestedAt && !order.refundReviewedAt && (
                    <span className="ml-3 text-xs text-amber-600 font-medium">Refund requested</span>
                  )}
                  {order.refundReviewedAt && order.status === 'REFUNDED' && (
                    <span className="ml-3 text-xs text-green-600 font-medium">Refunded</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-1 rounded ${getStatusColor(order.status)}`}>{order.status}</span>
                  {order.status === 'COMPLETED' && !order.refundRequestedAt && (
                    <button onClick={() => setRefundModal(order)}
                      className="text-xs text-red-600 hover:underline flex items-center">
                      <RotateCcw className="w-3 h-3 mr-1" /> Refund
                    </button>
                  )}
                </div>
              </div>
              <div className="p-4 space-y-3">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium">{item.productName}{item.quantity > 1 ? <span className="text-gray-400 ml-1">×{item.quantity}</span> : ''}</p>
                      <p className="text-sm text-gray-500">{formatCurrency(item.price)}</p>
                      {item.downloadLinks?.map((link) => (
                        <div key={link.id} className="flex items-center gap-2 mt-1">
                          {link.isActive ? (
                            <button onClick={() => handleDownload(link.token)}
                              className="flex items-center text-xs text-indigo-600 hover:underline">
                              <Download className="w-3 h-3 mr-1" /> Download ({link.downloadCount}/{link.maxDownloads})
                            </button>
                          ) : (
                            <span className="text-xs text-red-500">Link expired</span>
                          )}
                          <button onClick={() => regenerateLink(item.id)}
                            className="flex items-center text-xs text-gray-500 hover:text-indigo-600">
                            <RefreshCw className="w-3 h-3 mr-1" /> Regenerate
                          </button>
                        </div>
                      ))}
                    </div>
                    <span className="text-xs text-gray-400">Qty: 1</span>
                  </div>
                ))}
              </div>
              <div className="px-4 pb-4 text-right">
                <span className="font-bold">Total: {formatCurrency(order.total)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {refundModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h2 className="text-lg font-bold mb-2">Request Refund</h2>
            <p className="text-sm text-gray-500 mb-4">Order: {refundModal.orderNumber}</p>
            <textarea
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="Why are you requesting a refund?"
              className="w-full border rounded-lg p-3 h-24 resize-none mb-4"
            />
            <div className="flex gap-3 justify-end">
              <button onClick={() => { setRefundModal(null); setRefundReason('') }}
                className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50">Cancel</button>
              <button onClick={submitRefund}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700">Submit Request</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
