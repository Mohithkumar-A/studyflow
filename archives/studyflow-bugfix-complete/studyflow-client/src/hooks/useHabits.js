import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'

function getKey(userId) { return `studyflow_habits_${userId}` }

function load(userId) {
  try { return JSON.parse(localStorage.getItem(getKey(userId)) || '[]') }
  catch { return [] }
}

export function useHabits() {
  const { user } = useAuth()
  const [habits, setHabits] = useState([])

  useEffect(() => {
    if (user?.id) setHabits(load(user.id))
  }, [user?.id])

  const persist = useCallback((newHabits) => {
    setHabits(newHabits)
    if (user?.id) localStorage.setItem(getKey(user.id), JSON.stringify(newHabits))
  }, [user?.id])

  const addHabit = useCallback((data) => {
    const habit = {
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      userId: user?.id,
      ...data,
      streak: 0,
      completionHistory: [],
      createdAt: new Date().toISOString(),
    }
    setHabits(prev => {
      const updated = [...prev, habit]
      if (user?.id) localStorage.setItem(getKey(user.id), JSON.stringify(updated))
      return updated
    })
    return habit
  }, [user?.id])

  const editHabit = useCallback((id, updates) => {
    setHabits(prev => {
      const updated = prev.map(h => h.id === id ? { ...h, ...updates } : h)
      if (user?.id) localStorage.setItem(getKey(user.id), JSON.stringify(updated))
      return updated
    })
  }, [user?.id])

  const deleteHabit = useCallback((id) => {
    setHabits(prev => {
      const updated = prev.filter(h => h.id !== id)
      if (user?.id) localStorage.setItem(getKey(user.id), JSON.stringify(updated))
      return updated
    })
  }, [user?.id])

  // FIX 3: functional setState so we never capture stale state
  const toggleToday = useCallback((habitId) => {
    const todayStr = new Date().toISOString().split('T')[0]

    setHabits(prev => {
      const updated = prev.map(habit => {
        if (habit.id !== habitId) return habit

        const history = habit.completionHistory || []
        const todayIdx = history.findIndex(h => h.date === todayStr)
        let newHistory

        if (todayIdx >= 0) {
          newHistory = history.map((h, i) =>
            i === todayIdx ? { ...h, completed: !h.completed } : h
          )
        } else {
          newHistory = [...history, { date: todayStr, completed: true }]
        }

        // Recalculate streak: count consecutive completed days backward from today
        const sortedHistory = [...newHistory].sort((a, b) => b.date.localeCompare(a.date))
        let streak = 0
        for (const entry of sortedHistory) {
          if (entry.completed) streak++
          else break
        }

        return { ...habit, completionHistory: newHistory, streak }
      })

      // Persist immediately inside the setter
      if (user?.id) localStorage.setItem(getKey(user.id), JSON.stringify(updated))
      return updated
    })
  }, [user?.id])

  const isCompletedToday = useCallback((habit) => {
    const today = new Date().toISOString().slice(0, 10)
    return habit.completionHistory?.find(e => e.date === today)?.completed === true
  }, [])

  const getTodayCount = useCallback(() => {
    return habits.filter(h => isCompletedToday(h)).length
  }, [habits, isCompletedToday])

  return { habits, addHabit, editHabit, deleteHabit, toggleToday, isCompletedToday, getTodayCount }
}
