import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { calcDerived } from '../../utils/gradeCalc'
import { calcCGPA } from '../../utils/cgpaCalc'

export default function CGPAPredictCard({ subjects, gradingScheme }) {
  const pending = subjects.filter(s => !s.marks?.finalExam)
  const [predictions, setPredictions] = useState({})

  const predictedCGPA = useMemo(() => {
    const updated = subjects.map(sub => {
      if (predictions[sub.id] !== undefined) {
        const newMarks = { ...sub.marks, finalExam: parseFloat(predictions[sub.id]) || 0 }
        return { ...sub, derived: calcDerived(newMarks, gradingScheme) }
      }
      return sub
    })
    return calcCGPA(updated)
  }, [subjects, predictions, gradingScheme])

  const currentCGPA = calcCGPA(subjects)
  const diff = predictedCGPA - currentCGPA

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="rounded-2xl border border-blue-500/30 bg-blue-500/5 p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-400">Predicted CGPA</p>
            <p className="font-display text-4xl font-bold text-white mt-1">{predictedCGPA.toFixed(2)}</p>
          </div>
          {diff !== 0 && (
            <div className={`text-right ${diff > 0 ? 'text-green-400' : 'text-red-400'}`}>
              <p className="text-2xl font-bold">{diff > 0 ? '+' : ''}{diff.toFixed(2)}</p>
              <p className="text-xs">vs current</p>
            </div>
          )}
        </div>
      </div>

      {pending.length === 0 ? (
        <p className="text-center text-sm text-gray-500 py-6">All subjects have final exam marks entered.</p>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-gray-400">Enter expected final exam marks to predict your CGPA:</p>
          {subjects.map(sub => (
            <div key={sub.id} className="rounded-xl border border-gray-800 bg-gray-900 p-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-200 truncate">{sub.name}</p>
                <p className="text-xs text-gray-500">Internal: {sub.derived?.internalConverted?.toFixed(2) ?? 0}/40</p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  placeholder="0"
                  value={predictions[sub.id] ?? sub.marks?.finalExam ?? ''}
                  onChange={e => setPredictions(p => ({ ...p, [sub.id]: e.target.value }))}
                  className="w-20 rounded-xl border border-gray-700 bg-gray-800 px-3 py-2 text-center text-sm text-gray-100 outline-none focus:border-blue-500"
                />
                <span className="text-xs text-gray-500">/100</span>
              </div>
              {predictions[sub.id] !== undefined && (
                <div className="text-right min-w-[60px]">
                  <p className="text-xs text-gray-500">Predicted</p>
                  <p className="text-sm font-bold text-blue-400">
                    {calcDerived({ ...sub.marks, finalExam: parseFloat(predictions[sub.id]) || 0 }, gradingScheme).grade}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </motion.div>
  )
}
