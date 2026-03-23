import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { communityPosts } from '../data/community'

export function CommunityDetail() {
  const { id } = useParams<{ id: string }>()
  const post = communityPosts.find((p) => p.id === id)

  if (!post) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <p className="text-pashu-brown/80">Post not found.</p>
        <Link to="/community" className="text-pashu-red font-medium mt-2 inline-block">← Back to forum</Link>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <Link to="/community" className="text-pashu-red font-medium mb-6 inline-block">← Back to forum</Link>
      <div className="p-6 sm:p-8 rounded-2xl bg-pashu-white border border-pashu-brown/10 shadow-pashu">
        <span className="px-2 py-0.5 rounded-full bg-pashu-yellow text-pashu-brown text-sm font-medium">{post.category}</span>
        <h1 className="mt-4 text-2xl font-bold text-pashu-brown">{post.title}</h1>
        <p className="mt-2 text-pashu-brown/70">By {post.author} ({post.authorRole}) • {post.date}</p>
        <p className="mt-4 text-pashu-brown/85 leading-relaxed">{post.excerpt}</p>
        <p className="mt-4 text-pashu-brown/85">Full post content would appear here with replies. This is a sample detail view.</p>
        <div className="mt-6 flex gap-2">
          {post.tags.map((t) => (
            <span key={t} className="px-3 py-1 rounded-full bg-pashu-brown/10 text-pashu-brown/80 text-sm">{t}</span>
          ))}
        </div>
        <div className="mt-8 pt-6 border-t border-pashu-brown/10 text-sm text-pashu-brown/60">
          {post.replies} replies • {post.views} views
        </div>
      </div>
    </motion.div>
  )
}
