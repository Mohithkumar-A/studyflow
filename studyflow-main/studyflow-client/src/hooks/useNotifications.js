import { useEffect, useRef, useCallback } from 'react'
import { useNotif } from '../context/NotifContext'
import quotes from '../data/quotes.json'

function playAlarm() {
  try {
    const audio = new Audio('/sounds/alarm.mp3')
    audio.volume = 0.5
    audio.play().catch(() => {})
  } catch { /* ignore */ }
}

function sendBrowserNotif(title, body) {
  if (Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/favicon.svg' })
  }
}

function getRandomQuote(categories = []) {
  const filtered = categories.length
    ? quotes.filter(q => categories.includes(q.category))
    : quotes
  return filtered[Math.floor(Math.random() * filtered.length)]
}

export function useNotifications({ tasks = [], timetable = [] } = {}) {
  const { addNotif, showMotivation } = useNotif()
  const checkedTasks = useRef(new Set())
  const checkedSessions = useRef(new Set())

  const checkTaskReminders = useCallback(() => {
    const now = new Date()
    const todayStr = now.toISOString().slice(0, 10)
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

    for (const task of tasks) {
      if (task.completed || !task.date || !task.time) continue
      if (task.date !== todayStr) continue

      const key = `${task.id}_${task.date}`

      // Exact time match
      if (task.time === currentTime && !checkedTasks.current.has(key)) {
        checkedTasks.current.add(key)
        sendBrowserNotif(`Task Due: ${task.taskName}`, task.subject || '')
        playAlarm()
        addNotif({ type: 'task', title: `Task Due: ${task.taskName}`, body: task.subject || '' })
      }

      // 10 min past due, not ignored
      if (!task.ignored) {
        const [h, m] = task.time.split(':').map(Number)
        const taskMinutes = h * 60 + m
        const nowMinutes = now.getHours() * 60 + now.getMinutes()
        if (nowMinutes - taskMinutes === 10) {
          const ignoreKey = `ignored_${task.id}`
          if (!checkedTasks.current.has(ignoreKey)) {
            checkedTasks.current.add(ignoreKey)
            const quote = getRandomQuote(['discipline', 'focus'])
            showMotivation(quote)
          }
        }
      }
    }
  }, [tasks, addNotif, showMotivation])

  const checkSessionReminders = useCallback(() => {
    const now = new Date()
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    const today = days[now.getDay()]
    const todaySessions = timetable.filter(s => s.day === today)

    for (const session of todaySessions) {
      if (!session.time) continue
      const [h, m] = session.time.split(':').map(Number)
      const sessionMinutes = h * 60 + m
      const nowMinutes = now.getHours() * 60 + now.getMinutes()

      if (sessionMinutes - nowMinutes === 5) {
        const key = `session_${session.subject}_${session.time}`
        if (!checkedSessions.current.has(key)) {
          checkedSessions.current.add(key)
          sendBrowserNotif(`Time to study ${session.subject}`, 'Starts in 5 minutes')
          addNotif({ type: 'session', title: `${session.subject} starts in 5 min`, body: session.classroom || '' })
        }
      }
    }
  }, [timetable, addNotif])

  useEffect(() => {
    const interval = setInterval(() => {
      checkTaskReminders()
      checkSessionReminders()
    }, 30000)
    return () => clearInterval(interval)
  }, [checkTaskReminders, checkSessionReminders])

  return { getRandomQuote }
}
