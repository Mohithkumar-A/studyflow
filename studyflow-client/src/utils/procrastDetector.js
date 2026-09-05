// Procrastination pattern analysis engine
import { parseISO, getHours, getDay, format, subDays } from 'date-fns'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function analyzeProcrastination(tasks, habits) {
  const insights = []

  // Analyze last 14 days of task data
  const cutoff = subDays(new Date(), 14)
  const recentTasks = tasks.filter(t => {
    if (!t.date) return false
    try { return parseISO(t.date) >= cutoff } catch { return false }
  })

  // Find time slots with highest rate of incomplete tasks
  const timeSlotMap = {}
  for (const task of recentTasks) {
    if (!task.time || task.completed) continue
    const hour = parseInt(task.time.split(':')[0])
    const slot = `${hour}:00–${hour + 1}:00`
    if (!timeSlotMap[slot]) timeSlotMap[slot] = { total: 0, incomplete: 0 }
    timeSlotMap[slot].total++
    timeSlotMap[slot].incomplete++
  }
  for (const task of recentTasks) {
    if (!task.time || !task.completed) continue
    const hour = parseInt(task.time.split(':')[0])
    const slot = `${hour}:00–${hour + 1}:00`
    if (!timeSlotMap[slot]) timeSlotMap[slot] = { total: 0, incomplete: 0 }
    timeSlotMap[slot].total++
  }

  // Find worst time slot
  let worstSlot = null
  let worstRate = 0
  for (const [slot, data] of Object.entries(timeSlotMap)) {
    if (data.total >= 3) {
      const rate = data.incomplete / data.total
      if (rate > worstRate) {
        worstRate = rate
        worstSlot = { slot, ...data, rate }
      }
    }
  }

  if (worstSlot && worstRate > 0.5) {
    insights.push({
      type: 'time_slot',
      title: 'Peak Procrastination Window',
      message: `You frequently skip tasks during ${worstSlot.slot} (${worstSlot.incomplete} out of ${worstSlot.total} tasks incomplete).`,
      recommendation: `Schedule lighter review tasks or take a planned break during this window.`,
      severity: worstRate > 0.75 ? 'high' : 'medium',
    })
  }

  // Day of week analysis
  const dayMap = {}
  for (const task of recentTasks) {
    if (!task.date) continue
    try {
      const day = getDay(parseISO(task.date))
      if (!dayMap[day]) dayMap[day] = { total: 0, incomplete: 0 }
      dayMap[day].total++
      if (!task.completed) dayMap[day].incomplete++
    } catch { /* skip */ }
  }

  let worstDay = null
  let worstDayRate = 0
  for (const [day, data] of Object.entries(dayMap)) {
    if (data.total >= 2) {
      const rate = data.incomplete / data.total
      if (rate > worstDayRate) {
        worstDayRate = rate
        worstDay = { day: DAYS[parseInt(day)], ...data, rate }
      }
    }
  }

  if (worstDay && worstDayRate > 0.6) {
    insights.push({
      type: 'day_of_week',
      title: 'Weak Day Pattern',
      message: `${worstDay.day}s show the highest task skip rate (${Math.round(worstDayRate * 100)}% incomplete).`,
      recommendation: `Plan fewer high-effort tasks on ${worstDay.day}s. Use it for catch-up or rest.`,
      severity: worstDayRate > 0.8 ? 'high' : 'medium',
    })
  }

  // Habit drop analysis
  if (habits && habits.length > 0) {
    const now = new Date()
    const habitDropDays = {}
    for (const habit of habits) {
      const history = habit.completionHistory || []
      for (const entry of history) {
        if (!entry.completed) {
          try {
            const day = getDay(parseISO(entry.date))
            habitDropDays[day] = (habitDropDays[day] || 0) + 1
          } catch { /* skip */ }
        }
      }
    }

    let mostDropDay = null
    let maxDrops = 0
    for (const [day, count] of Object.entries(habitDropDays)) {
      if (count > maxDrops) {
        maxDrops = count
        mostDropDay = DAYS[parseInt(day)]
      }
    }

    const totalDrops = Object.values(habitDropDays).reduce((a, b) => a + b, 0)
    if (totalDrops > 3 && mostDropDay) {
      insights.push({
        type: 'habit_drops',
        title: 'Habit Streak Vulnerability',
        message: `Your habits dropped ${totalDrops} times this month. Most drops happened on ${mostDropDay}s.`,
        recommendation: `Set a ${mostDropDay} reminder 30 minutes earlier to protect your habit streaks.`,
        severity: totalDrops > 8 ? 'high' : 'medium',
      })
    }
  }

  // Completion trend
  const completedCount = recentTasks.filter(t => t.completed).length
  const completionRate = recentTasks.length > 0 ? (completedCount / recentTasks.length) * 100 : 0
  if (recentTasks.length > 5) {
    insights.push({
      type: 'overall',
      title: '14-Day Task Completion',
      message: `You completed ${completedCount} of ${recentTasks.length} tasks (${Math.round(completionRate)}%) in the last 14 days.`,
      recommendation: completionRate < 50
        ? `Try breaking large tasks into smaller 30-minute chunks.`
        : `Great consistency! Keep this momentum going.`,
      severity: completionRate < 50 ? 'medium' : 'low',
    })
  }

  return insights
}
