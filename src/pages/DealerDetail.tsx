import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { dealers } from '../data/dealers'

export function DealerDetail() {
  const { id } = useParams<{ id: string }>()
  const dealer = dealers.find((d) => d.id === id)

  if (!dealer) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center">
        <p className="text-pashu-brown/80">Dealer not found.</p>
        <Link to="/dealers" className="text-pashu-red font-medium mt-2 inline-block">← Back to listing</Link>
      </div>
    )
  }

  const typeLabel = dealer.type === 'dealer' ? 'Dealer' : dealer.type === 'bulk-buyer' ? 'Bulk Buyer' : 'Exporter'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <Link to="/dealers" className="text-pashu-red font-medium mb-6 inline-flex items-center gap-1">
        ← Back to dealer listing
      </Link>

      <div className="rounded-2xl border border-pashu-brown/10 bg-pashu-white shadow-pashu overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-pashu-brown/10 bg-pashu-yellow/20">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-pashu-brown">{dealer.company}</h1>
              <p className="text-pashu-brown/75 mt-1">{dealer.name} • {dealer.location}</p>
              <span className="inline-flex items-center gap-1 mt-2 px-2 py-0.5 rounded-full bg-pashu-red/20 text-pashu-red text-sm font-medium">
                {typeLabel}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-pashu-brown">{dealer.rating}</span>
              <span className="text-pashu-brown/70">({dealer.reviewCount} reviews)</span>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <section>
            <h2 className="text-lg font-semibold text-pashu-brown mb-3">Order Details</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div><span className="text-pashu-brown/60">Min Order</span><p className="font-medium">{dealer.minOrder}</p></div>
              <div><span className="text-pashu-brown/60">Max Capacity</span><p className="font-medium">{dealer.maxCapacity}</p></div>
              <div><span className="text-pashu-brown/60">State</span><p className="font-medium">{dealer.state}</p></div>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-pashu-brown mb-3">Dealing In</h2>
            <div className="flex flex-wrap gap-2">
              {dealer.dealingIn.map((d) => (
                <span key={d} className="px-3 py-1 rounded-full bg-pashu-green/20 text-pashu-green text-sm">{d}</span>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-pashu-brown mb-3">Contact</h2>
            <p className="text-pashu-brown/85">📞 {dealer.phone}</p>
            <p className="text-pashu-brown/85">✉️ {dealer.email}</p>
          </section>

          {dealer.reviews.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-pashu-brown mb-3">Reviews</h2>
              <div className="space-y-3">
                {dealer.reviews.map((r, i) => (
                  <div key={i} className="p-4 rounded-xl bg-pashu-yellow/20 border border-pashu-brown/10">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{r.user}</span>
                      <span className="text-pashu-yellow">★</span>
                      <span className="text-pashu-brown/70 text-sm">{r.date}</span>
                    </div>
                    <p className="mt-2 text-pashu-brown/85 text-sm">{r.comment}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </motion.div>
  )
}
