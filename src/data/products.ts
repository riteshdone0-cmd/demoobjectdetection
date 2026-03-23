export type Product = {
  id: string
  name: string
  category: 'feed' | 'equipment' | 'medicines' | 'eggs' | 'chicks' | 'others'
  price: number
  unit: string
  image: string
  seller: string
  rating: number
  reviews: number
  inStock: boolean
  description: string
}

export const productCategories = [
  { key: 'feed', label: 'Poultry Feed', icon: '🌾' },
  { key: 'equipment', label: 'Equipment', icon: '🔧' },
  { key: 'medicines', label: 'Medicines', icon: '💊' },
  { key: 'eggs', label: 'Eggs', icon: '🥚' },
  { key: 'chicks', label: 'Chicks', icon: '🐣' },
  { key: 'others', label: 'Others', icon: '📦' },
] as const

export const products: Product[] = [
  { id: 'p1', name: 'Layer Mash 50kg Bag', category: 'feed', price: 2450, unit: '50kg', image: 'https://images.unsplash.com/photo-1546445317-29f4545e9d53?w=400&h=300&fit=crop', seller: 'Anmol Feeds', rating: 4.7, reviews: 234, inStock: true, description: 'Complete layer feed for laying hens. 16% protein. Crumbled form.' },
  { id: 'p2', name: 'Broiler Starter Feed 25kg', category: 'feed', price: 1380, unit: '25kg', image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&h=300&fit=crop', seller: 'Godrej Agrovet', rating: 4.8, reviews: 189, inStock: true, description: 'Starter feed for broiler chicks 0-14 days. High protein.' },
  { id: 'p3', name: 'Automatic Nipple Drinker Set', category: 'equipment', price: 1250, unit: 'set of 10', image: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?w=400&h=300&fit=crop', seller: 'Poultry Equip India', rating: 4.5, reviews: 78, inStock: true, description: 'Stainless steel nipple drinkers. Reduces water wastage.' },
  { id: 'p4', name: 'Vitamin D3 Supplement 1L', category: 'medicines', price: 340, unit: '1L', image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&h=300&fit=crop', seller: 'Vet Care', rating: 4.6, reviews: 156, inStock: true, description: 'Liquid vitamin D3. Supports bone health and eggshell quality.' },
  { id: 'p5', name: 'Fresh Farm Eggs – 30 pcs', category: 'eggs', price: 180, unit: '30 eggs', image: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=400&h=300&fit=crop', seller: 'Green Valley Farm', rating: 4.9, reviews: 412, inStock: true, description: 'Farm-fresh eggs from free-range hens. Delivered same day.' },
  { id: 'p6', name: 'Day-Old Layer Chicks', category: 'chicks', price: 45, unit: 'per chick', image: 'https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?w=400&h=300&fit=crop', seller: 'Surya Hatchery', rating: 4.7, reviews: 89, inStock: true, description: 'Hybrid layer chicks. Min order 100. Vaccinated.' },
  { id: 'p7', name: 'Egg Incubator 96 Eggs', category: 'equipment', price: 8500, unit: '1 unit', image: 'https://images.unsplash.com/photo-1494412519320-aa613dfb7738?w=400&h=300&fit=crop', seller: 'Agri Tech', rating: 4.4, reviews: 34, inStock: true, description: 'Digital incubator. Auto turnover. Temp and humidity control.' },
  { id: 'p8', name: 'Coccidiostat 100g', category: 'medicines', price: 220, unit: '100g', image: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=400&h=300&fit=crop', seller: 'Pharma Poultry', rating: 4.5, reviews: 67, inStock: true, description: 'Preventive coccidiosis treatment. Mix with feed.' },
  { id: 'p9', name: 'Feed Trough 2m', category: 'equipment', price: 680, unit: '2m', image: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400&h=300&fit=crop', seller: 'Poultry Equip', rating: 4.3, reviews: 45, inStock: true, description: 'Galvanized feed trough. For 50-60 birds.' },
  { id: 'p10', name: 'Antibiotic Broad Spectrum', category: 'medicines', price: 175, unit: '100ml', image: 'https://images.unsplash.com/photo-1585432959449-b1c9c8cf30fe?w=400&h=300&fit=crop', seller: 'Vet Care', rating: 4.2, reviews: 112, inStock: true, description: 'For bacterial infections. Vet consultation recommended.' },
]
