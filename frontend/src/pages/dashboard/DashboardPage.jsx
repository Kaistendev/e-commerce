import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Package, Star, User, Settings } from 'lucide-react'
import useAuthStore from '../../store/authStore'

export default function DashboardPage() {
  useEffect(() => { document.title = 'Dashboard' }, [])
  const { user } = useAuthStore()

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center">
          <User className="w-8 h-8 text-indigo-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">My Account</h1>
          <p className="text-gray-500">{user?.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Link to="/my-account/purchases" className="bg-white border rounded-xl p-6 hover:shadow-md transition">
          <Package className="w-10 h-10 text-indigo-600 mb-3" />
          <h3 className="font-semibold mb-1">My Purchases</h3>
          <p className="text-sm text-gray-500">View your digital purchases and download links</p>
        </Link>
      </div>
    </div>
  )
}
