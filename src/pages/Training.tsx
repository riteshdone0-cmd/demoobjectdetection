import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { trainingCourses } from '../data/training'

export function Training() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <h1 className="text-3xl font-bold text-pashu-brown">Training Institutes</h1>
      <p className="mt-2 text-pashu-brown/75">Learn from experts. Poultry farming courses, workshops, and certification programs.</p>
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        {trainingCourses.map((course, i) => (
          <motion.div
            key={course.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
          >
            <Link to={`/training/${course.id}`}>
              <div className="h-full p-6 rounded-2xl bg-pashu-white border border-pashu-brown/10 shadow-pashu hover:border-pashu-red/30 hover:shadow-pashu-lg transition-all duration-300">
                <span className="inline-flex px-2 py-0.5 rounded-full bg-pashu-green/20 text-pashu-green text-xs font-medium">{course.mode}</span>
                <h3 className="mt-3 text-lg font-bold text-pashu-brown">{course.title}</h3>
                <p className="mt-1 text-sm text-pashu-brown/70">{course.institute}</p>
                <p className="mt-2 text-pashu-brown/80 text-sm line-clamp-2">{course.description}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                  <span>{course.duration}</span>
                  <span>•</span>
                  <span>{course.level}</span>
                  <span>•</span>
                  <span className="font-semibold text-pashu-red">{course.fee === 0 ? 'Free' : `₹${course.fee}`}</span>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-pashu-red font-semibold text-sm">
                  View course details →
                </span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}
