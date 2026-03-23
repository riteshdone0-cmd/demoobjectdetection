import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useI18n } from '../contexts/LanguageContext'

const navLinks = [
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
] as const

export function Navbar() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const { lang, setLang, t } = useI18n()

  return (
    <nav className="sticky top-0 z-50 w-full bg-pashu-white/95 backdrop-blur border-b border-pashu-brown/10 shadow-pashu">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/home" className="flex items-center gap-2 shrink-0">
            <span className="text-2xl" aria-hidden>🐔</span>
            <span className="font-bold text-xl text-pashu-brown">PashuMitra</span>
          </Link>

          {/* Desktop nav */}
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
            <div className="ml-4 flex items-center gap-1 rounded-full border border-pashu-brown/20 bg-pashu-yellow/40 px-1 py-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-0.5 rounded-full ${
                  lang === 'en' ? 'bg-pashu-brown text-white' : 'text-pashu-brown'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('mr')}
                className={`px-2 py-0.5 rounded-full ${
                  lang === 'mr' ? 'bg-pashu-brown text-white' : 'text-pashu-brown'
                }`}
              >
                MR
              </button>
            </div>
          </div>

          {/* Mobile menu button */}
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
                    location.pathname === to ? 'bg-pashu-red text-white' : highlight ? 'bg-pashu-brown text-white' : 'text-pashu-brown hover:bg-pashu-yellow'
                  }`}
                >
                  {t(key)}
                </Link>
              ))}
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold ${
                    lang === 'en' ? 'bg-pashu-brown text-white' : 'bg-pashu-yellow text-pashu-brown'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('mr')}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold ${
                    lang === 'mr' ? 'bg-pashu-brown text-white' : 'bg-pashu-yellow text-pashu-brown'
                  }`}
                >
                  मराठी
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
