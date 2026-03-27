/// <reference types="vite/client" />

declare const __FIREBASE_CONFIG__:
  | {
      apiKey: string
      authDomain: string
      projectId: string
      storageBucket: string
      messagingSenderId: string
      appId: string
    }
  | undefined

declare module 'swiper/css'
declare module 'swiper/css/pagination'
declare module 'swiper/css/effect-fade'
