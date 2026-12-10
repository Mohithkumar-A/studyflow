import { motion } from 'framer-motion'
import { BoltIcon } from '@heroicons/react/24/outline'
import { useTasks } from '../../hooks/useTasks'
import { useHabits } from '../../hooks/useHabits'
import { useProductivity } from '../../hooks/useProductivity'
import ProgressRing from '../ui/ProgressRing'
import { getScoreColor, getScoreLabel } from '../../utils/productivityCalc'

const card = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }

export default function ProductivityWidget() {
  const { tasks } = useTasks()
  const { habits } = useHabits()
  const { score } = useProductivity({ tasks, habits })
  const color = getScoreColor(score.total)

  const bars = [
    { label: 'Tasks', value: score.tasksScore, color: '#2563EB' },
    { label: 'Habits', value: score.habitsScore, color: '#7C3AED' },
    { label: 'Study', value: score.studyScore, color: '#16A34A' },
  ]

  return (
    <motion.div variants={card} className="rounded-2xl border border-gray-800 bg-gray-900 shadow-xl">
      <div className="flex items-center gap-2.5 border-b border-gray-800 px-5 py-4">
        <BoltIcon className="h-4 w-4 text-amber-400" />
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-300">Productivity</h3>
      </div>
      <div className="p-5 flex gap-5 items-center">
        <ProgressRing value={score.total} size={80} strokeWidth={7} color={color} />
        <div className="flex-1 space-y-2.5 min-w-0">
          <p className="text-xs font-bold text-gray-300">{getScoreLabel(score.total)}</p>
          {bars.map(b => (
            <div key={b.label}>
              <div className="flex justify-between mb-0.5">
                <span className="text-xs text-gray-500">{b.label}</span>
                <span className="text-xs font-semibold text-gray-300">{Math.round(b.value)}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-gray-800">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${b.value}%`, backgroundColor: b.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}
