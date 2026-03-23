import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { farms } from '../data/farms'

export function FarmListing() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <h1 className="text-3xl font-bold text-pashu-brown">Poultry Farm Listing</h1>
      <p className="mt-2 text-pashu-brown/75">Discover verified poultry farms across India. Click on a farm for detailed review, facilities, and contact.</p>
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {farms.map((farm, i) => (
          <motion.div
            key={farm.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
          >
            <Link to={`/farm-listing/${farm.id}`}>
              <div className="h-full p-6 rounded-2xl bg-pashu-white border-2 border-pashu-brown/10 shadow-pashu hover:border-pashu-red/40 hover:shadow-pashu-lg transition-all duration-300 group">
                <div className="flex justify-between items-start">
                  <div className="text-4xl">🏠</div>
                  {farm.verified && (
                    <span className="px-2 py-0.5 rounded-full bg-pashu-green/20 text-pashu-green text-xs font-medium">Verified</span>
                  )}
                </div>
                <h3 className="mt-3 text-lg font-bold text-pashu-brown group-hover:text-pashu-red transition-colors">{farm.name}</h3>
                <p className="mt-1 text-sm text-pashu-brown/70">{farm.location}, {farm.state}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-pashu-brown/75">
                  <span>{farm.totalBirds.toLocaleString()} birds</span>
                  <span>•</span>
                  <span>{farm.avgProduction}</span>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <span className="font-semibold text-pashu-brown">{farm.rating}</span>
                  <span className="text-pashu-brown/60 text-sm">({farm.reviewCount} reviews)</span>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-pashu-red font-semibold text-sm group-hover:gap-2 transition-all">
                  View detailed review →
                </span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}
