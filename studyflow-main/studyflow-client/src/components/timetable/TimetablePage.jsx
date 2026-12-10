import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { PlusIcon } from '@heroicons/react/24/outline'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import TimetableGrid, { DAY_SHORT_TO_FULL } from './TimetableGrid'  // Bug 10 fixed: import shared map
import SessionModal from './SessionModal'
import PortalTimetableView from './PortalTimetableView'
import Button from '../ui/Button'

const VIEWS = ['Combined View', 'College Timetable (Portal)', 'Personal Study Blocks']

// Bug 8 fixed: useManualSessions now uses useEffect to reload from localStorage
// when userId resolves after auth finishes loading (avoids stale key at first render)
function useManualSessions(userId) {
  const makeKey = (id) => id ? `studyflow_timetable_${id}` : null

  const load = (id) => {
    const key = makeKey(id)
    if (!key) return []
    try { return JSON.parse(localStorage.getItem(key) || '[]') } catch { return [] }
  }

  const [sessions, setSessions] = useState(() => load(userId))

  // Bug 8 fixed: re-load from localStorage whenever userId changes
  // (handles the case where userId was undefined on first render due to auth loading)
  useEffect(() => {
    setSessions(load(userId))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  const save = (newSessions) => {
    setSessions(newSessions)
    const key = makeKey(userId)
    if (key) localStorage.setItem(key, JSON.stringify(newSessions))
  }

  const add = (data) => {
    const s = {
      id: typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : Date.now().toString(),
      ...data,
      source: 'manual',
    }
    save([...sessions, s])
  }

  const edit   = (id, data)  => save(sessions.map(s => s.id === id ? { ...s, ...data } : s))
  const remove = (id)        => save(sessions.filter(s => s.id !== id))

  return { sessions, add, edit, remove }
}

export default function TimetablePage() {
  const { user }                                        = useAuth()
  const { timetable: portalTimetable }                  = useData()
  const { sessions: manualSessions, add, edit, remove } = useManualSessions(user?.id)

  const [activeView,     setActiveView]     = useState('Combined View')
  const [modalOpen,      setModalOpen]      = useState(false)
  const [editingSession, setEditingSession] = useState(null)
  const [defaultDay,     setDefaultDay]     = useState(null)
  const [defaultHour,    setDefaultHour]    = useState(null)

  const handleCellClick = (day, hour) => {
    // Bug 10 fixed: use imported DAY_SHORT_TO_FULL instead of a duplicate literal
    setEditingSession(null)
    setDefaultDay(DAY_SHORT_TO_FULL[day])
    setDefaultHour(hour)
    setModalOpen(true)
  }

  const handleEdit = (session) => {
    setEditingSession(session)
    setDefaultDay(null)
    setDefaultHour(null)
    setModalOpen(true)
  }

  // Bug 9 fixed: reset editingSession after save so reopening modal starts fresh
  const handleSave = (form) => {
    if (editingSession) edit(editingSession.id, form)
    else add(form)
    setEditingSession(null)   // ← clear editing state after every save
  }

  const handleClose = () => {
    setModalOpen(false)
    setEditingSession(null)   // ← also clear when modal is dismissed without saving
  }

  return (
    <div className="space-y-6">

      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Timetable</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage your college schedule and study blocks</p>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setEditingSession(null)
            setDefaultDay(null)
            setDefaultHour(null)
            setModalOpen(true)
          }}
        >
          <PlusIcon className="h-4 w-4" /> Add Block
        </Button>
      </div>

      {/* View toggle */}
      <div className="flex gap-1 rounded-xl bg-gray-800/50 p-1 w-fit">
        {VIEWS.map(v => (
          <button
            key={v}
            onClick={() => setActiveView(v)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              activeView === v
                ? 'bg-gray-700 text-white shadow'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      {/* Legend — only shown for grid views */}
      {activeView !== 'College Timetable (Portal)' && (
        <div className="flex items-center gap-4 text-xs text-gray-500">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded bg-cyan-500/40 border border-cyan-500/50" />
            Portal (read-only)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded bg-purple-500/40 border border-purple-500/50" />
            Personal (click to edit)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded border border-gray-700" />
            Click empty cell to add
          </span>
        </div>
      )}

      {/* Grid / view area */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {activeView === 'College Timetable (Portal)' ? (
          <PortalTimetableView />
        ) : activeView === 'Personal Study Blocks' ? (
          <TimetableGrid
            portalSessions={[]}
            manualSessions={manualSessions}
            onCellClick={handleCellClick}
            onEditSession={handleEdit}
            onDeleteSession={remove}
          />
        ) : (
          <TimetableGrid
            portalSessions={portalTimetable}
            manualSessions={manualSessions}
            onCellClick={handleCellClick}
            onEditSession={handleEdit}
            onDeleteSession={remove}
          />
        )}
      </motion.div>

      {/* Session modal */}
      <SessionModal
        isOpen={modalOpen}
        onClose={handleClose}          // Bug 9 fixed: uses handleClose which resets editingSession
        onSave={handleSave}
        onDelete={remove}
        session={editingSession}
        defaultDay={defaultDay}
        defaultHour={defaultHour}
      />

    </div>
  )
}
