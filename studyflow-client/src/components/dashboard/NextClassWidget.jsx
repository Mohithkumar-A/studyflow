import { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import { CalendarDaysIcon, LockClosedIcon } from '@heroicons/react/24/outline'
import { useData } from '../../context/DataContext'
import { useAuth } from '../../context/AuthContext'

const card = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }

/**
 * Converts a PSG eCampus time string → total minutes since midnight.
 *
 * eCampus uses 12-hour format WITHOUT AM/PM markers e.g. "8.30 - 9.20".
 * Rule: start hour <= 6 must be PM (no 1–6 AM college classes) → add 12.
 *
 *   "8.30 - 9.20"   →  8*60+30 = 510
 *   "9.20 - 10.10"  →  9*60+20 = 560
 *   "10.30 - 11.20" → 10*60+30 = 630
 *   "11.20 - 12.10" → 11*60+20 = 680
 *   "1.40 - 2.30"   → 13*60+40 = 820  ← was returning 100 (1 AM) — THE BUG
 *   "2.30 - 3.20"   → 14*60+30 = 870
 *   "3.30 - 4.20"   → 15*60+30 = 930
 *
 * Also handles manual sessions stored as plain integer hour strings e.g. "9"
 * and standard "HH:MM AM/PM" format for forward compatibility.
 */
function parseToMins(timeStr) {
  if (!timeStr) return 0

  // Extract only the start time — everything before the first dash
  const startRaw = String(timeStr).split(/\s*[-–]\s*/)[0].trim()  // "8.30" or "13:00" or "9"

  // Standard AM/PM format (manual sessions stored as hour integer go through here too)
  const ampmMatch = startRaw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (ampmMatch) {
    let h = parseInt(ampmMatch[1], 10)
    const m = parseInt(ampmMatch[2], 10)
    const period = ampmMatch[3].toUpperCase()
    if (period === 'PM' && h !== 12) h += 12
    if (period === 'AM' && h === 12) h = 0
    return h * 60 + m
  }

  // eCampus dot-separated format: "8.30" or "10.30"
  const dotMatch = startRaw.match(/^(\d{1,2})\.(\d{2})$/)
  if (dotMatch) {
    let h = parseInt(dotMatch[1], 10)
    const m = parseInt(dotMatch[2], 10)
    // KEY FIX: hours 1–6 with no AM/PM are afternoon in college context
    if (h <= 6) h += 12
    return h * 60 + m
  }

  // Plain integer hour (manual sessions): "9" → 9:00, "13" → 13:00
  const plainHour = parseInt(startRaw, 10)
  if (!isNaN(plainHour)) {
    // Manual sessions are stored as 24-hour integers already (7–21 range)
    // so no conversion needed
    return plainHour * 60
  }

  return 0
}

/**
 * Finds the next upcoming class from a combined list of timetable entries.
 * - Skips continuation slots (isContinuation: true) — these are the second
 *   period of a lab block, not a separate class.
 * - First looks for upcoming classes today, then searches forward day by day.
 */
function getNextClass(timetableEntries) {
  if (!timetableEntries || timetableEntries.length === 0) return null

  const now     = new Date()
  const days    = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
  const today   = days[now.getDay()]
  const nowMins = now.getHours() * 60 + now.getMinutes()

  // Filter out continuation slots — they're not real separate classes
  const realEntries = timetableEntries.filter(e => !e.isContinuation)

  // Look for upcoming classes later today
  const todayUpcoming = realEntries
    .filter(e => e.day === today && parseToMins(e.time) > nowMins)
    .sort((a, b) => parseToMins(a.time) - parseToMins(b.time))

  if (todayUpcoming.length > 0) return todayUpcoming[0]

  // Nothing left today — search the next 7 days
  const todayIndex = days.indexOf(today)
  for (let offset = 1; offset <= 7; offset++) {
    const nextDay     = days[(todayIndex + offset) % 7]
    const nextEntries = realEntries
      .filter(e => e.day === nextDay)
      .sort((a, b) => parseToMins(a.time) - parseToMins(b.time))

    if (nextEntries.length > 0) {
      return { ...nextEntries[0], isNextDay: true, dayName: nextDay }
    }
  }

  return null
}

