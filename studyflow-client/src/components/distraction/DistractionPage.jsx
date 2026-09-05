import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { PlusIcon, TrashIcon } from '@heroicons/react/24/outline'
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js'
import { Pie, Bar } from 'react-chartjs-2'
import { useAuth } from '../../context/AuthContext'
import { useLocalStorage } from '../../hooks/useLocalStorage'
import { Select } from '../ui/Input'
import Button from '../ui/Button'
import { formatDate, getLast7Days } from '../../utils/dateUtils'
import toast from 'react-hot-toast'

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const CATEGORIES = ['YouTube', 'Instagram', 'Gaming', 'Social Media', 'Other']
const CAT_COLORS = ['#dc2626','#f59e0b','#7c3aed','#2563eb','#6b7280']

const emptyForm = { category: 'YouTube', duration: '', date: new Date().toISOString().slice(0, 10) }

const chartOpts = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#9ca3af', font: { size: 11 } } },
    tooltip: { backgroundColor: '#1f2937', borderColor: '#374151', borderWidth: 1, titleColor: '#f9fafb', bodyColor: '#d1d5db' },
  },
}

export default function DistractionPage() {
  const { user } = useAuth()
  const [logs, setLogs] = useLocalStorage(`studyflow_distractions_${user?.id}`, [])
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const today = new Date().toISOString().slice(0, 10)
  const last7 = getLast7Days()

  const todayLogs = logs.filter(l => l.date === today)
  const weekLogs = logs.filter(l => last7.includes(l.date))

  const todayMinutes = todayLogs.reduce((s, l) => s + (parseInt(l.duration) || 0), 0)
  const weekMinutes = weekLogs.reduce((s, l) => s + (parseInt(l.duration) || 0), 0)

  const handleAdd = () => {
    const e = {}
    if (!form.duration || parseInt(form.duration) <= 0) e.duration = 'Enter valid minutes'
    setErrors(e)
    if (Object.keys(e).length) return

    const entry = { ...form, id: Date.now().toString(), duration: parseInt(form.duration) }
    setLogs([...logs, entry])
    setForm(emptyForm)
    toast.success('Distraction logged')
  }

  const handleDelete = (id) => setLogs(logs.filter(l => l.id !== id))

  // Pie: week breakdown by category
  const catMap = {}
  weekLogs.forEach(l => { catMap[l.category] = (catMap[l.category] || 0) + (parseInt(l.duration) || 0) })
  const pieData = {
    labels: Object.keys(catMap),
    datasets: [{ data: Object.values(catMap), backgroundColor: Object.keys(catMap).map(c => CAT_COLORS[CATEGORIES.indexOf(c)] || '#6b7280'), borderWidth: 0 }],
  }

  // Bar: daily totals last 7 days
  const dailyMap = {}
  last7.forEach(d => { dailyMap[d] = 0 })
  weekLogs.forEach(l => { dailyMap[l.date] = (dailyMap[l.date] || 0) + (parseInt(l.duration) || 0) })
  const barData = {
    labels: last7.map(d => { const dt = new Date(d); return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][dt.getDay()] }),
    datasets: [{ label: 'Minutes', data: last7.map(d => dailyMap[d] || 0), backgroundColor: 'rgba(220,38,38,0.75)', borderRadius: 6, borderSkipped: false }],
  }

  const fmtTime = (m) => m >= 60 ? `${Math.floor(m/60)}h ${m%60}m` : `${m}m`

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Distraction Tracker</h1>
        <p className="text-sm text-gray-400 mt-0.5">Awareness is the first step to reclaiming your focus</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-red-500/25 bg-red-500/8 p-4">
          <p className="text-xs text-gray-400 mb-1">Today's Distractions</p>
          <p className="font-display text-2xl font-bold text-red-300">{fmtTime(todayMinutes)}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="rounded-2xl border border-amber-500/25 bg-amber-500/8 p-4">
          <p className="text-xs text-gray-400 mb-1">This Week</p>
          <p className="font-display text-2xl font-bold text-amber-300">{fmtTime(weekMinutes)}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="rounded-2xl border border-green-500/25 bg-green-500/8 p-4 col-span-2 sm:col-span-1">
          <p className="text-xs text-gray-400 mb-1">If Cut 50%</p>
          <p className="font-display text-2xl font-bold text-green-300">+{fmtTime(Math.round(weekMinutes/2))} study</p>
        </motion.div>
      </div>

      {weekMinutes > 0 && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/8 px-4 py-3">
          <p className="text-sm text-amber-200">
            You spent <strong>{fmtTime(weekMinutes)}</strong> on distractions this week.
            Cutting by 50% = <strong>{fmtTime(Math.round(weekMinutes/2))}</strong> extra study hours.
          </p>
        </div>
      )}

      {/* Logger + Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Logger */}
        <div className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">Log Distraction</h3>
          <div className="space-y-3">
            <Select label="Category" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </Select>
            <div>
              <label className="label">Duration (minutes)</label>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="e.g. 30"
                value={form.duration}
                onChange={e => setForm(f => ({ ...f, duration: e.target.value }))}
                className="w-full rounded-xl border border-gray-700 bg-gray-800 px-4 py-2.5 text-sm text-gray-100 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
              {errors.duration && <p className="mt-1 text-xs text-red-400">{errors.duration}</p>}
            </div>
            <div>
              <label className="label">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                className="w-full rounded-xl border border-gray-700 bg-gray-800 px-4 py-2.5 text-sm text-gray-100 outline-none focus:border-blue-500"
              />
            </div>
            <Button variant="primary" onClick={handleAdd} className="w-full justify-center">
              <PlusIcon className="h-4 w-4" /> Log It
            </Button>
          </div>
        </div>

        {/* Pie chart */}
        <div className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">Weekly Breakdown</h3>
          {Object.keys(catMap).length === 0
            ? <p className="text-sm text-gray-500 text-center py-12">No data this week</p>
            : <div style={{ height: 200 }}><Pie data={pieData} options={{ ...chartOpts, plugins: { ...chartOpts.plugins, legend: { position: 'bottom', labels: { color: '#9ca3af', font: { size: 11 }, boxWidth: 12 } } } }} /></div>
          }
        </div>

        {/* Bar chart */}
        <div className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">Daily Minutes</h3>
          <div style={{ height: 200 }}>
            <Bar data={barData} options={{ ...chartOpts, plugins: { ...chartOpts.plugins, legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: { color: '#9ca3af' } }, y: { grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { color: '#9ca3af' } } } }} />
          </div>
        </div>
      </div>

      {/* Log table */}
      {logs.length > 0 && (
        <div className="rounded-2xl border border-gray-800 bg-gray-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-800">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-400">Distraction Log</h3>
          </div>
          <div className="divide-y divide-gray-800/50 max-h-72 overflow-y-auto">
            {[...logs].reverse().map(l => (
              <div key={l.id} className="flex items-center justify-between px-5 py-3 hover:bg-gray-800/30">
                <div>
                  <span className="text-sm font-medium text-gray-200">{l.category}</span>
                  <span className="text-xs text-gray-500 ml-3">{formatDate(l.date)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-red-400">{l.duration}m</span>
                  <button onClick={() => handleDelete(l.id)} className="text-gray-600 hover:text-red-400 transition-colors">
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
