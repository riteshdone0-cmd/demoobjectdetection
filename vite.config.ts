import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const rootEnv = loadEnv(mode, process.cwd(), '')
  const serverEnv = loadEnv(mode, path.resolve(process.cwd(), 'server'), '')
  const mergedEnv = { ...rootEnv, ...serverEnv }

  const firebaseConfig = {
    apiKey: mergedEnv.VITE_FIREBASE_API_KEY || mergedEnv.FIREBASE_API_KEY || '',
    authDomain: mergedEnv.VITE_FIREBASE_AUTH_DOMAIN || mergedEnv.FIREBASE_AUTH_DOMAIN || '',
    projectId: mergedEnv.VITE_FIREBASE_PROJECT_ID || mergedEnv.FIREBASE_PROJECT_ID || '',
    storageBucket: mergedEnv.VITE_FIREBASE_STORAGE_BUCKET || mergedEnv.FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId:
      mergedEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || mergedEnv.FIREBASE_MESSAGING_SENDER_ID || '',
    appId: mergedEnv.VITE_FIREBASE_APP_ID || mergedEnv.FIREBASE_APP_ID || '',
  }

  return {
    plugins: [react()],
    define: {
      __FIREBASE_CONFIG__: JSON.stringify(firebaseConfig),
    },
    server: {
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
      },
    },
    optimizeDeps: {
      include: ['react-router-dom', 'framer-motion', 'swiper', 'recharts'],
    },
  }
})
