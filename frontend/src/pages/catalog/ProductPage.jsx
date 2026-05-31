import { useState, useEffect, memo, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Star, Download, ShoppingCart, User } from 'lucide-react'
import api from '../../services/api'
import useAuthStore from '../../store/authStore'
import useCartStore from '../../store/cartStore'
import { formatCurrency, formatDate } from '../../utils/helpers'
import { reviewSchema } from '../../utils/validators'
import { SkeletonDetail } from '../../components/ui/Skeleton'
import toast from 'react-hot-toast'

const StarRating = memo(function StarRating({ value, onChange }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button key={star} type="button" onClick={() => onChange?.(star)}
          aria-label={onChange ? `Rate ${star} star${star > 1 ? 's' : ''}` : `${star} star${star > 1 ? 's' : ''}`}
          className="text-2xl transition hover:scale-110">
          <Star className={`w-6 h-6 ${star <= value ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
        </button>
      ))}
    </div>
  )
})

const ProductPreview = memo(function ProductPreview({ product }) {
  if (!product.previewUrl) {
    return (
      <div className="bg-gradient-to-br from-indigo-100 to-purple-100 rounded-2xl h-80 md:h-96 flex items-center justify-center">
        <Download className="w-24 h-24 text-indigo-400" />
      </div>
    )
  }

  switch (product.previewType) {
    case 'video':
      return (
        <div className="rounded-2xl overflow-hidden h-80 md:h-96 bg-black">
          <video controls className="w-full h-full object-contain" src={product.previewUrl}>
            Your browser does not support video playback.
          </video>
        </div>
      )
    case 'image':
      return (
        <div className="rounded-2xl overflow-hidden h-80 md:h-96 bg-gray-100">
          <img src={product.previewUrl} alt={product.name} className="w-full h-full object-contain" />
        </div>
      )
    case 'pdf':
      return (
        <div className="rounded-2xl overflow-hidden h-80 md:h-96">
          <embed src={product.previewUrl} type="application/pdf" className="w-full h-full" />
        </div>
      )
    default:
      return (
        <div className="bg-gradient-to-br from-indigo-100 to-purple-100 rounded-2xl h-80 md:h-96 flex items-center justify-center">
          <Download className="w-24 h-24 text-indigo-400" />
        </div>
      )
  }
})

export default function ProductPage() {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { document.title = product?.name || 'Product' }, [product])
  const { isAuthenticated, user } = useAuthStore()
  const addItem = useCartStore((s) => s.addItem)
  const { register, handleSubmit: handleReviewSubmit, watch, setValue, reset, formState: { errors: reviewErrors, isSubmitting: submittingReview } } = useForm({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, comment: '' },
  })
  const reviewRating = watch('rating')

  useEffect(() => {
    api.get(`/products/${id}`).then((res) => setProduct(res.data)).catch(() => {}).finally(() => setLoading(false))
  }, [id])

  const handleAddToCart = async () => {
    if (!product) return
    try {
      await addItem(product.id)
      toast.success('Added to cart!')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add to cart')
    }
  }

  const onSubmitReview = async (data) => {
    try {
      const res = await api.post(`/reviews/product/${id}`, { rating: data.rating, comment: data.comment })
      setProduct((prev) => ({
        ...prev,
        reviews: [res.data, ...(prev.reviews || [])],
        avgRating: ((prev.avgRating || 0) * (prev._count?.reviews || 0) + data.rating) / ((prev._count?.reviews || 0) + 1),
      }))
      reset()
      toast.success('Review submitted! Awaiting approval.')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit review')
    }
  }

  if (loading) return <SkeletonDetail />
  if (!product) return <div className="text-center py-20 text-gray-500">Product not found</div>

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid md:grid-cols-2 gap-8">
        <ProductPreview product={product} />

        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded">{product.productType?.name}</span>
            {product.featured && <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">Featured</span>}
          </div>
          <h1 className="text-3xl font-bold mb-4">{product.name}</h1>
          <p className="text-gray-600 mb-6">{product.description}</p>

          <div className="flex items-center gap-4 mb-6">
            <span className="text-3xl font-bold text-indigo-600">{formatCurrency(product.price)}</span>
            {product.avgRating > 0 && (
              <span className="flex items-center text-sm text-yellow-500">
                <Star className="w-5 h-5 fill-current" /> {product.avgRating?.toFixed(1)} ({product._count?.reviews || 0} reviews)
              </span>
            )}
          </div>

          <div className="space-y-3 mb-6">
            {product.fileSize && <p className="text-sm text-gray-500">File size: {(product.fileSize / 1024 / 1024).toFixed(1)} MB</p>}
            <p className="text-sm text-gray-500">Download limit: {product.downloadLimit} downloads</p>
            <p className="text-sm text-gray-500">Published: {formatDate(product.publishedAt)}</p>
          </div>

          <button onClick={handleAddToCart}
            className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition flex items-center justify-center">
            <ShoppingCart className="w-5 h-5 mr-2" /> Add to Cart
          </button>

          {product.vendor && (
            <div className="mt-6 p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                  <User className="w-6 h-6 text-indigo-600" />
                </div>
                <div>
                  <Link to={`/stores/${product.vendor.storeSlug}`} className="font-semibold hover:text-indigo-600">
                    {product.vendor.storeName}
                  </Link>
                  <p className="text-sm text-gray-500">{product.vendor._count?.products || 0} products</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <section className="mt-12">
        <h2 className="text-xl font-bold mb-6">Reviews ({product._count?.reviews || 0})</h2>

        {isAuthenticated() && (
          <form onSubmit={handleReviewSubmit(onSubmitReview)} className="bg-white border rounded-xl p-6 mb-6">
            <h3 className="font-semibold mb-3">Write a Review</h3>
            <div className="mb-3">
              <label className="block text-sm text-gray-600 mb-1">Rating</label>
              <StarRating value={reviewRating} onChange={(v) => setValue('rating', v)} />
              {reviewErrors.rating && <p className="text-red-500 text-xs mt-1">{reviewErrors.rating.message}</p>}
            </div>
            <div className="mb-3">
              <label className="block text-sm text-gray-600 mb-1">Comment (optional)</label>
              <textarea {...register('comment')}
                placeholder="Share your experience with this product..."
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500" rows={3} />
              {reviewErrors.comment && <p className="text-red-500 text-xs mt-1">{reviewErrors.comment.message}</p>}
            </div>
            <button type="submit" disabled={submittingReview}
              className="bg-indigo-600 text-white px-6 py-2 rounded-lg text-sm hover:bg-indigo-700 disabled:opacity-50">
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        )}

        {product.reviews?.length > 0 ? (
          <div className="space-y-4">
            {product.reviews.map((review) => (
              <div key={review.id} className="bg-white border rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{review.user?.name}</span>
                    <StarRating value={review.rating} />
                  </div>
                  <span className="text-xs text-gray-400">{formatDate(review.createdAt)}</span>
                </div>
                {review.comment && <p className="text-gray-600 text-sm">{review.comment}</p>}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No reviews yet. Be the first to review!</p>
        )}
      </section>
    </div>
  )
}
