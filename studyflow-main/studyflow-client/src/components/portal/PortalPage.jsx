import { motion } from 'framer-motion'
import { ArrowPathIcon, XCircleIcon } from '@heroicons/react/24/outline'
import { useData } from '../../context/DataContext'
import { usePortal } from '../../hooks/usePortal'
import PortalConnectForm from './PortalConnectForm'
import PortalDataViewer from './PortalDataViewer'
import SyncHistoryLog from './SyncHistoryLog'
import Button from '../ui/Button'
import { timeAgo } from '../../utils/dateUtils'

export default function PortalPage() {
  const { isConnected, lastSynced, syncStatus } = useData()
  const { manualSync, disconnect } = usePortal()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">eCampus Portal</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {isConnected ? 'Connected — academic data auto-syncing' : 'Connect to import marks, attendance & timetable'}
          </p>
        </div>

        {isConnected && (
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              onClick={manualSync}
              disabled={syncStatus === 'syncing'}
            >
              <ArrowPathIcon className={`h-4 w-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
              {syncStatus === 'syncing' ? 'Syncing…' : 'Sync Now'}
            </Button>
            <Button variant="danger" onClick={disconnect}>
              <XCircleIcon className="h-4 w-4" />
              Disconnect
            </Button>
          </div>
        )}
      </div>

      {isConnected ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          {/* Status bar */}
          <div className="flex items-center gap-3 rounded-2xl border border-cyan-500/25 bg-cyan-500/8 px-5 py-4">
            <div className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-60" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500" />
            </div>
            <p className="text-sm font-semibold text-cyan-300">Portal Connected</p>
            {lastSynced && (
              <p className="text-xs text-gray-400 ml-2">Last synced {timeAgo(lastSynced)}</p>
            )}
          </div>

          <PortalDataViewer />
          <SyncHistoryLog />
        </motion.div>
      ) : (
        <PortalConnectForm />
      )}
    </div>
  )
}
