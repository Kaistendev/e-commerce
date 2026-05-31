import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Download } from 'lucide-react'
import api from '../../services/api'
import { formatCurrency } from '../../utils/helpers'
import { SkeletonCard } from '../../components/ui/Skeleton'

export default function TypePage() {
  const { type } = useParams()
  const [products, setProducts] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => { document.title = (type?.charAt(0).toUpperCase() + type?.slice(1)) + ' Products' }, [type])

  useEffect(() => {
    setLoading(true)
    api.get(`/products/type/${type}`).then((res) => {
      setProducts(res.data.products)
      setPagination(res.data.pagination)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [type])

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold capitalize mb-2">{type}</h1>
      <p className="text-gray-500 mb-8">{pagination.total || 0} products available</p>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-gray-500 mb-4">No products in this category</p>
          <Link to="/catalog" className="text-indigo-600 hover:text-indigo-800 font-medium">
            Browse all products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <Link key={product.id} to={`/catalog/${product.id}`}
              className="bg-white border rounded-xl overflow-hidden hover:shadow-lg transition group">
              <div className="h-36 bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center">
                <Download className="w-10 h-10 text-indigo-300 group-hover:scale-110 transition" />
              </div>
              <div className="p-4">
                <h3 className="font-semibold group-hover:text-indigo-600">{product.name}</h3>
                <p className="text-xs text-gray-500 mt-1">{product.vendor?.storeName}</p>
                <div className="mt-3">
                  <span className="text-lg font-bold text-indigo-600">{formatCurrency(product.price)}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
