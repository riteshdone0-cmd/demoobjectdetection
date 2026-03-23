import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, Pagination, EffectFade } from 'swiper/modules'
import { motion } from 'framer-motion'
import type { Swiper as SwiperType } from 'swiper'
import 'swiper/css'
import 'swiper/css/pagination'
import 'swiper/css/effect-fade'

const slides = [
  {
    title: 'Empowering Poultry Farmers',
    subtitle: 'Digital tools for better yields and market access',
    bg: 'linear-gradient(135deg, rgba(107,66,38,0.85) 0%, rgba(46,125,50,0.8) 100%)',
  },
  {
    title: 'Disease Monitoring & Alerts',
    subtitle: 'Stay ahead with real-time outbreak and health alerts',
    bg: 'linear-gradient(135deg, rgba(198,40,40,0.85) 0%, rgba(107,66,38,0.8) 100%)',
  },
  {
    title: 'Smart Buyer Connection',
    subtitle: 'Connect directly with dealers and bulk buyers',
    bg: 'linear-gradient(135deg, rgba(46,125,50,0.85) 0%, rgba(76,175,80,0.8) 100%)',
  },
  {
    title: 'Digital Farm Management',
    subtitle: 'Track birds, sales, and growth in one dashboard',
    bg: 'linear-gradient(135deg, rgba(107,66,38,0.9) 0%, rgba(46,125,50,0.85) 100%)',
  },
]

export function HeroSlider() {
  const swiperRef = useRef<SwiperType | null>(null)

  return (
    <section className="relative w-full h-[70vh] min-h-[420px] max-h-[700px] overflow-hidden rounded-b-3xl">
      <Swiper
        onSwiper={(sw: SwiperType) => { swiperRef.current = sw }}
        modules={[Autoplay, Pagination, EffectFade]}
        effect="fade"
        autoplay={{ delay: 4000, disableOnInteraction: false }}
        pagination={{ clickable: true }}
        loop
        className="h-full w-full"
      >
        {slides.map((slide, i) => (
          <SwiperSlide key={i}>
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                background: slide.bg,
                backgroundImage: `url(https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?w=1920&q=80), ${slide.bg}`,
                backgroundBlendMode: 'overlay',
              }}
            />
            <div className="relative h-full flex items-center justify-center text-center px-6">
              <div className="max-w-3xl">
                <motion.h1
                  key={`title-${i}`}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6 }}
                  className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-white drop-shadow-lg"
                >
                  {slide.title}
                </motion.h1>
                <motion.p
                  key={`sub-${i}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                  className="mt-4 text-lg sm:text-xl text-white/95"
                >
                  {slide.subtitle}
                </motion.p>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="mt-8"
                >
                  <Link
                    to="/home#modules"
                    className="inline-block px-8 py-4 bg-pashu-red hover:bg-red-700 text-white font-semibold rounded-xl shadow-lg btn-glow transition-all duration-300"
                  >
                    Explore Modules
                  </Link>
                </motion.div>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  )
}
