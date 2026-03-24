import { motion } from 'framer-motion'
import { HeroSlider } from '../components/HeroSlider'
import { ModuleCard } from '../components/ModuleCard'
import { useI18n } from '../contexts/LanguageContext'

const modules = [
  {
    title: 'Poultry Farm Listing',
    description: 'List and discover poultry farms across India. Connect with verified farms.',
    icon: 'PF',
    to: '/farm-listing',
  },
  {
    title: 'Dealer / Buyer Listing',
    description: 'Find dealers and bulk buyers. Direct market access for farmers.',
    icon: 'DB',
    to: '/dealers',
  },
  {
    title: 'Community Forum',
    description: 'Discuss with fellow farmers. Share tips and get support.',
    icon: 'CF',
    to: '/community',
  },
  {
    title: 'Disease Alerts & Outbreak System',
    description: 'Real-time disease alerts and outbreak tracking for your region.',
    icon: 'AL',
    to: '/disease-alerts',
  },
  {
    title: 'Training Institutes',
    description: 'Learn from experts. Poultry farming courses and workshops.',
    icon: 'TR',
    to: '/training',
  },
  {
    title: 'Poultry E-Commerce',
    description: 'Buy feed, equipment, and sell produce through our marketplace.',
    icon: 'EC',
    to: '/ecommerce',
  },
  {
    title: 'Farmer Dashboard',
    description: 'Your farm at a glance. Birds, sales, analytics. Login required.',
    icon: 'FD',
    to: '/dashboard',
  },
  {
    title: 'Advanced Object Detection',
    description: 'Upload 4-5 farm angles, detect zone-wise issues, and get exact improvement actions.',
    icon: 'AI',
    to: '/multi-angle-analysis',
  },
  {
    title: 'AI Chatbot Module',
    description: 'Get instant answers on poultry care, diseases, and best practices.',
    icon: 'CB',
    to: '/chatbot',
  },
]

const benefits = [
  { icon: 'MA', title: 'Direct market access', desc: 'Connect with dealers and buyers without middlemen' },
  { icon: 'DA', title: 'Disease alert system', desc: 'Timely alerts for outbreaks in your area' },
  { icon: 'TS', title: 'Training support', desc: 'Free and paid training from experts' },
  { icon: 'RA', title: 'Real-time analytics', desc: 'Track birds, sales, and growth on dashboard' },
  { icon: 'CM', title: 'Community discussion', desc: 'Forum and peer support for Indian farmers' },
]

export function Home() {
  const { t } = useI18n()

  return (
    <div className="min-h-screen">
      <HeroSlider />

      <section id="modules" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 scroll-mt-20">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl md:text-4xl font-bold text-pashu-brown text-center"
        >
          {t('home.modulesTitle')}
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center text-pashu-brown/75 mt-3 max-w-2xl mx-auto"
        >
          {t('home.modulesSubtitle')}
        </motion.p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
          {modules.map((m, i) => (
            <ModuleCard key={m.to} {...m} index={i} />
          ))}
        </div>
      </section>

      <section className="bg-pashu-yellow/40 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div initial={{ opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              <h2 className="text-3xl font-bold text-pashu-brown">{t('home.aboutTitle')}</h2>
              <p className="mt-4 text-pashu-brown/85 leading-relaxed">{t('home.aboutParagraph1')}</p>
              <p className="mt-4 text-pashu-brown/85 leading-relaxed">{t('home.aboutParagraph2')}</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="rounded-2xl overflow-hidden shadow-pashu-lg bg-pashu-brown/5 border border-pashu-brown/10"
            >
              <div className="aspect-video bg-gradient-to-br from-pashu-green to-pashu-brown flex items-center justify-center text-6xl">
                PM
              </div>
              <p className="p-4 text-center text-pashu-brown/80 text-sm">Supporting Indian poultry farmers with digital tools</p>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl font-bold text-pashu-brown text-center"
        >
          {t('home.benefitsTitle')}
        </motion.h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mt-12">
          {benefits.map((b, i) => (
            <motion.div
              key={b.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              whileHover={{ y: -4 }}
              className="p-6 rounded-2xl bg-pashu-white border border-pashu-brown/10 shadow-pashu text-center"
            >
              <span className="text-2xl font-semibold text-pashu-red">{b.icon}</span>
              <h3 className="mt-3 font-semibold text-pashu-brown">{b.title}</h3>
              <p className="mt-2 text-sm text-pashu-brown/75">{b.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  )
}
