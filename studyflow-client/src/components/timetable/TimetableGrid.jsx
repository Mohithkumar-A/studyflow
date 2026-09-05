// TimetableGrid.jsx
import { motion } from 'framer-motion'
import { LockClosedIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const HOURS = Array.from({ length: 15 }, (_, i) => i + 7) // 7am to 9pm

export const DAY_SHORT_TO_FULL = {
  Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday',
  Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday',
}

function formatHour(h) {
  const ampm = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 || 12
  return `${h12}${ampm}`
}

/**
 * Converts PSG eCampus time string → 24-hour integer.
 * eCampus uses 12-hour format WITHOUT AM/PM markers.
 * Rule: hour <= 6 must be PM → add 12.
 *   "8.30 - 9.20"   → 8     "1.40 - 2.30" → 13
 *   "9.20 - 10.10"  → 9     "2.30 - 3.20" → 14
 *   "10.30 - 11.20" → 10    "3.30 - 4.20" → 15
 *   "11.20 - 12.10" → 11
 */
function portalTimeToHour(timeStr) {
  if (!timeStr) return null
  const startPart = String(timeStr).split(/\s*[-–]\s*/)[0].trim()
  const hour = parseInt(startPart.split('.')[0], 10)
  if (isNaN(hour)) return null
  return hour <= 6 ? hour + 12 : hour
}

export default function TimetableGrid({
  portalSessions = [],
  manualSessions = [],
  onCellClick,
  onEditSession,
  onDeleteSession,
}) {
  const getSession = (day, hour) => {
    const dayFull = DAY_SHORT_TO_FULL[day]

    // Portal: now includes both primary AND continuation sessions from backend
    const portal = portalSessions.find(s =>
      s.day === dayFull && portalTimeToHour(s.time) === hour
    )
    if (portal) return { ...portal, source: 'portal' }

    // Manual: stored as integer string e.g. "9"
    const manual = manualSessions.find(s =>
      s.day === dayFull && parseInt(s.time, 10) === hour
    )
    if (manual) return { ...manual, source: 'manual' }

    return null
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-800">
      <table className="w-full text-xs min-w-[700px]">
        <thead>
          <tr className="border-b border-gray-800 bg-gray-900/80">
            <th className="w-16 px-3 py-2 text-left text-gray-600 font-medium">Time</th>
            {DAYS.map(d => (
              <th key={d} className="px-2 py-2 text-center font-bold text-gray-400 uppercase tracking-wider">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {HOURS.map(hour => (
            <tr key={hour} className="border-b border-gray-800/40 hover:bg-gray-800/10">
              <td className="px-3 py-1.5 text-gray-600 font-mono text-xs">{formatHour(hour)}</td>
              {DAYS.map(day => {
                const session        = getSession(day, hour)
                const isPortal       = session?.source === 'portal'
                const isContinuation = session?.isContinuation === true

                return (
                  <td
                    key={day}
                    onClick={() => { if (!session) onCellClick?.(day, hour) }}
                    title={isPortal ? 'Portal sessions are read-only' : undefined}
                    className={`px-1 py-1 h-10 ${
                      !session
                        ? 'cursor-pointer hover:bg-blue-500/5'
                        : isPortal
                        ? 'cursor-default'
                        : ''
                    }`}
                  >
                    {session && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={`relative group rounded-lg px-2 py-1 h-full flex flex-col justify-center ${
                          isPortal
                            ? isContinuation
                              ? 'bg-cyan-500/8 border border-dashed border-cyan-500/25 text-cyan-400/60'
                              : 'bg-cyan-500/15 border border-cyan-500/30 text-cyan-300'
                            : isContinuation
                              ? 'bg-purple-500/8 border border-dashed border-purple-500/25 text-purple-400/60'
                              : 'bg-purple-500/15 border border-purple-500/30 text-purple-300'
                        }`}
                      >
                        {isContinuation ? (
                          // Continuation slot — dimmed, shows subject + (cont.) label
                          <div className="flex items-center gap-1">
                            {isPortal && <LockClosedIcon className="h-2.5 w-2.5 shrink-0 opacity-40" />}
                            <span className="truncate text-xs opacity-60">{session.subject}</span>
                            <span className="text-[9px] opacity-50 shrink-0">(cont.)</span>
                          </div>
                        ) : (
                          // Primary slot — full detail
                          <>
                            <div className="flex items-center gap-1 flex-wrap">
                              {isPortal && <LockClosedIcon className="h-2.5 w-2.5 shrink-0 opacity-70" />}
                              <span className="font-semibold truncate text-xs">{session.subject}</span>
                              {session.isLab && (
                                <span className="text-[9px] font-bold text-purple-400 bg-purple-400/20 px-1 rounded-full shrink-0">
                                  LAB
                                </span>
                              )}
                            </div>
                            {session.classroom && (
                              <span className="text-[10px] opacity-60 truncate">{session.classroom}</span>
                            )}
                            {!isPortal && (
                              <div className="absolute top-0.5 right-0.5 hidden group-hover:flex gap-0.5">
                                <button
                                  onClick={e => { e.stopPropagation(); onEditSession(session) }}
                                  className="rounded p-0.5 bg-gray-800 text-gray-400 hover:text-white"
                                >
                                  <PencilIcon className="h-2.5 w-2.5" />
                                </button>
                                <button
                                  onClick={e => { e.stopPropagation(); onDeleteSession(session.id) }}
                                  className="rounded p-0.5 bg-gray-800 text-red-400 hover:text-red-300"
                                >
                                  <TrashIcon className="h-2.5 w-2.5" />
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </motion.div>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
