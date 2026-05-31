import { useState, useEffect } from 'react'
import { CheckCircle, XCircle } from 'lucide-react'
import api from '../../services/api'
import { formatDate, getStatusColor } from '../../utils/helpers'
import toast from 'react-hot-toast'

export default function AdminUsersPage() {
  useEffect(() => { document.title = 'Manage Users' }, [])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [pendingVendors, setPendingVendors] = useState([])

  const fetchUsers = () => {
    setLoading(true)
    api.get('/admin/users').then((res) => {
      setUsers(res.data.users)
      setPendingVendors(res.data.users.filter((u) => u.role === 'VENDOR' && !u.vendorVerifiedAt))
    }).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => { fetchUsers() }, [])

  const approveVendor = async (id) => {
    try {
      await api.put(`/admin/vendors/${id}/approve`, { commissionRate: 10 })
      toast.success('Vendor approved!')
      fetchUsers()
    } catch (err) {
      toast.error('Failed to approve')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold mb-8">Users</h1>

      {pendingVendors.length > 0 && (
        <div className="mb-8">
          <h2 className="font-semibold mb-4">Pending Vendor Approvals ({pendingVendors.length})</h2>
          <div className="space-y-3">
            {pendingVendors.map((vendor) => (
              <div key={vendor.id} className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium">{vendor.name}</p>
                  <p className="text-sm text-gray-500">{vendor.email} - Requested {formatDate(vendor.createdAt)}</p>
                </div>
                <button onClick={() => approveVendor(vendor.id)}
                  className="flex items-center gap-1 bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-green-700">
                  <CheckCircle className="w-4 h-4" /> Approve Vendor
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Name</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Email</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Role</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Store</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Joined</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Verified</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{user.name}</td>
                <td className="px-4 py-3 text-sm text-gray-500">{user.email}</td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-1 rounded ${getStatusColor(user.role)}`}>{user.role}</span></td>
                <td className="px-4 py-3 text-sm text-gray-500">{user.storeName || '-'}</td>
                <td className="px-4 py-3 text-sm text-gray-500">{formatDate(user.createdAt)}</td>
                <td className="px-4 py-3">
                  {user.vendorVerifiedAt ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <XCircle className="w-5 h-5 text-gray-300" />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  )
}
