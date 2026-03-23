import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { diseaseAlerts } from '../data/alerts'

export function DiseaseAlertDetail() {
  const { id } = useParams<{ id: string }>()
  const alert = diseaseAlerts.find((a) => a.id === id)

  if (!alert) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <p className="text-pashu-brown/80">Alert not found.</p>
        <Link to="/disease-alerts" className="text-pashu-red font-medium mt-2 inline-block">← Back to alerts</Link>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <Link to="/disease-alerts" className="text-pashu-red font-medium mb-6 inline-block">← Back to alerts</Link>
      <div className="p-6 sm:p-8 rounded-2xl border shadow-pashu bg-pashu-white">
        <span
          className={`inline-block px-2 py-0.5 rounded-full text-sm font-medium ${
            alert.severity === 'high' ? 'bg-pashu-red text-white' : alert.severity === 'medium' ? 'bg-amber-500 text-white' : 'bg-pashu-green/30 text-pashu-green'
          }`}
        >
          {alert.severity.toUpperCase()} ALERT
        </span>
        <h1 className="mt-4 text-2xl font-bold text-pashu-brown">{alert.title}</h1>
        <p className="mt-2 text-pashu-brown/70">{alert.region}, {alert.state} • {alert.date}</p>
        <p className="mt-4 text-lg font-medium text-pashu-brown">{alert.disease}</p>
        <p className="mt-4 text-pashu-brown/85 leading-relaxed">{alert.summary}</p>
        <div className="mt-6 p-4 rounded-xl bg-pashu-yellow/30 border border-pashu-brown/10">
          <h3 className="font-semibold text-pashu-brown">Advisory</h3>
          <p className="mt-2 text-pashu-brown/85">{alert.advisory}</p>
        </div>
        <div className="mt-4">
          <span className="text-pashu-brown/70 text-sm">Affected species: </span>
          <span className="text-pashu-brown">{alert.affectedSpecies.join(', ')}</span>
        </div>
      </div>
    </motion.div>
  )
}
