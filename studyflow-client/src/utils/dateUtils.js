import { format, formatDistanceToNow, isToday, isTomorrow, differenceInDays, parseISO } from 'date-fns'

export function formatDate(date, fmt = 'MMM d, yyyy') {
  try {
    const d = typeof date === 'string' ? parseISO(date) : date
    return format(d, fmt)
  } catch {
    return '--'
  }
}

export function formatFullDate(date) {
  try {
    const d = typeof date === 'string' ? parseISO(date) : date
    return format(d, 'EEEE, MMMM d yyyy')
  } catch {
    return '--'
  }
}

export function daysUntil(date) {
  try {
    const d = typeof date === 'string' ? parseISO(date) : date
    return differenceInDays(d, new Date())
  } catch {
    return null
  }
}

export function timeAgo(date) {
  try {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date)
    return formatDistanceToNow(d, { addSuffix: true })
  } catch {
    return '--'
  }
}

export function isTodayDate(date) {
  try {
    const d = typeof date === 'string' ? parseISO(date) : date
    return isToday(d)
  } catch {
    return false
  }
}

export function getGreeting(name = '') {
  const h = new Date().getHours()
  let greeting
  if (h < 12) greeting = 'Good Morning'
  else if (h < 17) greeting = 'Good Afternoon'
  else greeting = 'Good Evening'
  return name ? `${greeting}, ${name}` : greeting
}

export function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

export function formatDayLabel(dateStr) {
  try {
    const d = parseISO(dateStr)
    if (isToday(d)) return 'Today'
    if (isTomorrow(d)) return 'Tomorrow'
    return format(d, 'EEE, MMM d')
  } catch {
    return dateStr
  }
}

export function getLast7Days() {
  const days = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(d.toISOString().slice(0, 10))
  }
  return days
}

export function formatTime(timeStr) {
  if (!timeStr) return ''
  try {
    const [h, m] = timeStr.split(':')
    const hour = parseInt(h)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    const h12 = hour % 12 || 12
    return `${h12}:${m} ${ampm}`
  } catch {
    return timeStr
  }
}
