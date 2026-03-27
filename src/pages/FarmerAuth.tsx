import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'

type AuthMode = 'login' | 'register'

type RegisterForm = {
  fullName: string
  farmName: string
  phone: string
  village: string
  district: string
  state: string
  email: string
  password: string
}

const initialRegister: RegisterForm = {
  fullName: '',
  farmName: '',
  phone: '',
  village: '',
  district: '',
  state: '',
  email: '',
  password: '',
}

function mapFirebaseError(error: unknown) {
  const rawMessage =
    typeof error === 'string'
      ? error
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message?: unknown }).message ?? '')
        : ''
  const rawCode =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : ''
  const merged = `${rawCode} ${rawMessage}`.toLowerCase()

  if (merged.includes('firebase is not configured')) return rawMessage
  if (merged.includes('firebase initialization failed')) return rawMessage
  if (merged.includes('auth/invalid-credential')) return 'Invalid email or password.'
  if (merged.includes('auth/user-not-found')) return 'Farmer account not found.'
  if (merged.includes('auth/email-already-in-use')) return 'This email is already registered.'
  if (merged.includes('auth/weak-password')) return 'Password must be at least 6 characters.'
  if (merged.includes('auth/network-request-failed')) return 'Network issue. Check internet and retry.'
  if (merged.includes('auth/invalid-api-key') || merged.includes('auth/api-key-not-valid')) {
    return 'Firebase API key is invalid. Check your VITE_FIREBASE_API_KEY in .env.'
  }
  if (merged.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is disabled in Firebase. Enable it in Firebase Console > Authentication > Sign-in method.'
  }
  if (merged.includes('auth/configuration-not-found')) {
    return 'Firebase auth configuration not found. Enable Email/Password auth in Firebase Console, or continue in demo mode.'
  }
  if (merged.includes('auth/unauthorized-domain')) {
    return 'This domain is not authorized in Firebase. Add localhost to Authentication > Settings > Authorized domains.'
  }
  if (merged.includes('auth/invalid-email')) return 'Enter a valid email address.'
  if (merged.includes('auth/too-many-requests')) return 'Too many attempts. Please wait and try again.'
  if (rawMessage.trim()) return rawMessage
  return 'Something went wrong. Please try again.'
}

