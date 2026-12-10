import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { ClipboardDocumentListIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
import { CheckCircleIcon as CheckCircleSolid } from '@heroicons/react/24/solid'
import { useTasks } from '../../hooks/useTasks'
import Badge from '../ui/Badge'
import EmptyState from '../ui/EmptyState'
import { formatTime } from '../../utils/dateUtils'

const card = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }

const PRIORITY_BORDER = {
  high:   'border-l-4 border-l-red-500',
  medium: 'border-l-4 border-l-amber-500',
  low:    'border-l-4 border-l-green-500',
}

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }

export default function TodayTasksWidget() {
  const { getTodayTasks, toggleComplete } = useTasks()
  const navigate = useNavigate()
  const todayTasks = getTodayTasks() || []

  // FIX 12: Sort by priority
  const sorted = [...todayTasks].sort((a, b) =>
    (PRIORITY_ORDER[a.priority || 'medium'] ?? 1) - (PRIORITY_ORDER[b.priority || 'medium'] ?? 1)
  )

  const completed = sorted.filter(t => t.completed).length
  const pct = sorted.length > 0 ? Math.round((completed / sorted.length) * 100) : 0

  return (
    <motion.div variants={card} className="rounded-2xl border border-gray-800 bg-gray-900 shadow-xl">
      <div className="flex items-center gap-2.5 border-b border-gray-800 px-5 py-4">
        <ClipboardDocumentListIcon className="h-4 w-4 text-blue-400" />
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-300">Today's Tasks</h3>
        <span className="ml-auto text-xs text-gray-500">{completed}/{sorted.length}</span>
      </div>
      <div className="p-5">
        {sorted.length === 0 ? (
          <EmptyState
            icon="✅"
            message="No tasks for today"
            buttonLabel="Add Task"
            onButtonClick={() => navigate('/dashboard/tasks')}
          />
        ) : (
          <>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {sorted.slice(0, 6).map(task => (
                <div
                  key={task.id}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-gray-800/60 transition-colors ${
                    PRIORITY_BORDER[task.priority || 'medium']
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleComplete(task.id)}
                    className="flex-shrink-0 transition-transform hover:scale-110"
                  >
                    {task.completed
                      ? <CheckCircleSolid className="h-5 w-5 text-green-500" />
                      : <CheckCircleIcon className="h-5 w-5 text-gray-600 hover:text-blue-400" />
                    }
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-medium truncate ${task.completed ? 'line-through text-gray-500' : 'text-gray-200'}`}>
                      {task.taskName}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {task.subject && <Badge variant="primary" className="text-[10px] px-1.5">{task.subject}</Badge>}
                      {task.time && <span className="text-[11px] text-gray-500">{formatTime(task.time)}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Progress bar */}
            <div className="mt-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-gray-500">{completed}/{sorted.length} tasks done today</span>
                <span className="text-xs font-semibold text-blue-400">{pct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-gray-800">
                <div
                  className="h-full rounded-full bg-blue-500 transition-all duration-700"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </motion.div>
  )
}
