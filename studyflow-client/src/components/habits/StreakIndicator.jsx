// StreakIndicator.jsx
export default function StreakIndicator({ streak }) {
  return (
    <div className="flex items-center gap-1">
      <span className="text-base">🔥</span>
      <span className={`text-sm font-bold ${streak > 0 ? 'text-orange-400' : 'text-gray-500'}`}>{streak}</span>
      <span className="text-xs text-gray-500">day streak</span>
    </div>
  )
}
