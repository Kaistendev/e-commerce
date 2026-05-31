import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, Star, Download, Filter, X } from 'lucide-react'
import api from '../../services/api'
import { formatCurrency } from '../../utils/helpers'
import { SkeletonCard } from '../../components/ui/Skeleton'

export default function CatalogPage() {
  useEffect(() => { document.title = 'Browse Products' }, [])
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [types, setTypes] = useState([])
  const [categories, setCategories] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const currentPage = parseInt(searchParams.get('page')) || 1
  const currentType = searchParams.get('type') || ''
  const currentCategory = searchParams.get('category') || ''
  const currentSort = searchParams.get('sort') || 'newest'
  const currentSearch = searchParams.get('search') || ''

  useEffect(() => {
    api.get('/product-types').then((res) => setTypes(res.data)).catch(() => {})
    api.get('/categories').then((res) => setCategories(res.data)).catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (currentPage > 1) params.set('page', currentPage)
    if (currentType) params.set('type', currentType)
    if (currentCategory) params.set('category', currentCategory)
    if (currentSort !== 'newest') params.set('sort', currentSort)
    if (currentSearch) params.set('search', currentSearch)
    params.set('limit', '12')

    api.get(`/products?${params}`).then((res) => {
      setProducts(res.data.products)
      setPagination(res.data.pagination)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [currentPage, currentType, currentCategory, currentSort, currentSearch])

  const updateFilter = (key, value) => {
    const params = new URLSearchParams(searchParams)
    if (value) params.set(key, value)
    else params.delete(key)
    params.delete('page')
    setSearchParams(params)
  }

  const handleSearch = (e) => {
    e.preventDefault()
    updateFilter('search', search)
  }

  const sidebarContent = (
    <div className="bg-white border rounded-xl p-4 space-y-6">
      <form onSubmit={handleSearch}>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..." className="w-full pl-10 pr-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
        </div>
      </form>

      <div>
        <h4 className="font-semibold text-sm mb-2">Product Type</h4>
        <div className="space-y-1">
          <button onClick={() => updateFilter('type', '')}
            className={`block w-full text-left text-sm px-2 py-1 rounded ${!currentType ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}>All</button>
          {types.map((type) => (
            <button key={type.id} onClick={() => updateFilter('type', type.slug)}
              className={`block w-full text-left text-sm px-2 py-1 rounded capitalize ${currentType === type.slug ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}>{type.name}</button>
          ))}
        </div>
      </div>

      <div>
        <h4 className="font-semibold text-sm mb-2">Category</h4>
        <div className="space-y-1">
          <button onClick={() => updateFilter('category', '')}
            className={`block w-full text-left text-sm px-2 py-1 rounded ${!currentCategory ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}>All</button>
          {categories.map((cat) => (
            <button key={cat.id} onClick={() => updateFilter('category', cat.id)}
              className={`block w-full text-left text-sm px-2 py-1 rounded ${currentCategory === String(cat.id) ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}>{cat.name}</button>
          ))}
        </div>
      </div>

      <div>
        <h4 className="font-semibold text-sm mb-2">Sort By</h4>
        <select value={currentSort} onChange={(e) => updateFilter('sort', e.target.value)}
          className="w-full px-2 py-2 border rounded-lg text-sm outline-none">
          <option value="newest">Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="popular">Most Popular</option>
        </select>
      </div>
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <button onClick={() => setMobileFiltersOpen(true)} className="md:hidden flex items-center gap-2 text-sm text-gray-600 bg-white border rounded-lg px-3 py-2 mb-4 hover:bg-gray-50">
        <Filter className="w-4 h-4" /> Filters
      </button>

      <div className="flex flex-col md:flex-row gap-8">
        {/* Mobile overlay */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div className="absolute inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
            <div className="absolute left-0 top-0 bottom-0 w-72 bg-white p-4 overflow-y-auto shadow-xl">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold">Filters</h3>
                <button onClick={() => setMobileFiltersOpen(false)} aria-label="Close filters"><X className="w-5 h-5" /></button>
              </div>
              {sidebarContent}
            </div>
          </div>
        )}

        {/* Desktop sidebar */}
        <div className="hidden md:block w-56 shrink-0">
          {sidebarContent}
        </div>

        <div className="flex-1">
          <p className="text-sm text-gray-500 mb-4">{pagination.total} products found</p>
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-gray-500 mb-4">No products found</p>
              <button onClick={() => setSearchParams({})} className="text-indigo-600 hover:text-indigo-800 font-medium">
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <Link key={product.id} to={`/catalog/${product.id}`}
                  className="bg-white border rounded-xl overflow-hidden hover:shadow-lg transition group">
                  <div className="h-36 bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center">
                    <Download className="w-10 h-10 text-indigo-300 group-hover:scale-110 transition" />
                  </div>
                  <div className="p-4">
                    <span className="text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded">{product.productType?.name}</span>
                    <h3 className="font-semibold mt-2 group-hover:text-indigo-600">{product.name}</h3>
                    <p className="text-xs text-gray-500 mt-1">{product.vendor?.storeName}</p>
                    <div className="flex justify-between items-center mt-3">
                      <span className="text-lg font-bold text-indigo-600">{formatCurrency(product.price)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {pagination.pages > 1 && (
            <div className="flex justify-center mt-8 space-x-2">
              {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((page) => (
                <button key={page} onClick={() => updateFilter('page', page)}
                  className={`px-3 py-1 rounded text-sm ${currentPage === page ? 'bg-indigo-600 text-white' : 'bg-white border text-gray-600 hover:bg-gray-50'}`}>{page}</button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
