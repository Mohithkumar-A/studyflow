import { useState, useEffect, useCallback, useMemo } from 'react'
import { useAuth } from '../context/AuthContext'

function getKey(userId) { return `studyflow_studyhours_${userId}` }

function load(userId) {
  try { return JSON.parse(localStorage.getItem(getKey(userId)) || '[]') }
  catch { return [] }
}

function getLast7Days() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    return d.toISOString().slice(0, 10)
  })
}

function calcStreak(logs) {
  let streak = 0
  const d = new Date()
  while (true) {
    const dateStr = d.toISOString().slice(0, 10)
    const entry = logs.find(l => l.date === dateStr)
    if (entry && entry.hours > 0) {
      streak++
      d.setDate(d.getDate() - 1)
    } else break
  }
  return streak
}

export function useStudyHours() {
  const { user } = useAuth()
  const [logs, setLogs] = useState([])

  useEffect(() => {
    if (user?.id) setLogs(load(user.id))
  }, [user?.id])

  const logHours = useCallback((hours) => {
    const today = new Date().toISOString().slice(0, 10)
    setLogs(prev => {
      const idx = prev.findIndex(l => l.date === today)
      const updated = idx >= 0
        ? prev.map((l, i) => i === idx ? { ...l, hours: parseFloat(hours) } : l)
        : [...prev, { date: today, hours: parseFloat(hours) }]
      if (user?.id) localStorage.setItem(getKey(user.id), JSON.stringify(updated))
      return updated
    })
  }, [user?.id])

  const today = new Date().toISOString().slice(0, 10)
  const todayHours = logs.find(l => l.date === today)?.hours || 0

  const weekDates = getLast7Days()
  const weeklyHours = weekDates.map(date => ({
    date,
    hours: logs.find(l => l.date === date)?.hours || 0,
  }))

  const totalWeekHours = weeklyHours.reduce((s, d) => s + d.hours, 0)
  const weeklyAverage = parseFloat((totalWeekHours / 7).toFixed(1))
  const streak = useMemo(() => calcStreak(logs), [logs])

  return { todayHours, weeklyHours, totalWeekHours, streak, logHours, weeklyAverage, logs }
}
