import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { useNotifications } from '../../hooks/useNotifications'
import { useTasks } from '../../hooks/useTasks'
import { useData } from '../../context/DataContext'
import { usePortal } from '../../hooks/usePortal'

// Runs notification checks — isolated component so re-renders don't affect layout
function NotificationRunner() {
  const { tasks } = useTasks()
  const { timetable } = useData()
  useNotifications({ tasks, timetable })
  return null
}

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  // Single usePortal instance for the whole app — prevents duplicate useEffects
  const { manualSync } = usePortal()

  return (
    <div className="flex h-screen bg-gray-950 overflow-hidden">
      <NotificationRunner />

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-shrink-0">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed left-0 top-0 z-50 h-full lg:hidden"
            >
              <Sidebar onClose={() => setMobileOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <Topbar
          onMenuClick={() => setMobileOpen(v => !v)}
          onSync={manualSync}
        />
        <main className="flex-1 overflow-y-auto bg-gray-950 px-4 py-6 lg:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

