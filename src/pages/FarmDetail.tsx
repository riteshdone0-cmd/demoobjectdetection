import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { farms } from '../data/farms'

export function FarmDetail() {
  const { id } = useParams<{ id: string }>()
  const farm = farms.find((f) => f.id === id)

  if (!farm) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center">
        <p className="text-pashu-brown/80">Farm not found.</p>
        <Link to="/farm-listing" className="text-pashu-red font-medium mt-2 inline-block">← Back to listing</Link>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <Link to="/farm-listing" className="text-pashu-red font-medium mb-6 inline-flex items-center gap-1">
        ← Back to farm listing
      </Link>

      <div className="rounded-2xl border border-pashu-brown/10 bg-pashu-white shadow-pashu overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-pashu-brown/10 bg-pashu-yellow/20">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-pashu-brown">{farm.name}</h1>
              <p className="text-pashu-brown/75 mt-1">{farm.location}, {farm.state}</p>
              {farm.verified && (
                <span className="inline-flex items-center gap-1 mt-2 px-2 py-0.5 rounded-full bg-pashu-green/20 text-pashu-green text-sm font-medium">
                  ✓ Verified
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-pashu-brown">{farm.rating}</span>
              <span className="text-pashu-brown/70">({farm.reviewCount} reviews)</span>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <section>
            <h2 className="text-lg font-semibold text-pashu-brown mb-3">Overview</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div><span className="text-pashu-brown/60">Owner</span><p className="font-medium">{farm.owner}</p></div>
              <div><span className="text-pashu-brown/60">Total Birds</span><p className="font-medium">{farm.totalBirds.toLocaleString()}</p></div>
              <div><span className="text-pashu-brown/60">Est. Year</span><p className="font-medium">{farm.establishedYear}</p></div>
              <div><span className="text-pashu-brown/60">Avg Production</span><p className="font-medium">{farm.avgProduction}</p></div>
              <div><span className="text-pashu-brown/60">District</span><p className="font-medium">{farm.district}</p></div>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-pashu-brown mb-3">Breeds</h2>
            <div className="flex flex-wrap gap-2">
              {farm.breeds.map((b) => (
                <span key={b} className="px-3 py-1 rounded-full bg-pashu-red/10 text-pashu-red text-sm">{b}</span>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-pashu-brown mb-3">Facilities</h2>
            <ul className="list-disc list-inside text-pashu-brown/85 space-y-1">
              {farm.facilities.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-pashu-brown mb-3">Contact</h2>
            <p className="text-pashu-brown/85">📞 {farm.phone}</p>
            <p className="text-pashu-brown/85">✉️ {farm.email}</p>
          </section>

          {farm.reviews.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-pashu-brown mb-3">Reviews</h2>
              <div className="space-y-3">
                {farm.reviews.map((r, i) => (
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
