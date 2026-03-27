import { motion } from 'framer-motion'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { useAuth } from '../contexts/AuthContext'

const revenueData = [
  { month: 'Jan', revenue: 42000 },
  { month: 'Feb', revenue: 48000 },
  { month: 'Mar', revenue: 51000 },
  { month: 'Apr', revenue: 45000 },
  { month: 'May', revenue: 62000 },
  { month: 'Jun', revenue: 58000 },
]

const diseaseData = [
  { name: 'Healthy', value: 92, color: '#4CAF50' },
  { name: 'Under observation', value: 5, color: '#FFF3CD' },
  { name: 'Reported', value: 3, color: '#C62828' },
]

const stats = [
  { label: 'Total Birds', value: '12,450', icon: '🐔', color: 'bg-pashu-brown' },
  { label: 'Sales (This Month)', value: '₹58,000', icon: '💰', color: 'bg-pashu-green' },
  { label: 'Disease Reports', value: '2', icon: '⚠️', color: 'bg-pashu-red' },
  { label: 'Growth %', value: '8.2%', icon: '📈', color: 'bg-pashu-green-light' },
]

export function Dashboard() {
  const { profile } = useAuth()
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <h1 className="text-3xl font-bold text-pashu-brown">Farmer Dashboard</h1>
      <p className="mt-1 text-pashu-brown/75">Login required for your data. Below is a sample layout with analytics.</p>
      {profile && (
        <div className="mt-4 rounded-2xl border border-pashu-brown/10 bg-pashu-white p-4 shadow-pashu">
          <p className="text-sm text-pashu-brown/80">
            Logged in farmer: <span className="font-semibold text-pashu-brown">{profile.fullName}</span>
          </p>
          <p className="text-sm text-pashu-brown/80">
            Farm: <span className="font-semibold text-pashu-brown">{profile.farmName}</span> | {profile.village}, {profile.district}, {profile.state}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="p-6 rounded-2xl bg-pashu-white border border-pashu-brown/10 shadow-pashu"
          >
            <div className={`w-12 h-12 rounded-xl ${s.color} flex items-center justify-center text-2xl text-white`}>
              {s.icon}
            </div>
            <p className="mt-3 text-2xl font-bold text-pashu-brown">{s.value}</p>
            <p className="text-sm text-pashu-brown/70">{s.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="p-6 rounded-2xl bg-pashu-white border border-pashu-brown/10 shadow-pashu">
          <h3 className="text-lg font-semibold text-pashu-brown mb-4">Revenue Overview</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6B4226" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6B4226" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#6B422620" />
                <XAxis dataKey="month" stroke="#6B4226" fontSize={12} />
                <YAxis stroke="#6B4226" fontSize={12} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip formatter={(v: number | string) => [`₹${String(v)}`, 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke="#6B4226" strokeWidth={2} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-pashu-white border border-pashu-brown/10 shadow-pashu">
          <h3 className="text-lg font-semibold text-pashu-brown mb-4">Disease Reports (Sample)</h3>
          <div className="h-72 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={diseaseData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }: { name: string; percent: number }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {diseaseData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number | string) => [String(v), 'Count']} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mt-8 p-6 rounded-2xl bg-pashu-white border border-pashu-brown/10 shadow-pashu">
        <h3 className="text-lg font-semibold text-pashu-brown mb-4">Sales Overview (Bar)</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#6B422620" />
              <XAxis dataKey="month" stroke="#6B4226" fontSize={12} />
              <YAxis stroke="#6B4226" fontSize={12} tickFormatter={(v) => `₹${v / 1000}k`} />
              <Tooltip formatter={(v: number | string) => [`₹${String(v)}`, 'Sales']} />
              <Bar dataKey="revenue" fill="#C62828" radius={[4, 4, 0, 0]} name="Sales" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  )
}