export function FarmerAuth() {
  const { login, register, user, profile, firebaseReady, setupMessage } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const redirectTo = useMemo(() => {
    const fromState = (location.state as { from?: string } | null)?.from
    return fromState || '/dashboard'
  }, [location.state])

  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [registerForm, setRegisterForm] = useState<RegisterForm>(initialRegister)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  if (user) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16">
        <div className="rounded-3xl border border-pashu-brown/10 bg-pashu-white p-8 shadow-pashu">
          <h1 className="text-3xl font-bold text-pashu-brown">Welcome, {profile?.fullName || 'Farmer'}</h1>
          <p className="mt-2 text-pashu-brown/75">You are already logged in.</p>
          <button
            type="button"
            onClick={() => navigate(redirectTo)}
            className="mt-6 rounded-xl bg-pashu-red px-5 py-3 text-white font-semibold hover:bg-pashu-red/90 transition-colors"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    )
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setPending(true)
    try {
      if (mode === 'login') {
        await login(email.trim(), password)
      } else {
        await register({
          ...registerForm,
          email: registerForm.email.trim(),
          password: registerForm.password,
        })
      }
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(mapFirebaseError(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="min-h-[85vh] bg-gradient-to-b from-[#fef9ef] to-[#f8f4ea] py-10">
      <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl bg-[#1f7a37] text-white p-8 shadow-xl flex flex-col justify-between"
        >
          <div>
            <p className="inline-flex items-center rounded-full bg-white/20 px-4 py-1 text-xs font-semibold">
              Farmer Secure Access
            </p>
            <h1 className="mt-5 text-3xl font-bold leading-tight">PashuMitra Farmer Registration & Login</h1>
            <p className="mt-4 text-white/90">
              Keep your farm records safe, track poultry modules, and access your account from any device.
            </p>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-white/10 p-4">Secure sign-in with Firebase</div>
            <div className="rounded-2xl bg-white/10 p-4">Farmer profile in Firestore</div>
            <div className="rounded-2xl bg-white/10 p-4">Mobile-friendly forms</div>
            <div className="rounded-2xl bg-white/10 p-4">Fast access to modules</div>
          </div>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={onSubmit}
          className="rounded-3xl border border-pashu-brown/10 bg-pashu-white p-6 sm:p-8 shadow-pashu"
        >
          {!firebaseReady && setupMessage && (
            <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
              {setupMessage}
              <div className="mt-1 font-medium">
                Add Firebase keys in root <code>.env</code> or <code>server/.env</code> and restart{' '}
                <code>npm run dev</code>.
              </div>
              <div className="mt-1">Until then, you can continue in demo mode.</div>
            </div>
          )}

          <div className="flex rounded-xl bg-[#f1ece3] p-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                mode === 'login' ? 'bg-white text-pashu-brown shadow' : 'text-pashu-brown/70'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                mode === 'register' ? 'bg-white text-pashu-brown shadow' : 'text-pashu-brown/70'
              }`}
            >
              Register
            </button>
          </div>

          <h2 className="mt-6 text-2xl font-bold text-pashu-brown">
            {mode === 'login' ? 'Farmer Login' : 'Create Farmer Account'}
          </h2>
          <p className="mt-1 text-sm text-pashu-brown/70">
            {mode === 'login' ? 'Enter email and password to continue.' : 'Fill details to register your farm account.'}
          </p>

          {mode === 'register' && (
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={registerForm.fullName}
                onChange={(e) => setRegisterForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="Full name"
                required
                className="rounded-xl border border-pashu-brown/20 px-4 py-3 outline-none focus:ring-2 focus:ring-[#1f7a37]/30"
              />
              <input
                value={registerForm.phone}
                onChange={(e) => setRegisterForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="Phone number"
                required
                className="rounded-xl border border-pashu-brown/20 px-4 py-3 outline-none focus:ring-2 focus:ring-[#1f7a37]/30"
              />
              <input
                value={registerForm.farmName}
                onChange={(e) => setRegisterForm((p) => ({ ...p, farmName: e.target.value }))}
                placeholder="Farm name"
                required
                className="rounded-xl border border-pashu-brown/20 px-4 py-3 outline-none focus:ring-2 focus:ring-[#1f7a37]/30"
              />
              <input
                value={registerForm.village}
                onChange={(e) => setRegisterForm((p) => ({ ...p, village: e.target.value }))}
                placeholder="Village"
                required
                className="rounded-xl border border-pashu-brown/20 px-4 py-3 outline-none focus:ring-2 focus:ring-[#1f7a37]/30"
              />
              <input
                value={registerForm.district}
                onChange={(e) => setRegisterForm((p) => ({ ...p, district: e.target.value }))}
                placeholder="District"
                required
                className="rounded-xl border border-pashu-brown/20 px-4 py-3 outline-none focus:ring-2 focus:ring-[#1f7a37]/30"
              />
              <input
                value={registerForm.state}
                onChange={(e) => setRegisterForm((p) => ({ ...p, state: e.target.value }))}
                placeholder="State"
                required
                className="rounded-xl border border-pashu-brown/20 px-4 py-3 outline-none focus:ring-2 focus:ring-[#1f7a37]/30"
              />
            </div>
          )}

          <div className="mt-4 space-y-3">
            <input
              type="email"
              value={mode === 'login' ? email : registerForm.email}
              onChange={(e) =>
                mode === 'login' ? setEmail(e.target.value) : setRegisterForm((p) => ({ ...p, email: e.target.value }))
              }
              placeholder="Email address"
              required
              className="w-full rounded-xl border border-pashu-brown/20 px-4 py-3 outline-none focus:ring-2 focus:ring-[#1f7a37]/30"
            />
            <input
              type="password"
              value={mode === 'login' ? password : registerForm.password}
              onChange={(e) =>
                mode === 'login'
                  ? setPassword(e.target.value)
                  : setRegisterForm((p) => ({ ...p, password: e.target.value }))
              }
              placeholder="Password"
              required
              minLength={6}
              className="w-full rounded-xl border border-pashu-brown/20 px-4 py-3 outline-none focus:ring-2 focus:ring-[#1f7a37]/30"
            />
          </div>

          {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={pending}
            className="mt-6 w-full rounded-xl bg-pashu-red py-3 font-semibold text-white transition hover:bg-pashu-red/90 disabled:opacity-60"
          >
            {pending
              ? 'Please wait...'
              : !firebaseReady
                ? mode === 'login'
                  ? 'Login (Demo Mode)'
                  : 'Register (Demo Mode)'
                : mode === 'login'
                  ? 'Login as Farmer'
                  : 'Create Farmer Account'}
          </button>
        </motion.form>
      </div>
    </div>
  )
}
