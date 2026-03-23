export type Dealer = {
  id: string
  name: string
  company: string
  type: 'dealer' | 'bulk-buyer' | 'exporter'
  location: string
  state: string
  phone: string
  email: string
  minOrder: string
  maxCapacity: string
  dealingIn: string[]
  rating: number
  reviewCount: number
  reviews: { user: string; rating: number; comment: string; date: string }[]
}

export const dealers: Dealer[] = [
  {
    id: 'd1',
    name: 'Balaji Traders',
    company: 'Balaji Egg Traders Pvt Ltd',
    type: 'dealer',
    location: 'Namakkal, Tamil Nadu',
    state: 'Tamil Nadu',
    phone: '+91 98765 43220',
    email: 'balaji@eggtraders.com',
    minOrder: '5,000 eggs',
    maxCapacity: '1 lakh eggs/day',
    dealingIn: ['Eggs', 'Frozen poultry', 'Day-old chicks'],
    rating: 4.8,
    reviewCount: 45,
    reviews: [
      { user: 'Kumar F.', rating: 5, comment: 'Reliable dealer. Good rates and on-time payment.', date: '2024-01-18' },
      { user: 'Senthil M.', rating: 4, comment: 'Smooth transactions. Recommended.', date: '2024-02-02' },
    ],
  },
  {
    id: 'd2',
    name: 'Metro Fresh Foods',
    company: 'Metro Fresh Foods India',
    type: 'bulk-buyer',
    location: 'Mumbai, Maharashtra',
    state: 'Maharashtra',
    phone: '+91 98765 43221',
    email: 'procurement@metrofresh.in',
    minOrder: '10,000 eggs',
    maxCapacity: '50,000 eggs/day',
    dealingIn: ['Fresh eggs', 'Chicken'],
    rating: 4.6,
    reviewCount: 28,
    reviews: [
      { user: 'Raj P.', rating: 5, comment: 'Supplying to Metro for 2 years. Steady demand.', date: '2024-01-22' },
    ],
  },
  {
    id: 'd3',
    name: 'Export Pro Poultry',
    company: 'Export Pro Poultry LLP',
    type: 'exporter',
    location: 'Chennai, Tamil Nadu',
    state: 'Tamil Nadu',
    phone: '+91 98765 43222',
    email: 'exports@exportpropoultry.com',
    minOrder: '50,000 eggs',
    maxCapacity: '2 lakh eggs/day',
    dealingIn: ['Export-grade eggs', 'Frozen meat', 'Processed poultry'],
    rating: 4.9,
    reviewCount: 15,
    reviews: [
      { user: 'Farm Owner', rating: 5, comment: 'Export quality standards. Worth the effort.', date: '2024-02-08' },
    ],
  },
  {
    id: 'd4',
    name: 'Rural Hub Traders',
    company: 'Rural Hub',
    type: 'dealer',
    location: 'Indore, Madhya Pradesh',
    state: 'Madhya Pradesh',
    phone: '+91 98765 43223',
    email: 'ruralhub@gmail.com',
    minOrder: '2,000 eggs',
    maxCapacity: '25,000 eggs/day',
    dealingIn: ['Eggs', 'Chicks'],
    rating: 4.5,
    reviewCount: 62,
    reviews: [
      { user: 'Sunil K.', rating: 4, comment: 'Good for small farmers. Flexible minimum order.', date: '2024-01-30' },
    ],
  },
]
