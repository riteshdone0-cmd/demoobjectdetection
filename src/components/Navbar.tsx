import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useI18n } from '../contexts/LanguageContext'
import { useAuth } from '../contexts/AuthContext'

type NavLinkItem = {
  to: string
  key: string
  highlight?: boolean
}

const navLinks: NavLinkItem[] = [
  { to: '/home', key: 'nav.home' },
  { to: '/farm-listing', key: 'nav.farms' },
  { to: '/dealers', key: 'nav.dealers' },
  { to: '/community', key: 'nav.community' },
  { to: '/disease-alerts', key: 'nav.alerts' },
  { to: '/training', key: 'nav.training' },
  { to: '/ecommerce', key: 'nav.ecommerce' },
  { to: '/dashboard', key: 'nav.dashboard' },
  { to: '/chatbot', key: 'nav.chatbot' },
  { to: '/admin', key: 'nav.admin', highlight: true },
]

export function Navbar() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const { t } = useI18n()
  const { user, profile, logout } = useAuth()

  return (
    <nav className="sticky top-0 z-50 w-full bg-pashu-white/95 backdrop-blur border-b border-pashu-brown/10 shadow-pashu">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/home" className="flex items-center gap-2 shrink-0">
            <span className="text-2xl" aria-hidden>
              🐔
            </span>
            <span className="font-bold text-xl text-pashu-brown">PashuMitra</span>
          </Link>

          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map(({ to, key, highlight }) => (
              <Link
                key={to}
                to={to}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  location.pathname === to
                    ? 'bg-pashu-red text-white'
                    : highlight
                      ? 'bg-pashu-brown text-white hover:bg-pashu-brown/90'
                      : 'text-pashu-brown hover:bg-pashu-yellow'
                }`}
              >
                {t(key)}
              </Link>
            ))}
            {user ? (
              <div className="ml-3 flex items-center gap-2">
                <span className="text-xs text-pashu-brown/80 max-w-28 truncate">{profile?.fullName || 'Farmer'}</span>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="rounded-lg bg-pashu-red px-3 py-2 text-xs font-semibold text-white hover:bg-pashu-red/90"
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link
                to="/farmer-auth"
                className="ml-3 rounded-lg bg-[#1f7a37] px-3 py-2 text-xs font-semibold text-white hover:bg-[#17662e]"
              >
                Farmer Login
              </Link>
            )}
          </div>

          <button
            type="button"
            className="lg:hidden p-2 rounded-lg text-pashu-brown hover:bg-pashu-yellow"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label="Toggle menu"
          >
            {open ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden overflow-hidden border-t border-pashu-brown/10 bg-pashu-white"
          >
            <div className="px-4 py-3 flex flex-col gap-1">
              {navLinks.map(({ to, key, highlight }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setOpen(false)}
                  className={`px-4 py-3 rounded-lg text-sm font-medium ${
                    location.pathname === to
                      ? 'bg-pashu-red text-white'
                      : highlight
                        ? 'bg-pashu-brown text-white'
                        : 'text-pashu-brown hover:bg-pashu-yellow'
                  }`}
                >
                  {t(key)}
                </Link>
              ))}
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    void logout()
                    setOpen(false)
                  }}
                  className="mt-2 w-full rounded-lg bg-pashu-red py-2 text-sm font-semibold text-white"
                >
                  Logout ({profile?.fullName || 'Farmer'})
                </button>
              ) : (
                <Link
                  to="/farmer-auth"
                  onClick={() => setOpen(false)}
                  className="mt-2 block w-full rounded-lg bg-[#1f7a37] py-2 text-center text-sm font-semibold text-white"
                >
                  Farmer Login / Register
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}

