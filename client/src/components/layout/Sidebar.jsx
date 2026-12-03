import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  LayoutDashboard,
  User,
  FileText,
  CheckSquare,
  Map,
  TrendingUp,
  Briefcase,
  Target,
  LogOut,
  Sun,
  Moon,
  X
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import MentoraLogo from '../MentoraLogo'

export const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/profile', label: 'Profile', icon: User },
  { path: '/resume', label: 'Resume', icon: FileText },
  { path: '/quiz', label: 'Skill quiz', icon: CheckSquare },
  { path: '/roadmap', label: 'Roadmap', icon: Map },
  { path: '/progress', label: 'Progress', icon: TrendingUp },
  { path: '/jobs', label: 'Jobs', icon: Briefcase },
  { path: '/job-fit', label: 'Job fit', icon: Target }
]

const Sidebar = ({ mobileOpen, onClose, returnFocusRef }) => {
  const location = useLocation()
  const navigate = useNavigate()
  const { currentUser, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const drawerRef = useRef(null)
  const closeButtonRef = useRef(null)
  const wasOpenRef = useRef(false)

  useEffect(() => {
    if (!mobileOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false
        returnFocusRef?.current?.focus()
      }
      return undefined
    }

    wasOpenRef.current = true
    closeButtonRef.current?.focus()

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key !== 'Tab' || !drawerRef.current) return

      const focusable = drawerRef.current.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [mobileOpen, onClose, returnFocusRef])

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/login')
    } catch (err) {
      console.error('Logout error:', err)
      toast.error('Failed to sign out. Please try again.')
    }
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/45 z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        ref={drawerRef}
        aria-label="Main navigation"
        className={`w-60 bg-surface h-screen fixed left-0 top-0 flex flex-col border-r border-line z-50 transition-transform duration-150 ease-out lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-2">
          <Link to="/dashboard" onClick={onClose} className="flex items-center gap-2.5 text-ink">
            <MentoraLogo className="h-6 w-6 text-accent" />
            <span className="font-serif text-lg font-medium tracking-tight">Mentora</span>
          </Link>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="lg:hidden w-11 h-11 -mr-2 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors duration-150"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 py-3 overflow-y-auto">
          <ul className="space-y-0.5 px-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = location.pathname === item.path
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={onClose}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-3 px-3 py-2.5 min-h-[44px] sm:min-h-[40px] text-sm transition-colors duration-150 ease-out border-l-2 rounded-r-lg ${
                      active
                        ? 'border-accent text-accent bg-accent/5 font-medium'
                        : 'border-transparent text-muted hover:text-ink hover:bg-subtle'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.75} />
                    <span>{item.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Footer: User, Theme Toggle, Sign Out */}
        <div className="p-3 border-t border-line space-y-1">
          {currentUser?.email && (
            <p className="px-3 py-1.5 text-xs text-muted truncate" title={currentUser.email}>
              {currentUser.email}
            </p>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center gap-3 px-3 py-2 min-h-[44px] sm:min-h-[38px] rounded-lg text-sm text-muted hover:text-ink hover:bg-subtle transition-colors duration-150"
          >
            {theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px]" strokeWidth={1.75} />
            ) : (
              <Moon className="w-[18px] h-[18px]" strokeWidth={1.75} />
            )}
            <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 min-h-[44px] sm:min-h-[38px] rounded-lg text-sm text-muted hover:text-danger hover:bg-subtle transition-colors duration-150"
          >
            <LogOut className="w-[18px] h-[18px]" strokeWidth={1.75} />
            <span>Log out</span>
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
