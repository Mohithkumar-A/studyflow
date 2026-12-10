import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { BellIcon, Bars3Icon, ArrowPathIcon } from '@heroicons/react/24/outline'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import { useNotif } from '../../context/NotifContext'
import { useData } from '../../context/DataContext'
import { getGreeting, timeAgo } from '../../utils/dateUtils'

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/dashboard/tasks': 'Task Manager',
  '/dashboard/timetable': 'Timetable',
  '/dashboard/habits': 'Habit Tracker',
  '/dashboard/grades': 'Grades & CGPA',
  '/dashboard/analytics': 'Analytics',
  '/dashboard/swot': 'SWOT Analysis',
  '/dashboard/distraction': 'Distraction Tracker',
  '/dashboard/productivity': 'Productivity',
  '/dashboard/exams': 'Exam Countdown',
  '/dashboard/quotes': 'Motivation Board',
  '/dashboard/portal': 'eCampus Portal',
}

// Topbar receives onSync as a prop from AppLayout (which owns the single usePortal instance)
export default function Topbar({ onMenuClick, onSync }) {
  const { user } = useAuth()
  const { queue, unreadCount, dispatch } = useNotif()
  const { lastSynced, isConnected, syncStatus } = useData()
  const [showNotifs, setShowNotifs] = useState(false)
  const location = useLocation()

  const pageTitle = PAGE_TITLES[location.pathname] || 'StudyFlow'
  const initials  = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U'

  const clearNotifs = () => {
    dispatch({ type: 'MARK_ALL_READ' })
    setShowNotifs(false)
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-800 bg-gray-950/90 backdrop-blur px-4 lg:px-6">
      {/* Left */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden rounded-xl p-2 text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
        >
          <Bars3Icon className="h-5 w-5" />
        </button>
        <h1 className="font-display text-lg font-bold text-white hidden sm:block">{pageTitle}</h1>
      </div>

      {/* Center greeting */}
      <div className="hidden md:block absolute left-1/2 -translate-x-1/2">
        <p className="text-sm font-medium text-gray-300">{getGreeting(user?.name?.split(' ')[0])}</p>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        {/* Sync button — only shown when portal is connected */}
        {isConnected && onSync && (
          <button
            onClick={onSync}
            title={lastSynced ? `Last synced ${timeAgo(lastSynced)}` : 'Sync now'}
            className="hidden sm:flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-gray-400 hover:bg-gray-800 hover:text-gray-200 transition-colors"
          >
            <ArrowPathIcon className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin text-blue-400' : ''}`} />
            <span className="hidden lg:inline">
              {syncStatus === 'syncing' ? 'Syncing…' : lastSynced ? timeAgo(lastSynced) : 'Sync'}
            </span>
          </button>
        )}

        {/* Notification bell */}
        <div className="relative">
          <button
            onClick={() => { setShowNotifs(v => !v); dispatch({ type: 'MARK_ALL_READ' }) }}
            className="relative rounded-xl p-2 text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
          >
            <BellIcon className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {showNotifs && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-full mt-2 w-80 rounded-2xl border border-gray-700 bg-gray-900 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-gray-800 px-4 py-3">
                  <span className="text-sm font-bold text-white">Notifications</span>
                  {queue.length > 0 && (
                    <button onClick={clearNotifs} className="text-xs text-blue-400 hover:text-blue-300">Clear all</button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-gray-800">
                  {queue.length === 0 ? (
                    <p className="py-8 text-center text-sm text-gray-500">No notifications</p>
                  ) : (
                    queue.slice(0, 10).map(n => (
                      <div key={n.id} className="px-4 py-3">
                        <p className="text-sm font-medium text-gray-200">{n.title}</p>
                        {n.body && <p className="text-xs text-gray-500">{n.body}</p>}
                        <p className="mt-0.5 text-xs text-gray-600">{timeAgo(n.timestamp)}</p>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Avatar */}
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 text-xs font-bold text-white cursor-default select-none">
          {initials}
        </div>
      </div>
    </header>
  )
}
