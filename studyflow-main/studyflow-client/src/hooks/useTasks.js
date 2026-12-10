import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'

function getKey(userId) {
  return `studyflow_tasks_${userId}`
}

function load(userId) {
  try {
    return JSON.parse(localStorage.getItem(getKey(userId)) || '[]')
  } catch { return [] }
}

function save(userId, tasks) {
  localStorage.setItem(getKey(userId), JSON.stringify(tasks))
}

export function useTasks() {
  const { user } = useAuth()
  const [tasks, setTasks] = useState([])

  useEffect(() => {
    if (user?.id) setTasks(load(user.id))
  }, [user?.id])

  const persist = useCallback((newTasks) => {
    setTasks(newTasks)
    if (user?.id) save(user.id, newTasks)
  }, [user?.id])

  const addTask = useCallback((taskData) => {
    const task = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      userId: user?.id,
      ...taskData,
      completed: false,
      ignored: false,
      createdAt: new Date().toISOString(),
    }
    persist([...tasks, task])
    return task
  }, [tasks, persist, user?.id])

  const editTask = useCallback((id, updates) => {
    persist(tasks.map(t => t.id === id ? { ...t, ...updates } : t))
  }, [tasks, persist])

  const deleteTask = useCallback((id) => {
    persist(tasks.filter(t => t.id !== id))
  }, [tasks, persist])

  const toggleComplete = useCallback((id) => {
    persist(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t))
  }, [tasks, persist])

  const setIgnored = useCallback((id) => {
    persist(tasks.map(t => t.id === id ? { ...t, ignored: true } : t))
  }, [tasks, persist])

  const getTodayTasks = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10)
    return tasks.filter(t => t.date === today)
  }, [tasks])

  const getPendingTasks = useCallback(() => {
    return tasks.filter(t => !t.completed)
  }, [tasks])

  return { tasks, addTask, editTask, deleteTask, toggleComplete, setIgnored, getTodayTasks, getPendingTasks }
}
