import { motion } from 'framer-motion'
import { AcademicCapIcon } from '@heroicons/react/24/outline'
import { useGrades } from '../../hooks/useGrades'

const card = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }

export default function AcademicSnapshotWidget() {
  const { subjects, cgpa } = useGrades()

  const sortedByScore = [...subjects].sort((a, b) => (b.derived?.total || 0) - (a.derived?.total || 0))
  const best = sortedByScore[0]
  const worst = sortedByScore[sortedByScore.length - 1]

  return (
    <motion.div variants={card} className="rounded-2xl border border-gray-800 bg-gray-900 shadow-xl">
      <div className="flex items-center gap-2.5 border-b border-gray-800 px-5 py-4">
        <AcademicCapIcon className="h-4 w-4 text-green-400" />
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-300">Academic Snapshot</h3>
      </div>
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-400">Semester CGPA</span>
          <span className="font-display text-2xl font-bold text-white">
            {subjects.length > 0 ? cgpa.toFixed(2) : '—'}
          </span>
        </div>

        {subjects.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {best && (
              <div className="rounded-xl bg-green-500/10 border border-green-500/20 px-3 py-2">
                <p className="text-xs text-gray-500 mb-0.5">Best</p>
                <p className="text-xs font-semibold text-green-400 truncate">{best.name}</p>
                <p className="text-xs text-gray-400">{best.derived?.total?.toFixed(1) ?? '—'}%</p>
              </div>
            )}
            {worst && worst.id !== best?.id && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-3 py-2">
                <p className="text-xs text-gray-500 mb-0.5">Needs Work</p>
                <p className="text-xs font-semibold text-red-400 truncate">{worst.name}</p>
                <p className="text-xs text-gray-400">{worst.derived?.total?.toFixed(1) ?? '—'}%</p>
              </div>
            )}
          </div>
        )}

        {subjects.length === 0 && (
          <p className="text-sm text-gray-500 text-center py-2">Add subjects in Grades to see snapshot</p>
        )}
      </div>
    </motion.div>
  )
}
