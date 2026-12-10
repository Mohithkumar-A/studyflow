import { PencilIcon, TrashIcon, LockClosedIcon } from '@heroicons/react/24/outline'
import Badge from '../ui/Badge'
import EmptyState from '../ui/EmptyState'
import { getGradeBgColor } from '../../utils/gradeCalc'

const MARK_FIELDS = [
  { key: 'mid1', label: 'Mid1', max: 30 },
  { key: 'mid2', label: 'Mid2', max: 30 },
  { key: 'tut1', label: 'Tut1', max: 6 },
  { key: 'tut2', label: 'Tut2', max: 6 },
  { key: 'project', label: 'Project', max: 8 },
  { key: 'finalExam', label: 'Final', max: 100 },
]

function MarkCell({ subjectId, field, value, isPortalLocked, onUpdate }) {
  if (isPortalLocked && field !== 'finalExam') {
    return (
      <td className="px-3 py-2 text-center whitespace-nowrap">
        <div className="flex items-center justify-center gap-1">
          <span className="text-sm text-cyan-300">{value ?? '—'}</span>
          <LockClosedIcon className="h-3 w-3 text-cyan-500" />
        </div>
      </td>
    )
  }
  return (
    <td className="px-2 py-2">
      <input
        type="number"
        step="0.01"
        min="0"
        max={MARK_FIELDS.find(f => f.key === field)?.max || 100}
        value={value ?? ''}
        onChange={e => onUpdate(subjectId, field, e.target.value)}
        className="w-16 rounded-lg border border-gray-700 bg-gray-800/60 px-2 py-1 text-center text-sm text-gray-100 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition-all hover:border-gray-600"
        placeholder="0"
      />
    </td>
  )
}

export default function GradeTable({ subjects, onUpdateMark, onEdit, onDelete, onAdd, caMarks = [], isPortalConnected }) {
  if (subjects.length === 0) {
    return (
      <EmptyState
        icon="📚"
        message="No subjects yet"
        description="Add subjects to start tracking your marks and CGPA"
        buttonLabel="Add Subject"
        onButtonClick={onAdd}
      />
    )
  }

  const isPortalLocked = (subject) =>
    isPortalConnected && subject.source === 'portal'

  return (
    <div className="rounded-2xl border border-gray-800 bg-gray-900 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">Subject</th>
              <th className="px-3 py-3 text-center text-xs font-bold uppercase tracking-wider text-gray-500">Cr</th>
              {MARK_FIELDS.map(f => (
                <th key={f.key} className="px-3 py-3 text-center text-xs font-bold uppercase tracking-wider text-gray-500">
                  {f.label}<span className="text-gray-700">/{f.max}</span>
                </th>
              ))}
              <th className="px-3 py-3 text-center text-xs font-bold uppercase tracking-wider text-gray-500">Int.Tot</th>
              <th className="px-3 py-3 text-center text-xs font-bold uppercase tracking-wider text-gray-500">Int.Conv</th>
              <th className="px-3 py-3 text-center text-xs font-bold uppercase tracking-wider text-gray-500">Fin.Conv</th>
              <th className="px-3 py-3 text-center text-xs font-bold uppercase tracking-wider text-gray-500">Total</th>
              <th className="px-3 py-3 text-center text-xs font-bold uppercase tracking-wider text-gray-500">Grade</th>
              <th className="px-3 py-3 text-center text-xs font-bold uppercase tracking-wider text-gray-500">Pts</th>
              <th className="px-3 py-3 text-right text-xs font-bold uppercase tracking-wider text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/60">
            {subjects.map(sub => {
              const locked = isPortalLocked(sub)
              const d = sub.derived || {}
              return (
                <tr key={sub.id} className="hover:bg-gray-800/30 transition-colors group">
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-200 whitespace-nowrap">{sub.name}</span>
                      {locked && <Badge variant="portal">Portal</Badge>}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-center text-gray-400">{sub.credits}</td>

                  {MARK_FIELDS.map(f => (
                    <MarkCell
                      key={f.key}
                      subjectId={sub.id}
                      field={f.key}
                      value={sub.marks?.[f.key]}
                      isPortalLocked={locked}
                      onUpdate={onUpdateMark}
                    />
                  ))}

                  {/* Computed read-only */}
                  <td className="px-3 py-2 text-center text-gray-400">{d.internalTotal?.toFixed(2) ?? '—'}</td>
                  <td className="px-3 py-2 text-center text-gray-400">{d.internalConverted?.toFixed(2) ?? '—'}</td>
                  <td className="px-3 py-2 text-center text-gray-400">{d.finalConverted?.toFixed(2) ?? '—'}</td>
                  <td className="px-3 py-2 text-center font-semibold text-white">{d.total?.toFixed(2) ?? '—'}</td>
                  <td className="px-3 py-2 text-center">
                    <span className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-bold ${getGradeBgColor(d.grade)}`}>
                      {d.grade ?? '—'}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-center font-mono text-sm text-gray-300">{d.points ?? '—'}</td>
                  <td className="px-4 py-2 text-right">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => onEdit(sub)} className="rounded-lg p-1.5 text-gray-500 hover:text-blue-400 hover:bg-blue-500/10 transition-all">
                        <PencilIcon className="h-4 w-4" />
                      </button>
                      <button onClick={() => onDelete(sub.id)} className="rounded-lg p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all">
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
