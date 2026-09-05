import { useState } from 'react'
import { motion } from 'framer-motion'
import Button from '../ui/Button'
import Input from '../ui/Input'
import toast from 'react-hot-toast'

const DEFAULT_SCHEME = [
  { min: 90, grade: 'O', points: 10 },
  { min: 80, grade: 'A+', points: 9 },
  { min: 70, grade: 'A', points: 8 },
  { min: 60, grade: 'B+', points: 7 },
  { min: 50, grade: 'B', points: 6 },
  { min: 40, grade: 'C', points: 5 },
  { min: 0, grade: 'F', points: 0 },
]

export default function GradingSchemeSetup({ scheme, onSave }) {
  const [rows, setRows] = useState(scheme || DEFAULT_SCHEME)

  const update = (i, key, val) => {
    setRows(r => r.map((row, idx) => idx === i ? { ...row, [key]: key === 'grade' ? val : parseFloat(val) || 0 } : row))
  }

  const handleSave = () => {
    onSave(rows)
    toast.success('Grading scheme saved!')
  }

  const reset = () => {
    setRows(DEFAULT_SCHEME)
    toast('Reset to default scheme')
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-gray-800 bg-gray-900 p-6 max-w-lg"
    >
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-display text-base font-bold text-white">Grade Scale Configuration</h3>
        <Button variant="ghost" size="sm" onClick={reset}>Reset</Button>
      </div>

      <div className="space-y-2 mb-5">
        <div className="grid grid-cols-3 gap-3 px-2">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Min Score</span>
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Grade</span>
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Points</span>
        </div>
        {rows.map((row, i) => (
          <div key={i} className="grid grid-cols-3 gap-3 items-center">
            <input
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={row.min}
              onChange={e => update(i, 'min', e.target.value)}
              className="rounded-xl border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 outline-none focus:border-blue-500 text-center"
            />
            <input
              type="text"
              value={row.grade}
              onChange={e => update(i, 'grade', e.target.value)}
              className="rounded-xl border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 outline-none focus:border-blue-500 text-center font-bold"
            />
            <input
              type="number"
              step="0.01"
              min="0"
              max="10"
              value={row.points}
              onChange={e => update(i, 'points', e.target.value)}
              className="rounded-xl border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 outline-none focus:border-blue-500 text-center"
            />
          </div>
        ))}
      </div>

      <p className="text-xs text-gray-500 mb-4">
        This scheme is applied to all CGPA calculations. Changes recalculate all existing subjects.
      </p>
      <Button variant="primary" onClick={handleSave} className="w-full justify-center">
        Save Grading Scheme
      </Button>
    </motion.div>
  )
}
