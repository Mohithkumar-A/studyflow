import { motion } from 'framer-motion'
import { calcCGPA } from '../../utils/cgpaCalc'
import { getGradeBgColor } from '../../utils/gradeCalc'

export default function CGPACard({ subjects, cgpa, semester }) {
  const totalCredits = subjects.reduce((s, sub) => s + (parseFloat(sub.credits) || 0), 0)

  // Grade distribution
  const gradeCounts = {}
  subjects.forEach(sub => {
    const g = sub.derived?.grade || 'F'
    gradeCounts[g] = (gradeCounts[g] || 0) + 1
  })
  const gradeOrder = ['O', 'A+', 'A', 'B+', 'B', 'C', 'F']

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Main CGPA display */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-gray-800 bg-gray-900 p-6"
      >
        <p className="text-sm text-gray-400 mb-2">Semester {semester} CGPA</p>
        <div className="flex items-end gap-3 mb-4">
          <span className="font-display text-6xl font-bold text-white">
            {subjects.length > 0 ? cgpa.toFixed(2) : '—'}
          </span>
          <span className="text-gray-500 mb-2 text-lg">/10</span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div>
            <p className="text-gray-500">Total Credits</p>
            <p className="font-semibold text-white">{totalCredits}</p>
          </div>
          <div>
            <p className="text-gray-500">Subjects</p>
            <p className="font-semibold text-white">{subjects.length}</p>
          </div>
        </div>

        {/* CGPA bar */}
        <div className="mt-5">
          <div className="h-2.5 rounded-full bg-gray-800 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(cgpa / 10) * 100}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500"
            />
          </div>
          <div className="flex justify-between mt-1 text-xs text-gray-600">
            <span>0</span><span>5</span><span>10</span>
          </div>
        </div>
      </motion.div>

      {/* Grade distribution */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl border border-gray-800 bg-gray-900 p-6"
      >
        <p className="text-sm font-semibold text-gray-300 mb-4">Grade Distribution</p>
        {subjects.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-8">Add subjects to see distribution</p>
        ) : (
          <div className="space-y-2.5">
            {gradeOrder.filter(g => gradeCounts[g]).map(g => (
              <div key={g} className="flex items-center gap-3">
                <span className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold w-12 justify-center ${getGradeBgColor(g)}`}>{g}</span>
                <div className="flex-1 h-2 rounded-full bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-all duration-700"
                    style={{ width: `${(gradeCounts[g] / subjects.length) * 100}%` }}
                  />
                </div>
                <span className="text-sm text-gray-400 w-6 text-right">{gradeCounts[g]}</span>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  )
}
