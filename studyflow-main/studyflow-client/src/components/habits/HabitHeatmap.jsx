import { format, subDays, parseISO } from 'date-fns'

export default function HabitHeatmap({ completionHistory = [] }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = subDays(new Date(), 6 - i)
    const dateStr = format(d, 'yyyy-MM-dd')
    const entry = completionHistory.find(e => e.date === dateStr)
    return { dateStr, label: format(d, 'EEE'), completed: entry?.completed || false }
  })

  return (
    <div className="flex items-center gap-1">
      {days.map(day => (
        <div key={day.dateStr} className="flex flex-col items-center gap-1">
          <div
            title={`${day.label}: ${day.completed ? 'Done ✓' : 'Missed'}`}
            className={`h-5 w-5 rounded-md transition-colors ${day.completed ? 'bg-green-500' : 'bg-gray-800 border border-gray-700'}`}
          />
          <span className="text-[9px] text-gray-600">{day.label[0]}</span>
        </div>
      ))}
    </div>
  )
}
