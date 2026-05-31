import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import api from '../../services/api'
import useAuthStore from '../../store/authStore'
import { storeSchema } from '../../utils/validators'
import toast from 'react-hot-toast'

export default function VendorStorePage() {
  useEffect(() => { document.title = 'Store Settings' }, [])
  const { user, setUser } = useAuthStore()
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(storeSchema),
  })

  useEffect(() => {
    if (user) {
      reset({ storeName: user.storeName || '', storeBio: user.storeBio || '' })
    }
  }, [user, reset])

  const onSubmit = async (data) => {
    try {
      const res = await api.put('/vendors/store', data)
      setUser({ ...user, ...res.data })
      toast.success('Store updated!')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update store')
    }
  }

  if (!user) return null

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold mb-8">Store Settings</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white border rounded-xl p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium mb-1">Store Name</label>
          <input type="text" {...register('storeName')}
            className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-indigo-500" />
          {errors.storeName && <p className="text-red-500 text-xs mt-1">{errors.storeName.message}</p>}
          <p className="text-xs text-gray-400 mt-1">Your public store name shown to customers</p>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Store Bio</label>
          <textarea {...register('storeBio')}
            className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-indigo-500" rows={4} />
          {errors.storeBio && <p className="text-red-500 text-xs mt-1">{errors.storeBio.message}</p>}
          <p className="text-xs text-gray-400 mt-1">Describe your store and what you sell</p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm font-medium mb-1">Your Store URL</p>
          <p className="text-sm text-indigo-600">/stores/{user.storeSlug || 'your-slug'}</p>
        </div>
        <button type="submit" className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700">
          Save Changes
        </button>
      </form>
    </div>
  )
}
