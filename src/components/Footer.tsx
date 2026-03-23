import { Link } from 'react-router-dom'

const socialLinks = [
  { label: 'Facebook', href: '#', icon: '📘' },
  { label: 'Twitter', href: '#', icon: '🐦' },
  { label: 'YouTube', href: '#', icon: '▶️' },
]

export function Footer() {
  return (
    <footer className="bg-pashu-brown text-pashu-white mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 font-bold text-xl">
              <span aria-hidden>🐔</span>
              PashuMitra
            </div>
            <p className="mt-3 text-pashu-white/80 text-sm">
              Smart poultry farming platform for Indian farmers. Digital tools for disease alerts, market access, and community support.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-pashu-yellow">Quick Links</h3>
            <ul className="mt-3 space-y-2 text-sm text-pashu-white/80">
              <li><Link to="/home" className="hover:text-pashu-yellow transition-colors">Home</Link></li>
              <li><Link to="/farm-listing" className="hover:text-pashu-yellow transition-colors">Farm Listing</Link></li>
              <li><Link to="/dashboard" className="hover:text-pashu-yellow transition-colors">Dashboard</Link></li>
              <li><Link to="/chatbot" className="hover:text-pashu-yellow transition-colors">AI Chatbot</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-pashu-yellow">Contact</h3>
            <ul className="mt-3 space-y-2 text-sm text-pashu-white/80">
              <li>📞 +91 98765 43210</li>
              <li>✉️ support@pashumitra.in</li>
              <li>📍 For Indian Farmers 🇮🇳</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-pashu-yellow">Follow Us</h3>
            <div className="mt-3 flex gap-3">
              {socialLinks.map(({ label, href, icon }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="w-10 h-10 rounded-full bg-pashu-white/10 flex items-center justify-center hover:bg-pashu-red transition-colors text-lg"
                >
                  {icon}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-pashu-white/20 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-pashu-white/70">
          <p>Made for Indian Farmers 🇮🇳</p>
          <p>© {new Date().getFullYear()} PashuMitra. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
