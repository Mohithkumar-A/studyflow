import { useState } from 'react'
import { motion } from 'framer-motion'
import { useData } from '../../context/DataContext'
import { formatDate, timeAgo } from '../../utils/dateUtils'

const TABS = ['CA Marks', 'Timetable', 'Subjects', 'Exam Timetable']

function PendingBadge() {
  return <span className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium bg-gray-700 text-gray-400">Pending</span>
}

function MarkCell({ value }) {
  if (value === null || value === undefined) return <PendingBadge />
  return <span className="text-gray-300">{value}</span>
}

function CAMarksTab({ caMarks, lastSynced }) {
  if (!caMarks.length) return <p className="text-sm text-gray-500 py-8 text-center">No marks data synced yet.</p>

  // Auto-detect which columns have at least one non-null value
  const fields = [
    { key: 'ca1', label: 'CA1' },
    { key: 'ca2', label: 'CA2' },
    { key: 'mid1', label: 'Mid 1' },
    { key: 'mid2', label: 'Mid 2' },
    { key: 'assignment', label: 'Assignment' },
    { key: 'tut1', label: 'Tutorial 1' },
    { key: 'tut2', label: 'Tutorial 2' },
    { key: 'presentation', label: 'Presentation' },
    { key: 'internalTotal', label: 'Internal Total' },
    { key: 'internal', label: 'Internal' },
    { key: 'remarks', label: 'Remarks' },
  ]

  const visibleFields = fields.filter(f =>
    caMarks.some(m => m[f.key] !== null && m[f.key] !== undefined && m[f.key] !== '')
  )

  return (
    <div className="space-y-3">
      {lastSynced && <p className="text-xs text-gray-500">Last synced: {timeAgo(lastSynced)}</p>}
      <div className="rounded-2xl border border-gray-800 overflow-x-auto">
        <table className="w-full text-sm whitespace-nowrap">
          <thead>
            <tr className="border-b border-gray-800 bg-gray-900/50">
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">Subject</th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">Code</th>
              {visibleFields.map(f => (
                <th key={f.key} className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-gray-500">{f.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/50">
            {caMarks.map((m, i) => (
              <tr key={i} className="hover:bg-gray-800/30 transition-colors">
                <td className="px-4 py-3 font-medium text-gray-200">{m.subject}</td>
                <td className="px-4 py-3 text-gray-400 font-mono text-xs">{m.code || '—'}</td>
                {visibleFields.map(f => (
                  <td key={f.key} className="px-4 py-3 text-center">
                    {f.key === 'remarks'
                      ? <span className="text-xs italic text-gray-400">{m[f.key] || '—'}</span>
                      : <MarkCell value={m[f.key]} />
                    }
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function TimetableTab({ timetable }) {
  if (!timetable.length) return <p className="text-sm text-gray-500 py-8 text-center">No timetable synced yet.</p>
  return (
    <div className="rounded-2xl border border-gray-800 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-800 bg-gray-900/50">
            {['Day','Period','Time','Subject','Classroom'].map(h => (
              <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800/50">
          {timetable.map((row, i) => (
            <tr key={i} className="hover:bg-gray-800/30 transition-colors">
              <td className="px-4 py-3 text-gray-400">{row.day}</td>
              <td className="px-4 py-3 text-gray-500 text-xs">{row.period || '—'}</td>
              <td className="px-4 py-3 text-gray-400 font-mono text-xs">{row.time}</td>
              <td className="px-4 py-3 font-medium text-gray-200">{row.subject}</td>
              <td className="px-4 py-3 text-cyan-400">{row.classroom || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SubjectsTab({ subjects }) {
  if (!subjects.length) return <p className="text-sm text-gray-500 py-8 text-center">No subjects synced yet.</p>
  return (
    <div className="rounded-2xl border border-gray-800 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-800 bg-gray-900/50">
            {['Code','Subject Name','Credits','Faculty'].map(h => (
              <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800/50">
          {subjects.map((s, i) => (
            <tr key={i} className="hover:bg-gray-800/30 transition-colors">
              <td className="px-4 py-3 text-gray-400 font-mono text-xs">{s.code}</td>
              <td className="px-4 py-3 font-medium text-gray-200">{s.name}</td>
              <td className="px-4 py-3 text-gray-400 text-center">{s.credits}</td>
              <td className="px-4 py-3 text-gray-400">{s.faculty || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ExamTimetableTab({ examTimetable }) {
  if (!examTimetable.length) return <p className="text-sm text-gray-500 py-8 text-center">No exam timetable synced.</p>
  return (
    <div className="rounded-2xl border border-gray-800 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-800 bg-gray-900/50">
            {['Exam / Subject','Code','Date','Time','Slot','Venue'].map(h => (
              <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800/50">
          {examTimetable.map((e, i) => (
            <tr key={i} className="hover:bg-gray-800/30 transition-colors">
              <td className="px-4 py-3 font-medium text-gray-200">{e.examName || e.subject}</td>
              <td className="px-4 py-3 text-gray-400 font-mono text-xs">{e.code || '—'}</td>
              <td className="px-4 py-3 text-gray-400">{formatDate(e.date)}</td>
              <td className="px-4 py-3 text-gray-400 font-mono text-xs">{e.time || '—'}</td>
              <td className="px-4 py-3 text-gray-400">{e.slotNo || '—'}</td>
              <td className="px-4 py-3 text-cyan-400">{e.venue || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function PortalDataViewer() {
  const [tab, setTab] = useState('CA Marks')
  const { caMarks, timetable, subjects, examTimetable, lastSynced } = useData()

  return (
    <div className="space-y-4">
      <div className="flex gap-1 border-b border-gray-800 overflow-x-auto">
        {TABS.map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm font-medium transition-all border-b-2 -mb-px whitespace-nowrap ${
              tab === t ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        {tab === 'CA Marks'      && <CAMarksTab caMarks={caMarks || []} lastSynced={lastSynced} />}
        {tab === 'Timetable'     && <TimetableTab timetable={timetable || []} />}
        {tab === 'Subjects'      && <SubjectsTab subjects={subjects || []} />}
        {tab === 'Exam Timetable'&& <ExamTimetableTab examTimetable={examTimetable || []} />}
      </motion.div>
    </div>
  )
}
