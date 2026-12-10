import { createContext, useContext, useReducer, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'

const DataContext = createContext(null)

const initialData = {
  attendance:    [],
  caMarks:       [],
  timetable:     [],
  subjects:      [],
  examTimetable: [],
  lastSynced:    null,
  syncStatus:    'idle',
  isConnected:   false,
  syncHistory:   [],
  studentInfo:   {},
}

function dataReducer(state, action) {
  switch (action.type) {
    case 'SET_ALL':
      return { ...state, ...action.data }
    case 'SET_SYNC_STATUS':
      return { ...state, syncStatus: action.status }
    case 'SET_CONNECTED':
      return { ...state, isConnected: action.value }
    case 'SET_LAST_SYNCED':
      return { ...state, lastSynced: action.timestamp }
    case 'ADD_SYNC_HISTORY':
      return {
        ...state,
        syncHistory: [action.entry, ...state.syncHistory].slice(0, 10),
      }
    case 'CLEAR_DATA':
      return { ...initialData }
    default:
      return state
  }
}

export function DataProvider({ children }) {
  const [data, dispatch] = useReducer(dataReducer, initialData)
  const { user } = useAuth()

  // Hydrate from localStorage on login
  useEffect(() => {
    if (!user?.id) return
    const key = `studyflow_portal_cache_${user.id}`
    const cached = localStorage.getItem(key)
    if (cached) {
      try {
        const parsed = JSON.parse(cached)
        dispatch({ type: 'SET_ALL', data: parsed })
      } catch { /* ignore corrupted cache */ }
    }
  }, [user?.id])

  // updateCache: merges new data into state AND persists to localStorage
  const updateCache = useCallback((newData) => {
    if (!user?.id) return
    dispatch({ type: 'SET_ALL', data: newData })
    // Persist with a slight delay to avoid blocking the render
    setTimeout(() => {
      const key = `studyflow_portal_cache_${user.id}`
      try {
        // Read current from localStorage to avoid stale-state merge issue
        const existing = JSON.parse(localStorage.getItem(key) || '{}')
        localStorage.setItem(key, JSON.stringify({ ...existing, ...newData }))
      } catch { /* quota or private mode */ }
    }, 0)
  }, [user?.id])

  const clearData = useCallback(() => {
    if (user?.id) {
      localStorage.removeItem(`studyflow_portal_cache_${user.id}`)
    }
    dispatch({ type: 'CLEAR_DATA' })
  }, [user?.id])

  return (
    <DataContext.Provider value={{ ...data, dispatch, updateCache, clearData }}>
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}

