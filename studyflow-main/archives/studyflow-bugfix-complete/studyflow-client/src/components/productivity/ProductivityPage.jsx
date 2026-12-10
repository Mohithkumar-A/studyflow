import { useState } from 'react'
import { motion } from 'framer-motion'
import { useTasks } from '../../hooks/useTasks'
import { useHabits } from '../../hooks/useHabits'
import { useAuth } from '../../context/AuthContext'
import { useProductivity } from '../../hooks/useProductivity'
import { useStudyHours } from '../../hooks/useStudyHours'
import { analyzeProcrastination } from '../../utils/procrastDetector'
import { getScoreColor, getScoreLabel } from '../../utils/productivityCalc'
import ProgressRing from '../ui/ProgressRing'
import WeeklyProductivityChart from '../analytics/WeeklyProductivityChart'
import StudyHoursChart from './StudyHoursChart'
import toast from 'react-hot-toast'

const SEVERITY_STYLE = {
  high:   { bg: 'border-red-500/30 bg-red-500/8',    dot: 'bg-red-500' },
  medium: { bg: 'border-amber-500/30 bg-amber-500/8', dot: 'bg-amber-500' },
  low:    { bg: 'border-blue-500/30 bg-blue-500/8',   dot: 'bg-blue-500' },
}

export default function ProductivityPage() {
  const { tasks }   = useTasks()
  const { habits }  = useHabits()
  const { user }    = useAuth()
  const { score }   = useProductivity({ tasks, habits })
  const { todayHours, weeklyHours, totalWeekHours, streak, logHours, weeklyAverage } = useStudyHours()
  const insights    = analyzeProcrastination(tasks, habits)
  const color       = getScoreColor(score.total)

  const [studyInput, setStudyInput] = useState(String(todayHours || ''))

  const handleSaveHours = () => {
    const val = parseFloat(studyInput)
    if (isNaN(val) || val < 0 || val > 24) {
      toast.error('Enter a valid number between 0 and 24')
      return
    }
    logHours(val)
    toast.success('Study hours saved!')
  }

  const bars = [
    { label: 'Tasks Completed', value: score.tasksScore, color: '#2563EB', note: 'Weight: 40%' },
    { label: 'Habits Done',     value: score.habitsScore, color: '#7C3AED', note: 'Weight: 30%' },
    { label: 'Study Hours',     value: score.studyScore,  color: '#16A34A', note: 'Weight: 30%' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Productivity Score</h1>
        <p className="text-sm text-gray-400 mt-0.5">Your daily performance across tasks, habits, and study</p>
      </div>

      {/* Score card */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-gray-800 bg-gray-900 p-6 flex flex-col items-center gap-6 sm:flex-row"
      >
        <div className="flex flex-col items-center">
          <ProgressRing value={score.total} size={140} strokeWidth={12} color={color} />
          <p className="mt-3 text-sm font-bold text-gray-300">{getScoreLabel(score.total)}</p>
        </div>
        <div className="flex-1 w-full space-y-4">
          {bars.map(b => (
            <div key={b.label}>
              <div className="flex items-center justify-between mb-1">
                <div>
                  <span className="text-sm font-semibold text-gray-200">{b.label}</span>
                  <span className="text-xs text-gray-500 ml-2">{b.note}</span>
                </div>
                <span className="text-sm font-bold" style={{ color: b.color }}>{Math.round(b.value)}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-gray-800 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${b.value}%` }}
                  transition={{ duration: 1, ease: 'easeOut', delay: 0.2 }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: b.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Study Hours Tracker (FIX 6) */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="rounded-2xl border border-gray-800 bg-gray-900 p-5"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-400">Study Hours</h3>
          <div className="flex items-center gap-2 text-xs text-orange-400 font-semibold">
            🔥 {streak} day streak
          </div>
        </div>

        {/* Log today's hours */}
        <div className="flex items-end gap-3 mb-5">
          <div className="flex-1">
            <label className="label">How many hours did you study today?</label>
            <input
              type="number"
              min="0"
              max="24"
              step="0.5"
              value={studyInput}
              onChange={e => setStudyInput(e.target.value)}
              placeholder="e.g. 3.5"
              className="w-full rounded-xl border border-gray-700 bg-gray-800 px-4 py-2.5 text-sm text-gray-100 placeholder-gray-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <button
            type="button"
            onClick={handleSaveHours}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-all active:scale-95"
          >
            Save
          </button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="rounded-xl bg-gray-800 p-3 text-center">
            <p className="text-xs text-gray-500 mb-0.5">Today</p>
            <p className="font-display text-xl font-bold text-white">{todayHours}h</p>
          </div>
          <div className="rounded-xl bg-gray-800 p-3 text-center">
            <p className="text-xs text-gray-500 mb-0.5">This Week</p>
            <p className="font-display text-xl font-bold text-white">{totalWeekHours.toFixed(1)}h</p>
          </div>
          <div className="rounded-xl bg-gray-800 p-3 text-center">
            <p className="text-xs text-gray-500 mb-0.5">Daily Avg</p>
            <p className="font-display text-xl font-bold text-white">{weeklyAverage}h</p>
          </div>
        </div>

        <StudyHoursChart
          weeklyHours={weeklyHours}
          totalWeekHours={totalWeekHours}
          weeklyAverage={weeklyAverage}
        />
      </motion.div>

      {/* Weekly productivity trend */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="rounded-2xl border border-gray-800 bg-gray-900 p-5"
      >
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">Last 7 Days Trend</h3>
        <WeeklyProductivityChart userId={user?.id} />
      </motion.div>

      {/* Procrastination report */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <h2 className="font-display text-lg font-bold text-white mb-4">Procrastination Report</h2>
        {insights.length === 0 ? (
          <div className="rounded-2xl border border-green-500/25 bg-green-500/8 p-6 text-center">
            <p className="text-2xl mb-2">🎉</p>
            <p className="text-sm font-semibold text-green-300">No patterns detected!</p>
            <p className="text-xs text-gray-400 mt-1">Keep logging tasks and habits for analysis to appear.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {insights.map((ins, i) => {
              const style = SEVERITY_STYLE[ins.severity] || SEVERITY_STYLE.low
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.07 }}
                  className={`rounded-xl border px-4 py-4 ${style.bg}`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`mt-1.5 h-2 w-2 rounded-full flex-shrink-0 ${style.dot}`} />
                    <div>
                      <p className="text-sm font-bold text-gray-200">{ins.title}</p>
                      <p className="text-sm text-gray-300 mt-0.5">{ins.message}</p>
                      <p className="text-xs text-gray-400 mt-1.5 italic">💡 {ins.recommendation}</p>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        )}
      </motion.div>
    </div>
  )
}
