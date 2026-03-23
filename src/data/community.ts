export type ForumPost = {
  id: string
  title: string
  author: string
  authorRole: string
  category: string
  replies: number
  views: number
  date: string
  excerpt: string
  tags: string[]
}

export const communityPosts: ForumPost[] = [
  { id: 'c1', title: 'Best feed brand for layers in North India?', author: 'Ramesh K.', authorRole: 'Farmer', category: 'Feeds & Nutrition', replies: 24, views: 456, date: '2024-02-20', excerpt: 'I am running a 5000-bird layer farm in UP. Currently using Brand X. Anyone tried alternatives? Budget around ₹50 per bird per month.', tags: ['feed', 'layers', 'north-india'] },
  { id: 'c2', title: 'Newcastle disease vaccination schedule', author: 'Dr. Smita R.', authorRole: 'Vet', category: 'Disease & Health', replies: 18, views: 892, date: '2024-02-19', excerpt: 'Sharing updated ND vaccination protocol for commercial layers. Day 1, Day 7, Week 6, and booster at 18 weeks.', tags: ['vaccination', 'newcastle', 'layers'] },
  { id: 'c3', title: 'Egg prices crashing in our region – how to cope?', author: 'Vijay M.', authorRole: 'Farmer', category: 'Market & Sales', replies: 42, views: 1234, date: '2024-02-18', excerpt: 'Egg prices dropped from ₹5.5 to ₹4.2 in 2 weeks. Anyone else facing this? What are you doing to manage costs?', tags: ['prices', 'eggs', 'market'] },
  { id: 'c4', title: 'Recommendations for low-cost brooder setup', author: 'Anil D.', authorRole: 'Farmer', category: 'Equipment', replies: 15, views: 567, date: '2024-02-17', excerpt: 'Starting with 200 chicks. Need cheap but effective brooder ideas. DIY options welcome.', tags: ['brooder', 'chicks', 'diy'] },
  { id: 'c5', title: 'Kadaknath vs Desi – which is more profitable?', author: 'Lakshman R.', authorRole: 'Farmer', category: 'Breeds & Breeding', replies: 31, views: 789, date: '2024-02-16', excerpt: 'I have land for free-range. Confused between Kadaknath and local desi. Input costs vs market demand?', tags: ['kadaknath', 'desi', 'free-range'] },
]