export default function NextClassWidget() {
  const { timetable: portalTimetable, isConnected } = useData()
  const { user } = useAuth()
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(id)
  }, [])

  const manualTimetable = useMemo(() => {
    if (!user?.id) return []
    try {
      return JSON.parse(
        localStorage.getItem(`studyflow_timetable_${user.id}`) || '[]'
      )
    } catch { return [] }
  }, [user?.id])

  const allEntries = useMemo(() => {
    const portalEntries = (portalTimetable || []).map(e => ({ ...e, source: 'portal' }))
    const manualEntries = (manualTimetable || []).map(e => ({ ...e, source: 'manual' }))
    // Deduplicate by day+time in case both sources have the same slot
    const seen = new Set()
    return [...portalEntries, ...manualEntries].filter(e => {
      const key = `${e.day}-${e.time}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }, [portalTimetable, manualTimetable])

  const nextClass = useMemo(() => getNextClass(allEntries), [allEntries, now])

  const minsUntil = nextClass && !nextClass.isNextDay
    ? parseToMins(nextClass.time) - (now.getHours() * 60 + now.getMinutes())
    : null

  return (
    <motion.div variants={card} className="rounded-2xl border border-gray-800 bg-gray-900 shadow-xl">
      <div className="flex items-center gap-2.5 border-b border-gray-800 px-5 py-4">
        <CalendarDaysIcon className="h-4 w-4 text-cyan-400" />
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-300">Next Class</h3>
        {isConnected && <LockClosedIcon className="h-3 w-3 text-cyan-400 ml-auto" />}
      </div>

      <div className="p-5">
        {!nextClass ? (
          <div className="text-center py-6">
            <CalendarDaysIcon className="h-10 w-10 text-gray-700 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-400">No classes scheduled</p>
            <p className="text-xs text-gray-600 mt-1">
              {isConnected ? 'From eCampus portal' : 'Connect portal or add manual sessions'}
            </p>
          </div>

        ) : nextClass.isNextDay ? (
          <div>
            <p className="text-xs text-gray-500 mb-1">
              Next class on <span className="text-cyan-400 font-semibold">{nextClass.dayName}</span>
            </p>
            <p className="text-lg font-bold text-white truncate">{nextClass.subject}</p>
            {nextClass.time      && <p className="text-sm text-gray-400 mt-0.5">{nextClass.time}</p>}
            {nextClass.classroom && <p className="text-xs text-cyan-400 mt-0.5">{nextClass.classroom}</p>}
            {nextClass.source === 'portal' && (
              <span className="mt-2 inline-block text-[10px] text-cyan-500">● Portal</span>
            )}
          </div>

        ) : (
          <div>
            <p className="text-lg font-bold text-white truncate">{nextClass.subject}</p>
            {nextClass.classroom && <p className="text-sm text-cyan-400 mt-0.5">{nextClass.classroom}</p>}
            <p className="text-sm text-gray-400 mt-0.5">{nextClass.time}</p>
            {minsUntil !== null && minsUntil > 0 && (
              <div className="mt-3 rounded-xl bg-blue-600/15 border border-blue-600/30 px-4 py-2.5">
                <p className="text-sm font-semibold text-blue-300">
                  Starts in{' '}
                  {minsUntil >= 60
                    ? `${Math.floor(minsUntil / 60)}h ${minsUntil % 60}m`
                    : `${minsUntil} min`}
                </p>
              </div>
            )}
            {nextClass.source === 'portal' && (
              <span className="mt-2 inline-block text-[10px] text-cyan-500">● Portal</span>
            )}
          </div>
        )}
      </div>
    </motion.div>
  )
}
