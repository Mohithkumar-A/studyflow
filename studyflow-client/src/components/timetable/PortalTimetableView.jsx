import { ArrowPathIcon, LockClosedIcon, BookOpenIcon } from '@heroicons/react/24/outline'
import { useData } from '../../context/DataContext'
import { usePortal } from '../../hooks/usePortal'
import { timeAgo } from '../../utils/dateUtils'
import Badge from '../ui/Badge'
import EmptyState from '../ui/EmptyState'
import { useNavigate } from 'react-router-dom'

// Fixed Bug 5: stable day ordering for sort
const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export default function PortalTimetableView() {
  const { timetable, lastSynced, isConnected, syncStatus } = useData()
  const { manualSync } = usePortal()
  const navigate = useNavigate()

  if (!isConnected) {
    return (
      <EmptyState
        icon={<LockClosedIcon className="h-8 w-8 text-gray-600" />}
        message="Portal not connected"
        description="Connect your eCampus portal to see your college timetable"
        buttonLabel="Connect Portal"
        onButtonClick={() => navigate('/dashboard/portal')}
      />
    )
  }

  // Fixed Bug 5: sort by day order then by period number
  const sortedTimetable = [...timetable].sort((a, b) => {
    const dayDiff = DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day)
    return dayDiff !== 0 ? dayDiff : (a.period ?? 0) - (b.period ?? 0)
  })

  return (
    <div className="space-y-4">

      {/* Header row — sync status */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge variant="portal">Portal</Badge>
          <span className="text-xs text-gray-500">
            {lastSynced ? `Synced ${timeAgo(lastSynced)}` : 'Never synced'}
          </span>
        </div>
        <button
          onClick={manualSync}
          disabled={syncStatus === 'syncing'}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ArrowPathIcon className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
          Sync Now
        </button>
      </div>

      {/* Empty state */}
      {sortedTimetable.length === 0 ? (
        <p className="text-center py-8 text-gray-500">No timetable data. Try syncing.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-900/80">
                {['Day', 'Period', 'Time', 'Subject', 'Classroom'].map(h => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedTimetable.map(s => (
                // Fixed Bug 2: stable composite key instead of array index
                <tr
                  key={`${s.day}-${s.period}-${s.time}`}
                  className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors"
                >
                  {/* Day */}
                  <td className="px-4 py-3 text-gray-300 font-medium whitespace-nowrap">
                    {s.day}
                  </td>

                  {/* Period number */}
                  <td className="px-4 py-3 text-gray-500 text-xs font-mono text-center">
                    P{s.period}
                  </td>

                  {/* Time */}
                  <td className="px-4 py-3 text-gray-400 font-mono text-xs whitespace-nowrap">
                    {s.time}
                  </td>

                  {/* Subject — Fixed Bug 1, 3, 4 */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Fixed Bug 1: BookOpenIcon instead of LockClosedIcon */}
                      <BookOpenIcon className="h-3 w-3 text-cyan-500 shrink-0" />

                      <span className="text-white font-medium">{s.subject}</span>

                      {/* Fixed Bug 4: show course code */}
                      {s.code && (
                        <span className="text-xs text-gray-500">({s.code})</span>
                      )}

                      {/* Fixed Bug 3: show LAB badge for lab sessions */}
                      {s.isLab && (
                        <span className="text-[10px] font-semibold text-purple-400 bg-purple-400/10 px-1.5 py-0.5 rounded-full">
                          LAB
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Classroom */}
                  <td className="px-4 py-3 text-gray-400">
                    {s.classroom || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
