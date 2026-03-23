import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { communityPosts } from '../data/community'

export function Community() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <h1 className="text-3xl font-bold text-pashu-brown">Community Forum</h1>
      <p className="mt-2 text-pashu-brown/75">Discuss with fellow poultry farmers. Share tips, ask questions, and get support from the community.</p>
      <div className="mt-8 space-y-4">
        {communityPosts.map((post, i) => (
          <motion.div
            key={post.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
          >
            <Link to={`/community/${post.id}`}>
              <div className="p-6 rounded-2xl bg-pashu-white border border-pashu-brown/10 shadow-pashu hover:border-pashu-red/30 hover:shadow-pashu-lg transition-all duration-300">
                <div className="flex flex-wrap items-center gap-2 text-sm text-pashu-brown/70">
                  <span className="px-2 py-0.5 rounded-full bg-pashu-yellow text-pashu-brown font-medium">{post.category}</span>
                  <span>{post.author}</span>
                  <span>•</span>
                  <span>{post.authorRole}</span>
                  <span>•</span>
                  <span>{post.date}</span>
                </div>
                <h3 className="mt-2 text-lg font-semibold text-pashu-brown group-hover:text-pashu-red">{post.title}</h3>
                <p className="mt-2 text-pashu-brown/80 text-sm">{post.excerpt}</p>
                <div className="mt-3 flex items-center gap-4 text-sm text-pashu-brown/60">
                  <span>{post.replies} replies</span>
                  <span>{post.views} views</span>
                  <div className="flex gap-1">
                    {post.tags.slice(0, 3).map((t) => (
                      <span key={t} className="px-2 py-0.5 rounded bg-pashu-brown/10 text-pashu-brown/80 text-xs">{t}</span>
                    ))}
                  </div>
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}
