import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { products } from '../data/products'

export function ProductDetail() {
  const { id } = useParams<{ id: string }>()
  const product = products.find((p) => p.id === id)

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <p className="text-pashu-brown/80">Product not found.</p>
        <Link to="/ecommerce" className="text-pashu-red font-medium mt-2 inline-block">← Back to marketplace</Link>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <Link to="/ecommerce" className="text-pashu-red font-medium mb-6 inline-block">← Back to marketplace</Link>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="aspect-square rounded-2xl overflow-hidden bg-pashu-yellow/20">
          <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-pashu-brown">{product.name}</h1>
          <p className="mt-2 text-pashu-brown/70">{product.seller}</p>
          <p className="mt-4 text-2xl font-bold text-pashu-red">₹{product.price} <span className="text-base font-normal text-pashu-brown/70">/ {product.unit}</span></p>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-pashu-yellow">★</span>
            <span>{product.rating}</span>
            <span className="text-pashu-brown/60">({product.reviews} reviews)</span>
          </div>
          <p className="mt-6 text-pashu-brown/85">{product.description}</p>
          <button
            type="button"
            disabled={!product.inStock}
            className="mt-6 w-full py-3 rounded-xl bg-pashu-red text-white font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </motion.div>
  )
}
