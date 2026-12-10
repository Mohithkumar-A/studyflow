import { useCallback, useEffect, useRef } from 'react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import * as portalService from '../services/portalService'
import toast from 'react-hot-toast'

const SYNC_INTERVAL_MS = 4 * 60 * 60 * 1000 // 4 hours

export function usePortal() {
  const { user } = useAuth()
  const { dispatch, updateCache, clearData, isConnected, lastSynced, syncStatus } = useData()
  const intervalRef   = useRef(null)
  const initDoneRef   = useRef(false)   // prevent double-run in StrictMode
  const isSyncingRef  = useRef(false)   // prevent concurrent syncs

  // Fix: correctly unwrap Axios response — backend sends { caMarks: [...] }
  // Axios wraps as response.data, so response.data.caMarks is the array
  const fetchAndCache = useCallback(async () => {
    if (isSyncingRef.current) return true   // already syncing, skip
    isSyncingRef.current = true
    dispatch({ type: 'SET_SYNC_STATUS', status: 'syncing' })
    try {
      const [attRes, marksRes, ttRes, subjRes, examRes] = await Promise.all([
        portalService.getAttendance(),
        portalService.getCaMarks(),
        portalService.getTimetable(),
        portalService.getSubjects(),
        portalService.getExamTimetable(),
      ])

      // Axios: response.data is the parsed JSON body
      const attendance    = attRes.data?.attendance    || []
      const caMarks       = marksRes.data?.caMarks     || []
      const timetable     = ttRes.data?.timetable      || []
      const subjects      = subjRes.data?.subjects     || []
      const examTimetable = examRes.data?.examTimetable|| []
      const timestamp     = new Date().toISOString()

      updateCache({
        attendance,
        caMarks,
        timetable,
        subjects,
        examTimetable,
        lastSynced:  timestamp,
        syncStatus:  'success',
        isConnected: true,
      })
      dispatch({
        type: 'ADD_SYNC_HISTORY',
        entry: { timestamp, status: 'success', records: caMarks.length + timetable.length },
      })
      isSyncingRef.current = false
      return true
    } catch (err) {
      dispatch({ type: 'SET_SYNC_STATUS', status: 'error' })
      dispatch({
        type: 'ADD_SYNC_HISTORY',
        entry: { timestamp: new Date().toISOString(), status: 'error', error: err.message },
      })
      isSyncingRef.current = false
      return false
    }
  }, [dispatch, updateCache])

  // On app load: check portal status ONCE, hydrate if connected
  useEffect(() => {
    if (!user?.id || initDoneRef.current) return
    initDoneRef.current = true

    portalService.getStatus()
      .then(res => {
        if (res.data?.isConnected) {
          dispatch({ type: 'SET_CONNECTED', value: true })
          fetchAndCache()
        }
      })
      .catch(() => {}) // silent — portal may not be connected
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-refresh every 4 hours when connected
  useEffect(() => {
    if (!isConnected) return
    clearInterval(intervalRef.current)
    intervalRef.current = setInterval(fetchAndCache, SYNC_INTERVAL_MS)
    return () => clearInterval(intervalRef.current)
  }, [isConnected]) // eslint-disable-line react-hooks/exhaustive-deps

  const connect = useCallback(async (credentials) => {
    dispatch({ type: 'SET_SYNC_STATUS', status: 'syncing' })
    try {
      await portalService.connect(credentials)
      dispatch({ type: 'SET_CONNECTED', value: true })
      await fetchAndCache()
      toast.success('Portal connected successfully!')
      return { success: true }
    } catch (err) {
      dispatch({ type: 'SET_SYNC_STATUS', status: 'error' })
      const msg = err.response?.data?.error || err.response?.data?.message || 'Login failed — check your eCampus username and password'
      toast.error(msg)
      return { success: false, message: msg }
    }
  }, [dispatch, fetchAndCache])

  const disconnect = useCallback(async () => {
    try { await portalService.disconnect() } catch { /* ignore */ }
    clearInterval(intervalRef.current)
    initDoneRef.current = false
    clearData()
    toast.success('Portal disconnected')
  }, [clearData])

  const manualSync = useCallback(async () => {
    const ok = await fetchAndCache()
    if (ok) toast.success('Synced successfully!')
    else toast.error('Sync failed. Please try again.')
  }, [fetchAndCache])

  return { connect, disconnect, manualSync, syncStatus, lastSynced, isConnected }
}

