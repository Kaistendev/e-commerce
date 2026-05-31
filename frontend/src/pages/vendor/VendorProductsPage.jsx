import { useState, useEffect, useRef } from 'react'
import { Plus, Edit2, Trash2, Upload, FileIcon, CheckCircle } from 'lucide-react'
import api from '../../services/api'
import { formatCurrency, getStatusColor } from '../../utils/helpers'
import { SkeletonTable } from '../../components/ui/Skeleton'
import FocusTrap from '../../components/ui/FocusTrap'
import toast from 'react-hot-toast'

export default function VendorProductsPage() {
  useEffect(() => { document.title = 'My Products' }, [])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [types, setTypes] = useState([])
  const [form, setForm] = useState({ name: '', description: '', price: '', productTypeId: '', status: 'DRAFT' })
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)

  const fetchProducts = () => {
    setLoading(true)
    api.get('/vendors/products').then((res) => setProducts(res.data.products)).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchProducts()
    api.get('/product-types').then((res) => setTypes(res.data)).catch(() => {})
  }, [])

  const openCreate = () => {
    setEditing(null)
    setForm({ name: '', description: '', price: '', productTypeId: types[0]?.id || '', status: 'DRAFT' })
    setShowModal(true)
  }

  const openEdit = (product) => {
    setEditing(product)
    setForm({ name: product.name, description: product.description || '', price: product.price, productTypeId: product.productTypeId, status: product.status })
    setShowModal(true)
  }

  const handleSave = async () => {
    try {
      if (editing) {
        await api.put(`/products/${editing.id}`, form)
        toast.success('Product updated')
      } else {
        await api.post('/products', form)
        toast.success('Product created')
      }
      setShowModal(false)
      fetchProducts()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save product')
    }
  }

  const handleFileUpload = async (productId, file) => {
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      await api.post(`/products/${productId}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      toast.success('File uploaded')
      fetchProducts()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Archive this product?')) return
    try {
      await api.delete(`/products/${id}`)
      toast.success('Product archived')
      fetchProducts()
    } catch (err) {
      toast.error('Failed to archive')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">My Products</h1>
        <button onClick={openCreate} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Product
        </button>
      </div>

      {loading ? (
        <SkeletonTable rows={5} cols={6} />
      ) : (
        <div className="bg-white border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Name</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Type</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Price</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">File</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Status</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Sales</th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{p.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{p.productType?.name}</td>
                    <td className="px-4 py-3">{formatCurrency(p.price)}</td>
                    <td className="px-4 py-3">
                      {p.fileName ? (
                        <span className="flex items-center text-xs text-green-600 gap-1">
                          <CheckCircle className="w-3 h-3" /> {p.fileName}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">No file</span>
                      )}
                    </td>
                    <td className="px-4 py-3"><span className={`text-xs px-2 py-1 rounded ${getStatusColor(p.status)}`}>{p.status}</span></td>
                    <td className="px-4 py-3 text-sm">{p.totalSales || 0}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => openEdit(p)} className="p-1 text-gray-400 hover:text-indigo-600" aria-label={`Edit ${p.name}`}><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(p.id)} className="p-1 text-gray-400 hover:text-red-600 ml-2" aria-label={`Archive ${p.name}`}><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <FocusTrap>
          <div className="bg-white rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit Product' : 'New Product'}</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500" rows={3} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Price</label>
                  <input type="number" step="0.01" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Type</label>
                  <select value={form.productTypeId} onChange={(e) => setForm({ ...form, productTypeId: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500">
                    {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500">
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                </select>
              </div>

              {editing && (
                <div className="border-t pt-4 mt-4">
                  <h3 className="text-sm font-semibold mb-3">Product File</h3>
                  {editing.fileName && (
                    <div className="flex items-center gap-2 text-sm text-green-600 mb-2 bg-green-50 px-3 py-2 rounded-lg">
                      <FileIcon className="w-4 h-4" />
                      <span className="flex-1 truncate">{editing.fileName}</span>
                      {editing.fileSize && (
                        <span className="text-gray-500">{(editing.fileSize / 1024 / 1024).toFixed(1)} MB</span>
                      )}
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={(e) => {
                        const file = e.target.files[0]
                        if (file) handleFileUpload(editing.id, file)
                      }}
                      className="hidden"
                    />
                    <button onClick={() => fileInputRef.current?.click()} disabled={uploading}
                      className="flex items-center gap-2 px-4 py-2 border border-indigo-300 text-indigo-600 rounded-lg text-sm hover:bg-indigo-50 disabled:opacity-50">
                      <Upload className="w-4 h-4" /> {uploading ? 'Uploading...' : editing.fileName ? 'Replace File' : 'Upload File'}
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg">Cancel</button>
              <button onClick={handleSave} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Save</button>
            </div>
          </div>
          </FocusTrap>
        </div>
      )}
    </div>
  )
}
