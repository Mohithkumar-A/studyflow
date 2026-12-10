// ExamCountdownWidget.jsx
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { CalendarDaysIcon } from '@heroicons/react/24/outline'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { daysUntil, formatDate } from '../../utils/dateUtils'
import { parseISO } from 'date-fns'

function countdownColor(days) {
  if (days === null) return 'text-gray-400'
  if (days < 0) return 'text-gray-500'
  if (days < 7) return 'text-red-400'
  if (days < 14) return 'text-amber-400'
  return 'text-green-400'
}
function countdownBg(days) {
  if (days === null) return 'border-gray-800'
  if (days < 0) return 'border-gray-800 opacity-50'
  if (days < 7) return 'border-red-500/30 bg-red-500/5'
  if (days < 14) return 'border-amber-500/30 bg-amber-500/5'
  return 'border-green-500/30 bg-green-500/5'
}

export default function ExamCountdownWidget() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { examTimetable } = useData()

  const manualKey = user ? `studyflow_exams_${user.id}` : null
  let manualExams = []
  if (manualKey) {
    try { manualExams = JSON.parse(localStorage.getItem(manualKey) || '[]') } catch {}
  }

  const allExams = [
    ...examTimetable.map(e => ({ ...e, source: 'portal' })),
    ...manualExams.map(e => ({ ...e, source: 'manual' })),
  ]
    .filter(e => e.date)
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .filter(e => daysUntil(e.date) >= -1)
    .slice(0, 5)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.5 }}
      className="rounded-2xl border border-gray-800 bg-gray-900 p-5 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarDaysIcon className="h-4 w-4 text-blue-400" />
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-gray-300">Exam Countdown</h3>
        </div>
        <button onClick={() => navigate('/dashboard/exams')} className="text-xs text-blue-400 hover:text-blue-300">View all →</button>
      </div>

      {allExams.length === 0 ? (
        <div className="text-center py-4">
          <p className="text-sm text-gray-500">No upcoming exams</p>
          <button onClick={() => navigate('/dashboard/exams')} className="mt-2 text-xs text-blue-400 hover:text-blue-300">Add exam →</button>
        </div>
      ) : (
        <div className="space-y-2">
          {allExams.map((exam, i) => {
            const days = daysUntil(exam.date)
            return (
              <div key={i} className={`flex items-center justify-between rounded-xl border p-3 ${countdownBg(days)}`}>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{exam.examName || exam.subject}</p>
                  <p className="text-xs text-gray-500">{formatDate(exam.date, 'MMM d')} {exam.time ? `• ${exam.time}` : ''}</p>
                </div>
                <span className={`text-xs font-bold ml-2 shrink-0 ${countdownColor(days)}`}>
                  {days === 0 ? 'Today!' : days === 1 ? '1 day' : days > 0 ? `${days}d` : 'Past'}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </motion.div>
  )
}
