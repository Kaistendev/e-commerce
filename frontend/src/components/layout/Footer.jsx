import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="bg-white border-t mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="text-lg font-bold text-indigo-600 mb-2">DigitalMarket</h3>
            <p className="text-gray-500 text-sm">Multi-vendor marketplace for digital products. Buy and sell PDFs, videos, courses, software, and more.</p>
          </div>
          <div>
            <h4 className="font-semibold text-gray-900 mb-2">Quick Links</h4>
            <div className="space-y-1">
              <Link to="/catalog" className="block text-sm text-gray-500 hover:text-indigo-600">Catalog</Link>
              <Link to="/cart" className="block text-sm text-gray-500 hover:text-indigo-600">Cart</Link>
              <Link to="/login" className="block text-sm text-gray-500 hover:text-indigo-600">Sign In</Link>
            </div>
          </div>
          <div>
            <h4 className="font-semibold text-gray-900 mb-2">Product Types</h4>
            <div className="space-y-1">
              {['pdf', 'video', 'course', 'audio', 'software', 'ebook', 'template'].map(type => (
                <Link key={type} to={`/type/${type}`} className="block text-sm text-gray-500 hover:text-indigo-600 capitalize">
                  {type}
                </Link>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-8 pt-4 border-t text-center text-sm text-gray-400">
          &copy; {new Date().getFullYear()} DigitalMarket. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
