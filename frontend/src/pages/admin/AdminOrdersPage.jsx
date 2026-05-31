import { useState, useEffect } from 'react'
import { CheckCircle, XCircle, ThumbsUp, ThumbsDown } from 'lucide-react'
import api from '../../services/api'
import { formatCurrency, formatDate, getStatusColor } from '../../utils/helpers'
import { SkeletonTable } from '../../components/ui/Skeleton'
import toast from 'react-hot-toast'

export default function AdminOrdersPage() {
  useEffect(() => { document.title = 'Orders' }, [])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchOrders = () => {
    setLoading(true)
    api.get('/admin/orders').then((res) => setOrders(res.data.orders)).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => { fetchOrders() }, [])

  const markPaid = async (id) => {
    try {
      await api.put(`/admin/orders/${id}/paid`)
      toast.success('Order marked as paid!')
      fetchOrders()
    } catch (err) {
      toast.error('Failed to update order')
    }
  }

  const approveRefund = async (id) => {
    try {
      await api.post(`/admin/orders/${id}/approve-refund`)
      toast.success('Refund approved')
      fetchOrders()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to approve refund')
    }
  }

  const rejectRefund = async (id) => {
    try {
      await api.post(`/admin/orders/${id}/reject-refund`)
      toast.success('Refund rejected')
      fetchOrders()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to reject refund')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold mb-8">Orders</h1>

      {loading ? (
        <SkeletonTable rows={4} cols={4} />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white border rounded-xl p-4">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="font-medium">{order.orderNumber}</span>
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="text-sm text-gray-500">{order.user?.name} ({order.user?.email})</span>
                  {order.refundRequestedAt && !order.refundReviewedAt && (
                    <span className="ml-3 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                      Refund requested
                    </span>
                  )}
                  {order.refundReviewedAt && order.status === 'REFUNDED' && (
                    <span className="ml-3 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                      Refunded
                    </span>
                  )}
                  {order.refundReviewedAt && order.status !== 'REFUNDED' && order.refundRequestedAt && (
                    <span className="ml-3 text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-medium">
                      Refund reviewed
                    </span>
                  )}
                </div>
                <span className={`text-xs px-2 py-1 rounded ${getStatusColor(order.status)}`}>{order.status}</span>
              </div>
              <div className="space-y-2 mb-4">
                {order.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span>{item.productName}</span>
                    <span className="text-gray-500">{item.vendor?.storeName} - {formatCurrency(item.price)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center pt-3 border-t">
                <span className="font-bold">{formatCurrency(order.total)}</span>
                <div className="flex gap-2">
                  {order.status === 'PENDING' && (
                    <button onClick={() => markPaid(order.id)}
                      className="flex items-center gap-1 bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-green-700">
                      <CheckCircle className="w-4 h-4" /> Mark as Paid
                    </button>
                  )}
                  {order.refundRequestedAt && !order.refundReviewedAt && (
                    <>
                      <button onClick={() => approveRefund(order.id)}
                        className="flex items-center gap-1 bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-green-700">
                        <ThumbsUp className="w-4 h-4" /> Approve Refund
                      </button>
                      <button onClick={() => rejectRefund(order.id)}
                        className="flex items-center gap-1 bg-red-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-red-700">
                        <ThumbsDown className="w-4 h-4" /> Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
