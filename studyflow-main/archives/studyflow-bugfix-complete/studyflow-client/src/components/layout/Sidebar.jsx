import { NavLink, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  HomeIcon, ClipboardDocumentListIcon, CalendarDaysIcon, SparklesIcon,
  AcademicCapIcon, ChartBarIcon, LightBulbIcon, DevicePhoneMobileIcon,
  BoltIcon, ClockIcon, BookOpenIcon, SignalIcon, TrophyIcon,
  ArrowRightOnRectangleIcon, Cog6ToothIcon
} from '@heroicons/react/24/outline'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { timeAgo } from '../../utils/dateUtils'

const NAV = [
  { to: '/dashboard', icon: HomeIcon, label: 'Dashboard', exact: true },
  { to: '/dashboard/tasks', icon: ClipboardDocumentListIcon, label: 'Tasks' },
  { to: '/dashboard/timetable', icon: CalendarDaysIcon, label: 'Timetable' },
  { to: '/dashboard/habits', icon: SparklesIcon, label: 'Habits' },
  { to: '/dashboard/grades', icon: AcademicCapIcon, label: 'Grades' },
  { to: '/dashboard/analytics', icon: ChartBarIcon, label: 'Analytics' },
  { to: '/dashboard/swot', icon: LightBulbIcon, label: 'SWOT Analysis' },
  { to: '/dashboard/distraction', icon: DevicePhoneMobileIcon, label: 'Distraction' },
  { to: '/dashboard/productivity', icon: BoltIcon, label: 'Productivity' },
  { to: '/dashboard/exams', icon: ClockIcon, label: 'Exam Countdown' },
  { to: '/dashboard/quotes', icon: BookOpenIcon, label: 'Quotes' },
  { to: '/dashboard/portal', icon: SignalIcon, label: 'eCampus Portal' },
  { to: '/dashboard/results', icon: TrophyIcon, label: 'Past Results' },
]

export default function Sidebar({ onClose }) {
  const { logout, user } = useAuth()
  const { isConnected, lastSynced } = useData()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex h-full w-60 flex-col bg-gray-950 border-r border-gray-800">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 py-5 border-b border-gray-800">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex-shrink-0">
          <span className="text-sm font-black text-white">S</span>
        </div>
        <span className="font-display text-xl font-bold text-white">StudyFlow</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {NAV.map(({ to, icon: Icon, label, exact }) => (
          <NavLink
            key={to}
            to={to}
            end={exact}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all
              ${isActive
                ? 'bg-blue-600/20 text-blue-400'
                : 'text-gray-400 hover:bg-gray-800 hover:text-gray-100'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={`h-4.5 w-4.5 flex-shrink-0 ${isActive ? 'text-blue-400' : ''}`} style={{ width: 18, height: 18 }} />
                <span className="truncate">{label}</span>
                {label === 'eCampus Portal' && isConnected && (
                  <span className="ml-auto flex h-2 w-2 flex-shrink-0">
                    <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-green-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom section */}
      <div className="border-t border-gray-800 px-3 py-4 space-y-1">
        {/* Portal status */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-900 mb-2">
          <div className={`h-2 w-2 rounded-full flex-shrink-0 ${isConnected ? 'bg-green-500' : 'bg-gray-600'}`} />
          <div className="min-w-0">
            <p className="text-xs font-medium text-gray-300 truncate">
              {isConnected ? 'Portal connected' : 'Portal not connected'}
            </p>
            {isConnected && lastSynced && (
              <p className="text-xs text-gray-500 truncate">{timeAgo(lastSynced)}</p>
            )}
          </div>
        </div>
        {/* Logout */}
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-400 hover:bg-red-900/30 hover:text-red-400 transition-all"
        >
          <ArrowRightOnRectangleIcon style={{ width: 18, height: 18 }} />
          Sign out
        </button>
      </div>
    </div>
  )
}
