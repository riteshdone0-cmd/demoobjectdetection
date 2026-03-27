import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import type { User } from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db, firebaseConfigured, firebaseInitError } from '../lib/firebase'

type RegisterPayload = {
  fullName: string
  farmName: string
  phone: string
  village: string
  district: string
  state: string
  email: string
  password: string
}

export type FarmerProfile = {
  fullName: string
  farmName: string
  phone: string
  village: string
  district: string
  state: string
  email: string
  role: 'farmer'
}

type AuthContextValue = {
  user: User | null
  profile: FarmerProfile | null
  loading: boolean
  firebaseReady: boolean
  setupMessage: string | null
  login: (email: string, password: string) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)
const DEMO_STORAGE_KEY = 'pashumitra_demo_farmer'
const DEMO_SESSION_KEY = 'pashumitra_demo_session'

type DemoFarmerRecord = FarmerProfile & { uid: string; password: string }

function isFirebaseConfigError(error: unknown) {
  const msg =
    typeof error === 'string'
      ? error
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message?: unknown }).message ?? '')
        : ''
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : ''
  const merged = `${code} ${msg}`.toLowerCase()
  return (
    merged.includes('auth/configuration-not-found') ||
    merged.includes('auth/operation-not-allowed') ||
    merged.includes('auth/unauthorized-domain')
  )
}

function restoreDemoFarmer() {
  const raw = localStorage.getItem(DEMO_STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as DemoFarmerRecord
  } catch {
    localStorage.removeItem(DEMO_STORAGE_KEY)
    return null
  }
}

function setDemoSession(uid: string) {
  localStorage.setItem(DEMO_SESSION_KEY, uid)
}

function clearDemoSession() {
  localStorage.removeItem(DEMO_SESSION_KEY)
}

function hasDemoSession(uid: string) {
  return localStorage.getItem(DEMO_SESSION_KEY) === uid
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<FarmerProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const firebaseReady = Boolean(firebaseConfigured && auth && db && !firebaseInitError)
  const setupMessage = !firebaseConfigured
              ? 'Firebase is not configured. Add Firebase keys in root .env or server/.env and restart.'
    : firebaseInitError
      ? `Firebase initialization failed: ${firebaseInitError}`
      : null

  useEffect(() => {
    if (!firebaseReady || !auth || !db) {
      const parsed = restoreDemoFarmer()
      if (parsed) {
        setUser({ uid: parsed.uid, email: parsed.email } as User)
        setProfile({
          fullName: parsed.fullName,
          farmName: parsed.farmName,
          phone: parsed.phone,
          village: parsed.village,
          district: parsed.district,
          state: parsed.state,
          email: parsed.email,
          role: 'farmer',
        })
      }
      setLoading(false)
      return
    }
    const authClient = auth
    const firestore = db

    void setPersistence(authClient, browserLocalPersistence).catch(() => {
      // Keep running; fallback/demo restoration below still works.
    })

    const unsub = onAuthStateChanged(authClient, async (currentUser) => {
      try {
        if (!currentUser) {
          const parsed = restoreDemoFarmer()
          if (parsed && hasDemoSession(parsed.uid)) {
            setUser({ uid: parsed.uid, email: parsed.email } as User)
            setProfile({
              fullName: parsed.fullName,
              farmName: parsed.farmName,
              phone: parsed.phone,
              village: parsed.village,
              district: parsed.district,
              state: parsed.state,
              email: parsed.email,
              role: 'farmer',
            })
            setLoading(false)
            return
          }
          setUser(null)
          setProfile(null)
          setLoading(false)
          return
        }

        clearDemoSession()
        setUser(currentUser)
        const farmerDoc = await getDoc(doc(firestore, 'farmers', currentUser.uid))
        if (farmerDoc.exists()) {
          setProfile(farmerDoc.data() as FarmerProfile)
        } else {
          setProfile(null)
        }
      } catch {
        setProfile(null)
      } finally {
        setLoading(false)
      }
    })

    return () => unsub()
  }, [firebaseReady])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      firebaseReady,
      setupMessage,
      login: async (email, password) => {
        const loginDemo = () => {
          const parsed = restoreDemoFarmer()
          if (!parsed) {
            throw new Error('Register first, then login.')
          }
          if (parsed.email !== email || parsed.password !== password) {
            throw new Error('Invalid email or password.')
          }
          setUser({ uid: parsed.uid, email: parsed.email } as User)
          setProfile({
            fullName: parsed.fullName,
            farmName: parsed.farmName,
            phone: parsed.phone,
            village: parsed.village,
            district: parsed.district,
            state: parsed.state,
            email: parsed.email,
            role: 'farmer',
          })
          setDemoSession(parsed.uid)
        }

        if (!firebaseReady || !auth) {
          loginDemo()
          return
        }
        try {
          await signInWithEmailAndPassword(auth, email, password)
        } catch (error) {
          if (isFirebaseConfigError(error)) {
            loginDemo()
            return
          }
          throw error
        }
      },
      register: async (payload) => {
        const saveDemo = () => {
          const uid = `demo_${Date.now()}`
          const demoRecord: DemoFarmerRecord = {
            uid,
            fullName: payload.fullName,
            farmName: payload.farmName,
            phone: payload.phone,
            village: payload.village,
            district: payload.district,
            state: payload.state,
            email: payload.email,
            role: 'farmer',
            password: payload.password,
          }
          localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoRecord))
          setUser({ uid, email: payload.email } as User)
          setProfile({
            fullName: payload.fullName,
            farmName: payload.farmName,
            phone: payload.phone,
            village: payload.village,
            district: payload.district,
            state: payload.state,
            email: payload.email,
            role: 'farmer',
          })
          setDemoSession(uid)
        }

        if (!firebaseReady || !auth || !db) {
          saveDemo()
          return
        }
        try {
          const authClient = auth
          const firestore = db
          const cred = await createUserWithEmailAndPassword(authClient, payload.email, payload.password)
          const docRef = doc(firestore, 'farmers', cred.user.uid)
          const data: FarmerProfile = {
            fullName: payload.fullName,
            farmName: payload.farmName,
            phone: payload.phone,
            village: payload.village,
            district: payload.district,
            state: payload.state,
            email: payload.email,
            role: 'farmer',
          }
          await setDoc(docRef, {
            ...data,
            createdAt: serverTimestamp(),
          })
        } catch (error) {
          if (isFirebaseConfigError(error)) {
            saveDemo()
            return
          }
          throw error
        }
      },
      logout: async () => {
        if (!firebaseReady || !auth) {
          localStorage.removeItem(DEMO_STORAGE_KEY)
          clearDemoSession()
          setUser(null)
          setProfile(null)
          return
        }
        localStorage.removeItem(DEMO_STORAGE_KEY)
        clearDemoSession()
        await signOut(auth)
      },
    }),
    [firebaseReady, loading, profile, setupMessage, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
