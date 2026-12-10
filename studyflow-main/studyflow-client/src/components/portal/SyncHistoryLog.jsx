import { motion } from 'framer-motion'
import { useData } from '../../context/DataContext'
import { timeAgo } from '../../utils/dateUtils'
import Badge from '../ui/Badge'

export default function SyncHistoryLog() {
  const { syncHistory } = useData()

  if (!syncHistory?.length) {
    return (
      <div className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-400 mb-3">Sync History</h3>
        <p className="text-sm text-gray-500 text-center py-4">No sync history yet.</p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
      <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">Sync History</h3>
      <div className="space-y-2">
        {syncHistory.slice(0, 10).map((entry, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04 }}
            className="flex items-center justify-between rounded-xl border border-gray-800 px-4 py-2.5"
          >
            <div className="flex items-center gap-3">
              <span className={`h-2 w-2 rounded-full flex-shrink-0 ${entry.status === 'success' ? 'bg-green-500' : 'bg-red-500'}`} />
              <div>
                <p className="text-xs font-medium text-gray-300">{timeAgo(entry.timestamp)}</p>
                {entry.records !== undefined && (
                  <p className="text-xs text-gray-500">{entry.records} records fetched</p>
                )}
                {entry.error && <p className="text-xs text-red-400">{entry.error}</p>}
              </div>
            </div>
            <Badge variant={entry.status === 'success' ? 'success' : 'danger'}>
              {entry.status}
            </Badge>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
