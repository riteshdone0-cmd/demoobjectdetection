export type Farm = {
  id: string
  name: string
  owner: string
  location: string
  state: string
  district: string
  totalBirds: number
  breeds: string[]
  verified: boolean
  phone: string
  email: string
  establishedYear: number
  avgProduction: string
  certifications: string[]
  facilities: string[]
  rating: number
  reviewCount: number
  reviews: { user: string; rating: number; comment: string; date: string }[]
}

export const farms: Farm[] = [
  {
    id: 'f1',
    name: 'Green Valley Poultry Farm',
    owner: 'Rajesh Kumar',
    location: 'Village Malanpur, Near Bhopal',
    state: 'Madhya Pradesh',
    district: 'Bhopal',
    totalBirds: 12500,
    breeds: ['White Leghorn', 'Rhode Island Red', 'Kadaknath'],
    verified: true,
    phone: '+91 98765 43210',
    email: 'rajesh.greenvalley@gmail.com',
    establishedYear: 2015,
    avgProduction: '8,500 eggs/day',
    certifications: ['NABARD Certified', 'FSSAI Approved'],
    facilities: ['Ventilated coops', 'Automated feeding', 'Biosecurity measures', 'Vet on call'],
    rating: 4.7,
    reviewCount: 34,
    reviews: [
      { user: 'Suresh P.', rating: 5, comment: 'Very professional farm. Clean facilities and healthy birds. Ordered 500 chicks.', date: '2024-01-15' },
      { user: 'Priya M.', rating: 4, comment: 'Good quality eggs. Regular supplier for our hotel.', date: '2024-02-01' },
    ],
  },
  {
    id: 'f2',
    name: 'Surya Poultry & Hatchery',
    owner: 'Vikram Singh',
    location: 'NH-44, Namakkal',
    state: 'Tamil Nadu',
    district: 'Namakkal',
    totalBirds: 28000,
    breeds: ['Commercial Layers', 'Broilers', 'Kuroiler'],
    verified: true,
    phone: '+91 98765 43211',
    email: 'surya.poultry@yahoo.co.in',
    establishedYear: 2008,
    avgProduction: '22,000 eggs/day',
    certifications: ['ISO 9001', 'GMP Certified'],
    facilities: ['Hatchery', 'Feed mill', 'Cold storage', '24/7 vet support'],
    rating: 4.9,
    reviewCount: 89,
    reviews: [
      { user: 'Murugan K.', rating: 5, comment: 'Best hatchery in Namakkal. Day-old chicks always healthy.', date: '2024-01-20' },
      { user: 'Lakshmi R.', rating: 5, comment: 'Consistent quality. We have been buying for 5 years.', date: '2024-02-10' },
    ],
  },
  {
    id: 'f3',
    name: 'Maharashtra Poultry Co.',
    owner: 'Anil Deshmukh',
    location: 'Chakan Industrial Area, Pune',
    state: 'Maharashtra',
    district: 'Pune',
    totalBirds: 45000,
    breeds: ['Commercial Layers', 'Broilers'],
    verified: true,
    phone: '+91 98765 43212',
    email: 'anil@mahpoultry.com',
    establishedYear: 2010,
    avgProduction: '38,000 eggs/day',
    certifications: ['FSSAI', 'NABARD'],
    facilities: ['Fully automated', 'Waste management', 'Solar panels', 'Training center'],
    rating: 4.6,
    reviewCount: 52,
    reviews: [
      { user: 'Deepak S.', rating: 4, comment: 'Large scale operation. Good for bulk orders.', date: '2024-01-25' },
    ],
  },
  {
    id: 'f4',
    name: 'Desi Kuku Farm',
    owner: 'Lakshman Reddy',
    location: 'Chittoor District',
    state: 'Andhra Pradesh',
    district: 'Chittoor',
    totalBirds: 6500,
    breeds: ['Desi Hens', 'Kadaknath', 'Aseel'],
    verified: false,
    phone: '+91 98765 43213',
    email: 'desikuku@gmail.com',
    establishedYear: 2019,
    avgProduction: '2,000 eggs/day',
    certifications: [],
    facilities: ['Free-range area', 'Organic feed', 'Traditional rearing'],
    rating: 4.4,
    reviewCount: 18,
    reviews: [
      { user: 'Venkat R.', rating: 5, comment: 'Authentic desi eggs. Tastes different from commercial.', date: '2024-02-05' },
    ],
  },
  {
    id: 'f5',
    name: 'Punjab Egg Farms',
    owner: 'Gurpreet Singh',
    location: 'Ludhiana – Jalandhar Highway',
    state: 'Punjab',
    district: 'Ludhiana',
    totalBirds: 32000,
    breeds: ['White Leghorn', 'Commercial Layers'],
    verified: true,
    phone: '+91 98765 43214',
    email: 'gurpreet@punjabegg.in',
    establishedYear: 2012,
    avgProduction: '27,000 eggs/day',
    certifications: ['FSSAI', 'Export Ready'],
    facilities: ['Modern coops', 'Feed silos', 'Packaging unit'],
    rating: 4.8,
    reviewCount: 67,
    reviews: [],
  },
]
