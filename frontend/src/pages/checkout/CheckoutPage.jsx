import { useState, useEffect } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { ShoppingBag, CreditCard, CheckCircle } from 'lucide-react'
import api from '../../services/api'
import useCartStore from '../../store/cartStore'
import useAuthStore from '../../store/authStore'
import { formatCurrency } from '../../utils/helpers'
import toast from 'react-hot-toast'
import FastRegisterModal from '../../components/ui/FastRegisterModal'

export default function CheckoutPage() {
  useEffect(() => { document.title = 'Checkout' }, [])
  const { items, total, count, fetchCart, clearCart } = useCartStore()
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [cartReady, setCartReady] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [couponCode, setCouponCode] = useState('')
  const [discount, setDiscount] = useState(0)
  const [couponMessage, setCouponMessage] = useState('')
  const [gateways, setGateways] = useState([])
  const [selectedGateway, setSelectedGateway] = useState('manual')
  const [showRegister, setShowRegister] = useState(!user)

  useEffect(() => {
    fetchCart().catch(() => {}).finally(() => setCartReady(true))
    api.get('/payment-gateways').then((res) => {
      setGateways(res.data)
      const active = res.data.find((g) => g.isActive)
      if (active) setSelectedGateway(active.driver)
    }).catch(() => {})
  }, [])

  const applyCoupon = async () => {
    if (!couponCode) return
    try {
      const { data } = await api.post('/coupons/validate', { code: couponCode, subtotal: total })
      setDiscount(data.discount)
      setCouponMessage(`Coupon applied! You save ${formatCurrency(data.discount)}`)
    } catch (err) {
      setDiscount(0)
      setCouponMessage(err.response?.data?.error || 'Invalid coupon')
    }
  }

  const handleCheckout = async () => {
    setProcessing(true)
    try {
      const { data } = await api.post('/orders/checkout', {
        couponCode: couponCode || undefined,
        paymentGateway: selectedGateway,
      })
      setCompleted(true)
      toast.success('Order placed successfully!')
      await clearCart()
      setTimeout(() => navigate('/my-account/purchases'), 2000)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Checkout failed')
    } finally {
      setProcessing(false)
    }
  }

  if (completed) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="bg-green-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-10 h-10 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Order Placed Successfully!</h1>
        <p className="text-gray-500 mb-6">Your digital products are being processed. Check your purchases to download them.</p>
        <button onClick={() => navigate('/my-account/purchases')}
          className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700">
          View My Purchases
        </button>
      </div>
    )
  }

  if (items.length === 0 && cartReady) {
    return <Navigate to="/cart" replace />
  }

  if (showRegister) {
    return <FastRegisterModal onClose={() => setShowRegister(false)} />
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold mb-8">Checkout</h1>
      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white border rounded-xl p-6">
            <h2 className="font-semibold mb-4">Order Summary</h2>
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-50 rounded flex items-center justify-center">
                    <ShoppingBag className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.product.name}</p>
                    <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                  </div>
                  <span className="font-medium">{formatCurrency(Number(item.product.price) * item.quantity)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border rounded-xl p-6">
            <h2 className="font-semibold mb-4">Coupon Code</h2>
            <div className="flex gap-2">
              <input type="text" value={couponCode} onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Enter coupon code" className="flex-1 px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
              <button onClick={applyCoupon} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-200">
                Apply
              </button>
            </div>
            {couponMessage && <p className={`text-sm mt-2 ${discount > 0 ? 'text-green-600' : 'text-red-500'}`}>{couponMessage}</p>}
          </div>
        </div>

        <div className="bg-white border rounded-xl p-6 h-fit">
          <h2 className="font-semibold mb-4">Payment Details</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Subtotal</span>
              <span>{formatCurrency(total)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span>
                <span>-{formatCurrency(discount)}</span>
              </div>
            )}
            <hr />
            <div className="flex justify-between font-bold text-lg">
              <span>Total</span>
              <span className="text-indigo-600">{formatCurrency(total - discount)}</span>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <h3 className="text-sm font-semibold">Payment Method</h3>
            {gateways.length === 0 ? (
              <div className="p-3 bg-yellow-50 rounded-lg text-xs text-yellow-800">
                <p className="font-medium">Manual Payment</p>
                <p>Admin will verify and mark as paid.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {gateways.map((gw) => (
                  <label key={gw.id} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition ${selectedGateway === gw.driver ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                    <input type="radio" name="gateway" value={gw.driver} checked={selectedGateway === gw.driver}
                      onChange={(e) => setSelectedGateway(e.target.value)} className="mt-0.5" />
                    <div>
                      <p className="text-sm font-medium">{gw.name}</p>
                      {gw.driver === 'manual' && (
                        <p className="text-xs text-gray-500">Admin will verify the payment manually</p>
                      )}
                      {gw.driver === 'stripe' && (
                        <p className="text-xs text-gray-500">Pay with credit/debit card via Stripe</p>
                      )}
                      {gw.driver === 'mercadopago' && (
                        <p className="text-xs text-gray-500">Pay with Mercado Pago</p>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          <button onClick={handleCheckout} disabled={processing}
            className="w-full mt-4 bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center">
            <CreditCard className="w-5 h-5 mr-2" />
            {processing ? 'Processing...' : `Pay ${formatCurrency(total - discount)}`}
          </button>
        </div>
      </div>
    </div>
  )
}
