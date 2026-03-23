export type TrainingCourse = {
  id: string
  title: string
  institute: string
  duration: string
  mode: 'online' | 'offline' | 'hybrid'
  fee: number
  level: string
  description: string
  topics: string[]
  nextBatch: string
}

export const trainingCourses: TrainingCourse[] = [
  { id: 't1', title: 'Basics of Poultry Farming', institute: 'ICAR-National Institute of Poultry', duration: '5 days', mode: 'offline', fee: 2500, level: 'Beginner', description: 'Complete introduction to poultry farming: breeds, housing, feeding, and basic health.', topics: ['Breeds selection', 'Housing design', 'Feed management', 'Common diseases'], nextBatch: '2024-03-15' },
  { id: 't2', title: 'Layer Farm Management', institute: 'PashuMitra Academy', duration: '3 days', mode: 'online', fee: 999, level: 'Intermediate', description: 'Advanced layer management: lighting, nutrition, egg quality, and economics.', topics: ['Lighting programs', 'Phase feeding', 'Egg quality', 'Profit calculation'], nextBatch: '2024-03-01' },
  { id: 't3', title: 'Disease Prevention & Biosecurity', institute: 'State Animal Husbandry Dept', duration: '2 days', mode: 'offline', fee: 0, level: 'All', description: 'Free workshop on biosecurity, vaccination, and outbreak response.', topics: ['Biosecurity', 'Vaccination schedule', 'Outbreak response'], nextBatch: '2024-03-10' },
  { id: 't4', title: 'Feed & Nutrition for Poultry', institute: 'Poultry Nutrition Institute', duration: '4 days', mode: 'hybrid', fee: 4500, level: 'Intermediate', description: 'Feed formulation, nutrient requirements, and cost optimization.', topics: ['Nutrient requirements', 'Feed formulation', 'Alternate ingredients'], nextBatch: '2024-03-20' },
]
