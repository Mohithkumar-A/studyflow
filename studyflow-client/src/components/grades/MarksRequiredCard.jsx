import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { calcRequiredFinal, getTargetTotal } from '../../utils/cgpaCalc'

const GRADES = ['O', 'A+', 'A', 'B+', 'B', 'C']

export default function MarksRequiredCard({ subjects }) {
  const [selectedSubject, setSelectedSubject] = useState('')
  const [targetGrade, setTargetGrade] = useState('A')

  const sub = subjects.find(s => s.id === selectedSubject)

  const required = useMemo(() => {
    if (!sub) return null
    const targetTotal = getTargetTotal(targetGrade)
    const ic = sub.derived?.internalConverted || 0
    return calcRequiredFinal(ic, targetTotal)
  }, [sub, targetGrade])

  const feasible = required !== null && required <= 100
  const current = sub?.derived?.total

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-gray-800 bg-gray-900 p-6 max-w-lg"
    >
      <h3 className="font-display text-base font-bold text-white mb-4">Marks Required Calculator</h3>
      <div className="space-y-4">
        <div>
          <label className="label">Subject</label>
          <select
            value={selectedSubject}
            onChange={e => setSelectedSubject(e.target.value)}
            className="w-full rounded-xl border border-gray-700 bg-gray-800 px-4 py-2.5 text-sm text-gray-100 outline-none focus:border-blue-500"
          >
            <option value="">— Select subject —</option>
            {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Target Grade</label>
          <div className="flex gap-2 flex-wrap">
            {GRADES.map(g => (
              <button
                key={g}
                onClick={() => setTargetGrade(g)}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition-all ${
                  targetGrade === g
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'border border-gray-700 bg-gray-800 text-gray-300 hover:bg-gray-700'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {required !== null && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`rounded-xl p-4 border ${feasible ? 'border-green-500/30 bg-green-500/10' : 'border-red-500/30 bg-red-500/10'}`}
          >
            {feasible ? (
              <>
                <p className="text-sm text-gray-300 mb-1">Minimum final exam marks needed:</p>
                <p className="font-display text-3xl font-bold text-white">{required.toFixed(2)}<span className="text-gray-400 text-lg">/100</span></p>
                <p className="text-xs text-gray-400 mt-1">
                  to achieve grade <strong className="text-blue-400">{targetGrade}</strong> in {sub?.name}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-red-400">Not achievable</p>
                <p className="text-xs text-gray-400 mt-1">
                  Grade {targetGrade} requires {required.toFixed(1)}/100 in final — exceeds max marks.
                  {current !== undefined && ` Current total: ${current.toFixed(1)}`}
                </p>
              </>
            )}
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}
