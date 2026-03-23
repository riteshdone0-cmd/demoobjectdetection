import { motion } from 'framer-motion'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import { farms } from '../data/farms'
import { dealers } from '../data/dealers'

const farmStats = farms.map((f) => ({ name: f.name.split(' ')[0], birds: f.totalBirds, production: parseInt(f.avgProduction.replace(/,/g, ''), 10) || 0 }))
const stateWise = farms.reduce((acc: Record<string, number>, f) => {
  acc[f.state] = (acc[f.state] || 0) + f.totalBirds
  return acc
}, {})
const stateData = Object.entries(stateWise).map(([name, value]) => ({ name, value }))
const COLORS = ['#C62828', '#6B4226', '#2E7D32', '#FFF3CD', '#4CAF50']

export function Admin() {
  const totalBirds = farms.reduce((s, f) => s + f.totalBirds, 0)
  const totalFarms = farms.length
  const totalDealers = dealers.length

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <div className="flex items-center gap-2 mb-8">
        <span className="text-2xl">📊</span>
        <h1 className="text-3xl font-bold text-pashu-brown">Admin Dashboard</h1>
      </div>
      <p className="text-pashu-brown/75 mb-8">Statistics across all registered farms and dealers. Use this view to analyze platform performance.</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
        <div className="p-6 rounded-2xl bg-pashu-red text-white">
          <p className="text-white/80 text-sm">Total Birds (All Farms)</p>
          <p className="text-3xl font-bold mt-1">{totalBirds.toLocaleString()}</p>
        </div>
        <div className="p-6 rounded-2xl bg-pashu-brown text-white">
          <p className="text-white/80 text-sm">Registered Farms</p>
          <p className="text-3xl font-bold mt-1">{totalFarms}</p>
        </div>
        <div className="p-6 rounded-2xl bg-pashu-green text-white">
          <p className="text-white/80 text-sm">Active Dealers</p>
          <p className="text-3xl font-bold mt-1">{totalDealers}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="p-6 rounded-2xl bg-pashu-white border border-pashu-brown/10 shadow-pashu">
          <h3 className="text-lg font-semibold text-pashu-brown mb-4">Birds per Farm</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={farmStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#6B422620" />
                <XAxis dataKey="name" stroke="#6B4226" fontSize={12} />
                <YAxis stroke="#6B4226" fontSize={12} />
                <Tooltip />
                <Bar dataKey="birds" fill="#C62828" radius={[4, 4, 0, 0]} name="Total Birds" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-pashu-white border border-pashu-brown/10 shadow-pashu">
          <h3 className="text-lg font-semibold text-pashu-brown mb-4">Birds by State</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stateData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {stateData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: unknown) => [v?.toLocaleString(), 'Birds']} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mt-8 p-6 rounded-2xl bg-pashu-white border border-pashu-brown/10 shadow-pashu">
        <h3 className="text-lg font-semibold text-pashu-brown mb-4">Farm Summary Table</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-pashu-brown/20">
                <th className="text-left py-3 px-2 font-semibold text-pashu-brown">Farm</th>
                <th className="text-left py-3 px-2 font-semibold text-pashu-brown">State</th>
                <th className="text-right py-3 px-2 font-semibold text-pashu-brown">Birds</th>
                <th className="text-left py-3 px-2 font-semibold text-pashu-brown">Production</th>
                <th className="text-left py-3 px-2 font-semibold text-pashu-brown">Verified</th>
              </tr>
            </thead>
            <tbody>
              {farms.map((f) => (
                <tr key={f.id} className="border-b border-pashu-brown/10 hover:bg-pashu-yellow/20">
                  <td className="py-3 px-2">{f.name}</td>
                  <td className="py-3 px-2">{f.state}</td>
                  <td className="py-3 px-2 text-right">{f.totalBirds.toLocaleString()}</td>
                  <td className="py-3 px-2">{f.avgProduction}</td>
                  <td className="py-3 px-2">{f.verified ? '✓' : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  )
}
