import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

type ModuleCardProps = {
  title: string
  description: string
  icon: string
  to: string
  index?: number
}

export function ModuleCard({ title, description, icon, to, index = 0 }: ModuleCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
      whileHover={{ y: -6, transition: { duration: 0.2 } }}
      className="group"
    >
      <Link to={to} className="block h-full">
        <div className="h-full p-6 rounded-2xl bg-pashu-red border-2 border-pashu-red/90 shadow-pashu hover:shadow-pashu-lg transition-all duration-300 text-white">
          <div className="w-14 h-14 rounded-xl bg-white/20 flex items-center justify-center text-3xl group-hover:scale-110 transition-transform duration-300">
            {icon}
          </div>
          <h3 className="mt-4 text-lg font-bold text-white">{title}</h3>
          <p className="mt-2 text-sm text-white/90 line-clamp-2">{description}</p>
          <span className="mt-4 inline-flex items-center gap-1 text-pashu-yellow font-semibold text-sm group-hover:gap-2 transition-all">
            Open Module
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </span>
        </div>
      </Link>
    </motion.div>
  )
}
