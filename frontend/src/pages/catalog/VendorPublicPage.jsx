import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Store, Download, Star, MapPin } from 'lucide-react'
import api from '../../services/api'
import { formatCurrency, formatDate } from '../../utils/helpers'
import { SkeletonGrid } from '../../components/ui/Skeleton'

export default function VendorPublicPage() {
  const { slug } = useParams()
  const [vendor, setVendor] = useState(null)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.get(`/vendors/store/${slug}`).then((res) => {
      setVendor(res.data.vendor)
      setProducts(res.data.products)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [slug])

  useEffect(() => { document.title = vendor?.storeName || 'Store' }, [vendor])

  if (loading) return <div className="max-w-7xl mx-auto px-4 py-8"><SkeletonGrid count={4} /></div>
  if (!vendor) return <div className="text-center py-20 text-gray-500">Store not found</div>

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="bg-white border rounded-2xl p-8 mb-8">
        <div className="flex items-center gap-6">
          <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center shrink-0">
            <Store className="w-10 h-10 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{vendor.storeName}</h1>
            {vendor.storeBio && <p className="text-gray-500 mt-1">{vendor.storeBio}</p>}
            <div className="flex items-center gap-2 mt-2 text-sm text-gray-400">
              <MapPin className="w-4 h-4" /> Seller since {formatDate(vendor.createdAt)}
            </div>
          </div>
        </div>
      </div>

      <h2 className="text-xl font-bold mb-6">Products ({products.length})</h2>

      {products.length === 0 ? (
        <p className="text-gray-500">No products available yet</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <Link key={product.id} to={`/catalog/${product.id}`}
              className="bg-white border rounded-xl overflow-hidden hover:shadow-lg transition group">
              <div className="h-36 bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center">
                <Download className="w-10 h-10 text-indigo-300 group-hover:scale-110 transition" />
              </div>
              <div className="p-4">
                <span className="text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded">{product.productType?.name}</span>
                <h3 className="font-semibold mt-2 group-hover:text-indigo-600">{product.name}</h3>
                <div className="flex items-center mt-3">
                  <span className="text-lg font-bold text-indigo-600">{formatCurrency(product.price)}</span>
                  {product.avgRating > 0 && (
                    <span className="flex items-center ml-auto text-sm text-yellow-500">
                      <Star className="w-4 h-4 fill-current" /> {product.avgRating?.toFixed(1)}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
