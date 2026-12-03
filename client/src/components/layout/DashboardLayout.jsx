import { useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Menu } from 'lucide-react'
import Sidebar, { NAV_ITEMS } from './Sidebar'
import MentoraLogo from '../MentoraLogo'

const DashboardLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const menuButtonRef = useRef(null)
  const location = useLocation()
  const activeItem = NAV_ITEMS.find(item => item.path === location.pathname)
  const pageTitle = activeItem?.label || 'Workspace'

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-accent focus:text-accent-fg focus:text-sm focus:font-medium"
      >
        Skip to content
      </a>
      <Sidebar
        mobileOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        returnFocusRef={menuButtonRef}
      />
      <div className="flex-1 lg:ml-60 min-w-0 flex flex-col">
        {/* Top breadcrumb / mobile bar */}
        <header className="sticky top-0 z-30 bg-surface border-b border-line px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
              className="lg:hidden w-11 h-11 -ml-2 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors duration-150"
            >
              <Menu className="w-5 h-5" strokeWidth={1.75} />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <MentoraLogo className="h-5 w-5 text-accent lg:hidden flex-shrink-0" />
              <span className="text-muted hidden sm:inline">Mentora</span>
              <span className="text-muted hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-medium text-ink truncate">{pageTitle}</span>
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
