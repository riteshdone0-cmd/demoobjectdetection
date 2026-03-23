import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { dealers } from '../data/dealers'

export function DealerListing() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <h1 className="text-3xl font-bold text-pashu-brown">Dealer / Buyer Listing</h1>
      <p className="mt-2 text-pashu-brown/75">Connect with verified dealers and bulk buyers. Click for detailed review, order capacity, and contact.</p>
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        {dealers.map((dealer, i) => (
          <motion.div
            key={dealer.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
          >
            <Link to={`/dealers/${dealer.id}`}>
              <div className="h-full p-6 rounded-2xl bg-pashu-white border-2 border-pashu-brown/10 shadow-pashu hover:border-pashu-red/40 hover:shadow-pashu-lg transition-all duration-300 group">
                <span className="inline-flex px-2 py-0.5 rounded-full bg-pashu-red/10 text-pashu-red text-xs font-medium">
                  {dealer.type === 'dealer' ? 'Dealer' : dealer.type === 'bulk-buyer' ? 'Bulk Buyer' : 'Exporter'}
                </span>
                <h3 className="mt-3 text-lg font-bold text-pashu-brown group-hover:text-pashu-red transition-colors">{dealer.company}</h3>
                <p className="mt-1 text-sm text-pashu-brown/70">{dealer.name} • {dealer.location}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-pashu-brown/75">
                  <span>Min: {dealer.minOrder}</span>
                  <span>•</span>
                  <span>Capacity: {dealer.maxCapacity}</span>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <span className="font-semibold text-pashu-brown">{dealer.rating}</span>
                  <span className="text-pashu-brown/60 text-sm">({dealer.reviewCount} reviews)</span>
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
