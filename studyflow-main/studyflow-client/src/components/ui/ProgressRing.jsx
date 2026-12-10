import { useEffect, useState } from 'react'

export default function ProgressRing({ value = 0, size = 120, strokeWidth = 10, color = '#2563EB', label, sublabel }) {
  const [animated, setAnimated] = useState(0)
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (animated / 100) * circumference

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(Math.min(100, Math.max(0, value))), 100)
    return () => clearTimeout(timer)
  }, [value])

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={strokeWidth}
        />
        {/* Progress */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.4,0,0.2,1)' }}
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center text-center">
        {label !== undefined ? (
          <span className="font-display font-bold text-white" style={{ fontSize: size * 0.2 }}>
            {label}
          </span>
        ) : (
          <span className="font-display font-bold text-white" style={{ fontSize: size * 0.18 }}>
            {Math.round(animated)}%
          </span>
        )}
        {sublabel && (
          <span className="text-gray-400" style={{ fontSize: size * 0.1 }}>{sublabel}</span>
        )}
      </div>
    </div>
  )
}
