import { motion } from 'framer-motion'
import { ArrowPathIcon, LinkIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline'
import { useNavigate } from 'react-router-dom'
import { usePortal } from '../../hooks/usePortal'
import { useData } from '../../context/DataContext'
import { timeAgo } from '../../utils/dateUtils'

export default function PortalSyncBadge() {
  const navigate = useNavigate()
  const { manualSync, syncStatus } = usePortal()
  const { isConnected, lastSynced } = useData()
  const syncing = syncStatus === 'syncing'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.6 }}
      className="rounded-2xl border border-gray-800 bg-gray-900 p-5"
    >
      <div className="flex items-center gap-2 mb-3">
        <LinkIcon className="h-4 w-4 text-cyan-400" />
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-gray-300">eCampus Portal</h3>
      </div>

      <div className="flex items-center justify-between">
        <div>
          {isConnected ? (
            <>
              <div className="flex items-center gap-2 mb-1">
                <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
                <span className="text-sm font-semibold text-green-400">Connected</span>
              </div>
              <p className="text-xs text-gray-500">
                {lastSynced ? `Synced ${timeAgo(lastSynced)}` : 'Never synced'}
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-1">
                <span className="h-2 w-2 rounded-full bg-gray-600" />
                <span className="text-sm font-semibold text-gray-400">Not Connected</span>
              </div>
              <p className="text-xs text-gray-500">Connect to auto-sync marks & timetable</p>
            </>
          )}
        </div>

        {isConnected ? (
          <button
            onClick={manualSync}
            disabled={syncing}
            className="flex items-center gap-1.5 rounded-xl bg-gray-800 px-3 py-2 text-xs font-semibold text-gray-300 hover:bg-gray-700 transition-colors disabled:opacity-50"
          >
            <ArrowPathIcon className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing…' : 'Sync Now'}
          </button>
        ) : (
          <button
            onClick={() => navigate('/dashboard/portal')}
            className="rounded-xl bg-cyan-600 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-500 transition-colors"
          >
            Connect
          </button>
        )}
      </div>
    </motion.div>
  )
}
