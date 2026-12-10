// Daily productivity score formula
// score = (tasksScore * 0.40) + (habitsScore * 0.30) + (studyScore * 0.30)

import { isToday, parseISO } from 'date-fns'

export function calcProductivityScore({ tasks, habits, studyHoursToday = 0 }) {
  const tasksScore = calcTasksScore(tasks)
  const habitsScore = calcHabitsScore(habits)
  const studyScore = calcStudyScore(studyHoursToday)

  const total = (tasksScore * 0.40) + (habitsScore * 0.30) + (studyScore * 0.30)

  return {
    total: Math.round(total),
    tasksScore: Math.round(tasksScore),
    habitsScore: Math.round(habitsScore),
    studyScore: Math.round(studyScore),
  }
}

function calcTasksScore(tasks) {
  if (!tasks || tasks.length === 0) return 0
  const todayTasks = tasks.filter(t => {
    if (!t.date) return false
    try { return isToday(parseISO(t.date)) } catch { return false }
  })
  if (todayTasks.length === 0) return 0
  const completed = todayTasks.filter(t => t.completed).length
  return Math.min(100, (completed / todayTasks.length) * 100)
}

function calcHabitsScore(habits) {
  if (!habits || habits.length === 0) return 0
  const todayStr = new Date().toISOString().slice(0, 10)
  const completed = habits.filter(h => {
    const entry = h.completionHistory?.find(e => e.date === todayStr)
    return entry?.completed
  }).length
  return Math.min(100, (completed / habits.length) * 100)
}

function calcStudyScore(studyHoursToday) {
  return Math.min(parseFloat(studyHoursToday) / 5, 1) * 100
}

export function getScoreColor(score) {
  if (score >= 70) return '#16A34A'
  if (score >= 40) return '#F59E0B'
  return '#DC2626'
}

export function getScoreLabel(score) {
  if (score >= 70) return 'On Fire 🔥'
  if (score >= 40) return 'Getting There 💪'
  return 'Needs Boost ⚡'
}

export function saveProductivityScore(userId, score) {
  const key = `studyflow_productivity_${userId}`
  const today = new Date().toISOString().slice(0, 10)
  const stored = JSON.parse(localStorage.getItem(key) || '{}')
  stored[today] = score
  // Keep only last 30 days
  const keys = Object.keys(stored).sort().slice(-30)
  const trimmed = {}
  keys.forEach(k => { trimmed[k] = stored[k] })
  localStorage.setItem(key, JSON.stringify(trimmed))
}

export function getLast7DaysScores(userId) {
  const key = `studyflow_productivity_${userId}`
  const stored = JSON.parse(localStorage.getItem(key) || '{}')
  const result = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const dateStr = d.toISOString().slice(0, 10)
    result.push({ date: dateStr, score: stored[dateStr] || 0 })
  }
  return result
}
