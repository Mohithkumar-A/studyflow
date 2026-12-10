import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { SparklesIcon } from '@heroicons/react/24/outline'
import { useHabits } from '../../hooks/useHabits'
import ProgressRing from '../ui/ProgressRing'
import EmptyState from '../ui/EmptyState'

const card = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }

export default function HabitRingWidget() {
  const { habits, isCompletedToday, toggleToday } = useHabits()
  const navigate = useNavigate()
  const completed = habits.filter(h => isCompletedToday(h)).length
  const pct = habits.length > 0 ? Math.round((completed / habits.length) * 100) : 0
  const color = pct >= 80 ? '#16A34A' : pct >= 50 ? '#F59E0B' : '#DC2626'

  return (
    <motion.div variants={card} className="rounded-2xl border border-gray-800 bg-gray-900 shadow-xl">
      <div className="flex items-center gap-2.5 border-b border-gray-800 px-5 py-4">
        <SparklesIcon className="h-4 w-4 text-purple-400" />
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-300">Habits Today</h3>
        <span className="ml-auto text-xs text-gray-500">{completed}/{habits.length}</span>
      </div>
      <div className="p-5">
        {habits.length === 0 ? (
          <EmptyState icon="🌱" message="No habits yet" buttonLabel="Add Habit" onButtonClick={() => navigate('/dashboard/habits')} />
        ) : (
          <div className="flex gap-4 items-start">
            <ProgressRing value={pct} size={88} strokeWidth={8} color={color} />
            <div className="flex-1 space-y-1.5 min-w-0">
              {habits.slice(0, 5).map(habit => {
                const done = isCompletedToday(habit)
                return (
                  <button
                    key={habit.id}
                    onClick={() => toggleToday(habit.id)}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-gray-800/60 transition-colors"
                  >
                    <span className={`h-3 w-3 rounded-full flex-shrink-0 border-2 transition-all ${done ? 'bg-green-500 border-green-500' : 'border-gray-600'}`} />
                    <span className={`text-xs font-medium truncate ${done ? 'text-gray-500 line-through' : 'text-gray-300'}`}>
                      {habit.name}
                    </span>
                    {habit.streak > 0 && (
                      <span className="ml-auto text-xs text-orange-400 flex-shrink-0">🔥{habit.streak}</span>
                    )}
                  </button>
                )
              })}
              {habits.length > 5 && <p className="text-xs text-gray-600 pl-2">+{habits.length - 5} more</p>}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}
