import { motion } from 'framer-motion'
import { PencilIcon, TrashIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
import { CheckCircleIcon as CheckSolid } from '@heroicons/react/24/solid'
import Badge from '../ui/Badge'
import EmptyState from '../ui/EmptyState'
import { formatDate, formatTime } from '../../utils/dateUtils'

const PRIORITY_BADGE = {
  high:   'bg-red-500/20 text-red-400 border border-red-500/30',
  medium: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
  low:    'bg-green-500/20 text-green-400 border border-green-500/30',
}

export default function TaskTable({ tasks, onEdit, onDelete, onToggle, onAddTask }) {
  if (!tasks || tasks.length === 0) {
    return (
      <EmptyState
        icon={<span className="text-4xl">📋</span>}
        message="No tasks here"
        description="Start by adding your first task"
        buttonLabel="Add Task"
        onButtonClick={onAddTask}
      />
    )
  }

  return (
    <div className="rounded-2xl border border-gray-800 bg-gray-900 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-800">
            <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">Task</th>
            <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">Subject</th>
            <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-gray-500">Priority</th>
            <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">Date</th>
            <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">Time</th>
            <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-gray-500">Status</th>
            <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-gray-500">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800/60">
          {tasks.map((task, i) => (
            <motion.tr
              key={task.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.03 }}
              className={`hover:bg-gray-800/30 transition-colors group ${task.completed ? 'opacity-60' : ''}`}
            >
              <td className="px-4 py-3">
                <p className={`font-medium text-gray-200 max-w-[200px] truncate ${task.completed ? 'line-through text-gray-500' : ''}`}>
                  {task.taskName}
                </p>
                {task.description && (
                  <p className="text-xs text-gray-500 truncate max-w-[200px] mt-0.5">{task.description}</p>
                )}
              </td>
              <td className="px-4 py-3">
                {task.subject
                  ? <Badge variant="primary">{task.subject}</Badge>
                  : <span className="text-gray-600 text-xs">—</span>
                }
              </td>
              <td className="px-4 py-3 text-center">
                <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold ${
                  PRIORITY_BADGE[task.priority || 'medium']
                }`}>
                  {(task.priority || 'medium').charAt(0).toUpperCase() + (task.priority || 'medium').slice(1)}
                </span>
              </td>
              <td className="px-4 py-3 text-gray-400 text-xs">{task.date ? formatDate(task.date) : '—'}</td>
              <td className="px-4 py-3 text-gray-400 text-xs">{task.time ? formatTime(task.time) : '—'}</td>
              <td className="px-4 py-3 text-center">
                <button
                  type="button"
                  onClick={() => onToggle(task.id)}
                  className="transition-transform hover:scale-110"
                >
                  {task.completed
                    ? <CheckSolid className="h-5 w-5 text-green-500" />
                    : <CheckCircleIcon className="h-5 w-5 text-gray-600 hover:text-blue-400" />
                  }
                </button>
              </td>
              <td className="px-4 py-3 text-right">
                <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => onEdit(task)}
                    className="rounded-lg p-1.5 text-gray-500 hover:text-blue-400 hover:bg-blue-500/10 transition-all"
                  >
                    <PencilIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(task.id)}
                    className="rounded-lg p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
