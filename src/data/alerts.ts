export type DiseaseAlert = {
  id: string
  title: string
  severity: 'high' | 'medium' | 'low'
  region: string
  state: string
  disease: string
  date: string
  summary: string
  advisory: string
  affectedSpecies: string[]
}

export const diseaseAlerts: DiseaseAlert[] = [
  { id: 'a1', title: 'Avian Influenza suspected in Kerala', severity: 'high', region: 'Alappuzha, Kottayam', state: 'Kerala', disease: 'Avian Influenza (H5N1)', date: '2024-02-22', summary: 'Suspected cases reported in backyard flocks. Culling and surveillance underway.', advisory: 'Avoid movement of birds. Report sick birds immediately. Follow biosecurity protocols.', affectedSpecies: ['Chicken', 'Duck'] },
  { id: 'a2', title: 'Newcastle Disease advisory – Maharashtra', severity: 'medium', region: 'Pune, Nashik', state: 'Maharashtra', disease: 'Newcastle Disease', date: '2024-02-21', summary: 'Isolated outbreaks in unvaccinated flocks. Vaccination coverage low in some areas.', advisory: 'Ensure all birds vaccinated. Booster doses if needed. Limit visitor access.', affectedSpecies: ['Chicken'] },
  { id: 'a3', title: 'Coccidiosis spike in Tamil Nadu', severity: 'low', region: 'Namakkal, Erode', state: 'Tamil Nadu', disease: 'Coccidiosis', date: '2024-02-20', summary: 'Seasonal rise in coccidiosis due to humidity. Mostly in young birds.', advisory: 'Add coccidiostat to feed. Keep litter dry. Consult vet for treatment.', affectedSpecies: ['Chicken'] },
  { id: 'a4', title: 'Fowl Pox cases – Gujarat', severity: 'medium', region: 'Anand, Kheda', state: 'Gujarat', disease: 'Fowl Pox', date: '2024-02-19', summary: 'Mosquito-borne. Cases in open sheds. No mortality but production drop.', advisory: 'Vaccinate. Use mosquito nets. Improve shed hygiene.', affectedSpecies: ['Chicken'] },
]
