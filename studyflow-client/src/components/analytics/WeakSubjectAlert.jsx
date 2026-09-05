import { motion } from 'framer-motion'
import { ExclamationTriangleIcon, ArrowTrendingUpIcon } from '@heroicons/react/24/outline'
import { calcCGPA } from '../../utils/cgpaCalc'
import { calcDerived } from '../../utils/gradeCalc'

export default function WeakSubjectAlert({ subjects, attendance, isPortalConnected }) {
  const alerts = []

  // Attendance alerts
  if (isPortalConnected) {
    attendance.forEach(a => {
      const pct = parseFloat(a.percent || 0)
      if (pct < 75) {
        alerts.push({
          type: 'attendance',
          severity: pct < 65 ? 'high' : 'medium',
          icon: '⚠️',
          message: `${a.subject} attendance is ${pct.toFixed(1)}% — below 75% threshold`,
          sub: pct < 65 ? 'At risk of being barred from exams.' : 'Attend all upcoming sessions to recover.',
        })
      }
    })
  }

  // Marks alerts
  const sorted = [...subjects].sort((a, b) => (a.derived?.total || 0) - (b.derived?.total || 0))
  if (sorted.length > 0 && sorted[0].derived?.total < 60) {
    const worst = sorted[0]
    alerts.push({
      type: 'marks',
      severity: worst.derived?.total < 50 ? 'high' : 'medium',
      icon: '📉',
      message: `Your lowest scoring subject is ${worst.name} (${worst.derived?.total?.toFixed(1)}%)`,
      sub: 'Consider allocating more study time to improve this subject.',
    })
  }

  // CGPA impact alert
  if (subjects.length > 0) {
    const currentCGPA = calcCGPA(subjects)
    const impactSubjects = subjects
      .filter(s => s.derived?.total >= 60 && s.derived?.total < 80)
      .slice(0, 1)

    if (impactSubjects.length > 0) {
      const sub = impactSubjects[0]
      const improvementMarks = 10
      const improvedSubs = subjects.map(s => {
        if (s.id !== sub.id) return s
        const newTotal = Math.min(100, (s.derived?.total || 0) + improvementMarks)
        const derived = calcDerived({ ...s.marks, finalExam: Math.min(100, (s.marks?.finalExam || 0) + improvementMarks * 1.67) }, null)
        return { ...s, derived: { ...derived, total: newTotal } }
      })
      const newCGPA = calcCGPA(improvedSubs)
      if (newCGPA > currentCGPA + 0.05) {
        alerts.push({
          type: 'opportunity',
          severity: 'low',
          icon: '🚀',
          message: `Improving ${sub.name} by 10 marks could raise your CGPA to ${newCGPA.toFixed(2)}`,
          sub: 'Small improvement in mid-range subjects yields high CGPA gains.',
        })
      }
    }
  }

  if (!alerts.length) return null

  const severityStyle = {
    high: 'border-red-500/30 bg-red-500/8',
    medium: 'border-amber-500/30 bg-amber-500/8',
    low: 'border-blue-500/30 bg-blue-500/8',
  }

  return (
    <div className="space-y-3">
      {alerts.map((alert, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.05 }}
          className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${severityStyle[alert.severity]}`}
        >
          <span className="text-lg flex-shrink-0 mt-0.5">{alert.icon}</span>
          <div>
            <p className="text-sm font-semibold text-gray-200">{alert.message}</p>
            <p className="text-xs text-gray-400 mt-0.5">{alert.sub}</p>
          </div>
        </motion.div>
      ))}
    </div>
  )
}
