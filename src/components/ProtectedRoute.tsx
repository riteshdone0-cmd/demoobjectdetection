import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="rounded-2xl border border-pashu-brown/10 bg-pashu-white p-8 text-pashu-brown shadow-pashu">
          Checking farmer session...
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/farmer-auth" state={{ from: location.pathname }} replace />
  }

  return <>{children}</>
}

