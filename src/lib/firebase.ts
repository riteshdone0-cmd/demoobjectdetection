import { initializeApp, getApps } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'

const fallbackFirebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
}

const firebaseConfig =
  typeof __FIREBASE_CONFIG__ !== 'undefined' && __FIREBASE_CONFIG__
    ? __FIREBASE_CONFIG__
    : fallbackFirebaseConfig

export const firebaseConfigured = Object.values(firebaseConfig).every((value) => Boolean(value))

let auth: Auth | null = null
let db: Firestore | null = null
let firebaseInitError: string | null = null

if (firebaseConfigured) {
  try {
    const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig)
    auth = getAuth(app)
    db = getFirestore(app)
  } catch (error) {
    firebaseInitError = String(error)
    console.error('Firebase initialization failed:', error)
  }
} else {
  console.warn('Firebase env is missing. Add Firebase keys in root .env or server/.env and restart.')
}

export { auth, db, firebaseInitError }
