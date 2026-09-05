import { motion } from 'framer-motion'
import { PencilIcon, TrashIcon } from '@heroicons/react/24/outline'
import { useHabits } from '../../hooks/useHabits'
import HabitHeatmap from './HabitHeatmap'
import StreakIndicator from './StreakIndicator'

export default function HabitCard({ habit, onEdit, onDelete, index = 0 }) {
  const { toggleToday } = useHabits()

  const todayStr = new Date().toISOString().split('T')[0]
  const todayEntry = habit.completionHistory?.find(h => h.date === todayStr)
  const isDoneToday = todayEntry?.completed === true

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07, duration: 0.35 }}
      className={`rounded-2xl border p-5 transition-all ${
        isDoneToday ? 'border-green-500/30 bg-green-500/5' : 'border-gray-800 bg-gray-900'
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <h3 className={`font-semibold text-base truncate ${isDoneToday ? 'text-green-300' : 'text-white'}`}>
            {habit.name}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">{habit.frequency}</p>
        </div>
        <div className="flex items-center gap-1 ml-3">
          <button
            type="button"
            onClick={() => onEdit(habit)}
            className="rounded-lg p-1.5 text-gray-500 hover:text-gray-300 hover:bg-gray-800 transition-all"
          >
            <PencilIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(habit.id)}
            className="rounded-lg p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mb-4">
        <StreakIndicator streak={habit.streak || 0} />
      </div>

      <HabitHeatmap completionHistory={habit.completionHistory || []} />

      {/* FIX 3: type="button", onClick={() => toggleToday(habit.id)}, no form wrap */}
      <button
        type="button"
        onClick={() => toggleToday(habit.id)}
        className={`mt-4 w-full rounded-xl py-2.5 text-sm font-semibold transition-all active:scale-95 ${
          isDoneToday
            ? 'bg-green-600 text-white cursor-pointer hover:bg-green-700'
            : 'bg-gray-700 text-gray-300 cursor-pointer hover:bg-gray-600'
        }`}
      >
        {isDoneToday ? '✓ Done Today' : 'Mark as Done'}
      </button>
    </motion.div>
  )
}
