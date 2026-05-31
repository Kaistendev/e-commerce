import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight } from 'lucide-react'
import useCartStore from '../../store/cartStore'
import { formatCurrency } from '../../utils/helpers'
import { SkeletonTable } from '../../components/ui/Skeleton'
import toast from 'react-hot-toast'

export default function CartPage() {
  useEffect(() => { document.title = 'Shopping Cart' }, [])
  const { items, count, total, loading, fetchCart, updateQuantity, removeItem } = useCartStore()

  useEffect(() => { fetchCart().catch(() => {}) }, [])

  const handleUpdateQuantity = async (itemId, quantity) => {
    if (quantity < 1) return
    try {
      await updateQuantity(itemId, quantity)
    } catch {
      toast.error('Failed to update quantity')
    }
  }

  const handleRemoveItem = async (itemId) => {
    try {
      await removeItem(itemId)
    } catch {
      toast.error('Failed to remove item')
    }
  }

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-8"><SkeletonTable rows={3} cols={4} /></div>

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-2">Your cart is empty</h1>
        <p className="text-gray-500 mb-6">Browse our catalog and add some products</p>
        <Link to="/catalog" className="inline-flex items-center bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700">
          Browse Catalog <ArrowRight className="ml-2 w-4 h-4" />
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold mb-8">Shopping Cart ({count} items)</h1>
      <div className="space-y-4">
        {items.map((item) => (
          <div key={item.id} className="bg-white border rounded-xl p-4 flex items-center gap-4">
            <div className="w-16 h-16 bg-indigo-50 rounded-lg flex items-center justify-center shrink-0">
              <ShoppingBag className="w-8 h-8 text-indigo-400" />
            </div>
            <div className="flex-1 min-w-0">
              <Link to={`/catalog/${item.product.id}`} className="font-semibold hover:text-indigo-600">{item.product.name}</Link>
              <p className="text-sm text-gray-500">{item.product.productType?.name}</p>
              <p className="font-bold text-indigo-600 mt-1">{formatCurrency(Number(item.product.price) * item.quantity)}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                disabled={item.quantity <= 1}
                className="p-1 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed" aria-label="Decrease quantity"><Minus className="w-4 h-4" /></button>
              <span className="w-8 text-center font-medium">{item.quantity}</span>
              <button onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                className="p-1 rounded hover:bg-gray-100" aria-label="Increase quantity"><Plus className="w-4 h-4" /></button>
            </div>
            <button onClick={() => handleRemoveItem(item.id)}
              className="p-2 text-red-500 hover:bg-red-50 rounded-lg" aria-label="Remove item">
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-white border rounded-xl p-6">
        <div className="flex justify-between items-center mb-4">
          <span className="text-lg font-semibold">Total</span>
          <span className="text-2xl font-bold text-indigo-600">{formatCurrency(total)}</span>
        </div>
        <Link to="/checkout"
          className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition flex items-center justify-center">
          Proceed to Checkout <ArrowRight className="ml-2 w-5 h-5" />
        </Link>
      </div>
    </div>
  )
}
