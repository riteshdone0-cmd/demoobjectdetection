import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { diseaseAlerts } from '../data/alerts'

export function DiseaseAlerts() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <h1 className="text-3xl font-bold text-pashu-brown">Disease Alerts & Outbreak System</h1>
      <p className="mt-2 text-pashu-brown/75">Real-time disease and outbreak alerts for your region. Stay informed and protect your flock.</p>
      <div className="mt-8 space-y-4">
        {diseaseAlerts.map((alert, i) => (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
          >
            <Link to={`/disease-alerts/${alert.id}`}>
              <div
                className={`p-6 rounded-2xl border shadow-pashu hover:shadow-pashu-lg transition-all ${
                  alert.severity === 'high'
                    ? 'bg-red-50 border-pashu-red/30'
                    : alert.severity === 'medium'
                    ? 'bg-amber-50 border-amber-300/50'
                    : 'bg-pashu-yellow/30 border-pashu-brown/20'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-sm font-medium ${
                      alert.severity === 'high' ? 'bg-pashu-red text-white' : alert.severity === 'medium' ? 'bg-amber-500 text-white' : 'bg-pashu-green/30 text-pashu-green'
                    }`}
                  >
                    {alert.severity.toUpperCase()}
                  </span>
                  <span className="text-pashu-brown/70 text-sm">{alert.region}, {alert.state}</span>
                  <span className="text-pashu-brown/70 text-sm">• {alert.date}</span>
                </div>
                <h3 className="mt-2 text-lg font-semibold text-pashu-brown">{alert.title}</h3>
                <p className="mt-2 text-pashu-brown/80 text-sm">{alert.summary}</p>
                <p className="mt-2 text-sm font-medium text-pashu-brown">{alert.disease}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-pashu-red font-semibold text-sm">
                  View full advisory →
                </span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}
