import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { products, productCategories } from '../data/products'
import type { Product } from '../data/products'

export function Ecommerce() {
  const [category, setCategory] = useState<string | null>(null)
  const filtered = category ? products.filter((p) => p.category === category) : products

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <h1 className="text-3xl font-bold text-pashu-brown">Poultry E-Commerce</h1>
      <p className="mt-2 text-pashu-brown/75">Buy feed, equipment, medicines, eggs, and chicks from verified sellers.</p>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategory(null)}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${!category ? 'bg-pashu-red text-white' : 'bg-pashu-yellow/50 text-pashu-brown hover:bg-pashu-yellow'}`}
        >
          All
        </button>
        {productCategories.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setCategory(c.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${category === c.key ? 'bg-pashu-red text-white' : 'bg-pashu-yellow/50 text-pashu-brown hover:bg-pashu-yellow'}`}
          >
            {c.icon} {c.label}
          </button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filtered.map((p, i) => (
          <Link key={p.id} to={`/ecommerce/${p.id}`}>
            <ProductCard product={p} index={i} />
          </Link>
        ))}
      </div>
    </motion.div>
  )
}

function ProductCard({ product, index }: { product: Product; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -4 }}
      className="rounded-2xl border border-pashu-brown/10 bg-pashu-white shadow-pashu overflow-hidden group"
    >
      <div className="aspect-[4/3] bg-pashu-yellow/20 overflow-hidden">
        <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-pashu-brown line-clamp-2">{product.name}</h3>
        <p className="text-sm text-pashu-brown/70 mt-1">{product.seller}</p>
        <p className="mt-2 text-pashu-brown/80 text-sm line-clamp-2">{product.description}</p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xl font-bold text-pashu-red">₹{product.price}</span>
          <span className="text-sm text-pashu-brown/60">/{product.unit}</span>
        </div>
        <div className="mt-2 flex items-center gap-2 text-sm">
          <span className="text-pashu-yellow">★</span>
          <span>{product.rating}</span>
          <span className="text-pashu-brown/60">({product.reviews})</span>
          {!product.inStock && <span className="text-pashu-red text-xs">Out of stock</span>}
        </div>
        <button
          type="button"
          disabled={!product.inStock}
          onClick={(e) => e.stopPropagation()}
          className="mt-3 w-full py-2 rounded-xl bg-pashu-red text-white font-medium hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Add to Cart
        </button>
      </div>
    </motion.div>
  )
}
