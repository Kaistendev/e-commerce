import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Star, Download } from 'lucide-react'
import api from '../../services/api'
import { formatCurrency } from '../../utils/helpers'
import { SkeletonGrid } from '../../components/ui/Skeleton'

export default function HomePage() {
  const [featured, setFeatured] = useState([])
  const [types, setTypes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { document.title = 'Digital Marketplace' }, [])

  useEffect(() => {
    Promise.all([
      api.get('/products/featured'),
      api.get('/product-types'),
    ]).then(([prodRes, typeRes]) => {
      setFeatured(prodRes.data)
      setTypes(typeRes.data)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="max-w-7xl mx-auto px-4 py-16"><SkeletonGrid count={4} /></div>

  return (
    <div>
      <section className="bg-gradient-to-br from-indigo-600 to-purple-700 text-white">
        <div className="max-w-7xl mx-auto px-4 py-20 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">Digital Products Marketplace</h1>
          <p className="text-xl text-indigo-100 mb-8 max-w-2xl mx-auto">
            Discover premium digital products from creators worldwide. PDFs, videos, courses, software, and more.
          </p>
          <Link to="/catalog" className="inline-flex items-center bg-white text-indigo-600 px-8 py-3 rounded-lg font-semibold hover:bg-indigo-50 transition">
            Browse Catalog <ArrowRight className="ml-2 w-5 h-5" />
          </Link>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold mb-2">Product Types</h2>
        <p className="text-gray-500 mb-8">Explore our categories of digital products</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {types.map((type) => (
            <Link key={type.id} to={`/type/${type.slug}`}
              className="bg-white border rounded-xl p-6 text-center hover:shadow-md hover:border-indigo-300 transition">
              <div className="text-3xl mb-2 capitalize">{type.name}</div>
              <div className="text-sm text-gray-500">{type._count.products} products</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold">Featured Products</h2>
            <p className="text-gray-500">Hand-picked top products</p>
          </div>
          <Link to="/catalog" className="text-indigo-600 hover:underline flex items-center">
            View all <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map((product) => (
            <Link key={product.id} to={`/catalog/${product.id}`}
              className="bg-white border rounded-xl overflow-hidden hover:shadow-lg transition group">
              <div className="h-40 bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
                <Download className="w-12 h-12 text-indigo-400 group-hover:scale-110 transition" />
              </div>
              <div className="p-4">
                <span className="text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded">{product.productType?.name}</span>
                <h3 className="font-semibold mt-2 group-hover:text-indigo-600">{product.name}</h3>
                <p className="text-xs text-gray-500 mt-1">{product.vendor?.storeName}</p>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-lg font-bold text-indigo-600">{formatCurrency(product.price)}</span>
                  {product.avgRating > 0 && (
                    <span className="flex items-center text-sm text-yellow-500">
                      <Star className="w-4 h-4 fill-current" /> {product.avgRating?.toFixed(1)}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
