import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { trainingCourses } from '../data/training'

export function TrainingDetail() {
  const { id } = useParams<{ id: string }>()
  const course = trainingCourses.find((c) => c.id === id)

  if (!course) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <p className="text-pashu-brown/80">Course not found.</p>
        <Link to="/training" className="text-pashu-red font-medium mt-2 inline-block">← Back to training</Link>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <Link to="/training" className="text-pashu-red font-medium mb-6 inline-block">← Back to training</Link>
      <div className="p-6 sm:p-8 rounded-2xl bg-pashu-white border border-pashu-brown/10 shadow-pashu">
        <span className="px-2 py-0.5 rounded-full bg-pashu-green/20 text-pashu-green text-sm font-medium">{course.mode}</span>
        <h1 className="mt-4 text-2xl font-bold text-pashu-brown">{course.title}</h1>
        <p className="mt-2 text-pashu-brown/70">{course.institute}</p>
        <p className="mt-4 text-pashu-brown/85 leading-relaxed">{course.description}</p>
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div><span className="text-pashu-brown/60 text-sm">Duration</span><p className="font-medium">{course.duration}</p></div>
          <div><span className="text-pashu-brown/60 text-sm">Level</span><p className="font-medium">{course.level}</p></div>
          <div><span className="text-pashu-brown/60 text-sm">Fee</span><p className="font-medium text-pashu-red">{course.fee === 0 ? 'Free' : `₹${course.fee}`}</p></div>
          <div><span className="text-pashu-brown/60 text-sm">Next Batch</span><p className="font-medium">{course.nextBatch}</p></div>
        </div>
        <div className="mt-6">
          <h3 className="font-semibold text-pashu-brown">Topics covered</h3>
          <ul className="mt-2 list-disc list-inside text-pashu-brown/85 space-y-1">
            {course.topics.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
        <button type="button" className="mt-8 px-6 py-3 bg-pashu-red text-white font-semibold rounded-xl hover:bg-red-700 transition-colors">
          Enroll Now
        </button>
      </div>
    </motion.div>
  )
}
