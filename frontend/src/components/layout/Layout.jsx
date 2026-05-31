import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import Breadcrumbs from '../ui/Breadcrumbs'

export default function Layout() {
  const location = useLocation()
  const showBreadcrumbs = location.pathname !== '/'

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-0 focus:left-0 focus:z-50 focus:bg-indigo-600 focus:text-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" className="flex-1">
        {showBreadcrumbs && <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6"><Breadcrumbs /></div>}
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
