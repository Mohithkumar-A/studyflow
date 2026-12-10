import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDownIcon, ChevronRightIcon } from '@heroicons/react/24/outline'
import api from '../../services/api'
import { useData } from '../../context/DataContext'
import { SkeletonCard } from '../ui/Skeleton'

function SemesterAccordion({ sem, index }) {
  const [open, setOpen] = useState(index === 0)
  return (
    <div className="rounded-2xl border border-gray-800 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-5 py-4 bg-gray-900 hover:bg-gray-800 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="font-display font-bold text-white">Semester {sem.semesterIndex}</span>
          {sem.semCGPA && (
            <span className="text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-lg px-2 py-0.5 font-semibold">
              SGPA: {sem.semCGPA.toFixed(2)}
            </span>
          )}
          <span className="text-xs text-gray-500">{sem.totalCredits} credits</span>
        </div>
        {open
          ? <ChevronDownIcon className="h-4 w-4 text-gray-400" />
          : <ChevronRightIcon className="h-4 w-4 text-gray-400" />
        }
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-t border-gray-800 bg-gray-900/50">
                    {['Code','Subject','Credits','Grade','Points','Total'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/50">
                  {sem.subjects.map((sub, i) => (
                    <tr key={i} className="hover:bg-gray-800/30 transition-colors">
                      <td className="px-4 py-3 text-gray-400 font-mono text-xs">{sub.code || '—'}</td>
                      <td className="px-4 py-3 font-medium text-gray-200">{sub.name}</td>
                      <td className="px-4 py-3 text-gray-400 text-center">{sub.credits}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-bold ${
                          sub.grade === 'O' || sub.grade === 'A+' ? 'bg-green-500/20 text-green-400' :
                          sub.grade === 'F' ? 'bg-red-500/20 text-red-400' :
                          'bg-blue-500/20 text-blue-400'
                        }`}>{sub.grade || '—'}</span>
                      </td>
                      <td className="px-4 py-3 text-center text-gray-400">{sub.gradePoints ?? '—'}</td>
                      <td className="px-4 py-3 text-center text-gray-400">{sub.total ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function ResultsPage() {
  const { isConnected } = useData()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/api/results')
      .then(r => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Past Results</h1>
        <p className="text-sm text-gray-400 mt-0.5">Previous semester grades and cumulative CGPA</p>
      </div>

      {loading ? (
        <SkeletonCard />
      ) : !isConnected || !data?.semesters?.length ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <span className="text-5xl mb-4">🎓</span>
          <p className="text-lg font-semibold text-gray-300">No results data yet</p>
          <p className="text-sm text-gray-500 mt-1 max-w-sm">
            Connect your eCampus portal to automatically load your semester results and CGPA history.
          </p>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
          {/* Cumulative CGPA */}
          {data.cumulativeCGPA && (
            <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-purple-700 p-6 flex items-center justify-between">
              <div>
                <p className="text-blue-200 text-sm font-medium">Cumulative CGPA</p>
                <p className="font-display text-5xl font-bold text-white mt-1">{data.cumulativeCGPA.toFixed(2)}</p>
              </div>
              <div className="text-right">
                <p className="text-blue-200 text-sm">{data.semesters.length} semesters</p>
                <p className="text-blue-200 text-sm">
                  {data.semesters.reduce((s, x) => s + (x.totalCredits || 0), 0)} total credits
                </p>
              </div>
            </div>
          )}

          {/* Semester accordions */}
          <div className="space-y-3">
            {[...data.semesters].reverse().map((sem, i) => (
              <SemesterAccordion key={sem.semesterIndex} sem={sem} index={i} />
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}
