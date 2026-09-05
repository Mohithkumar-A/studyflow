import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import { formatFullDate } from '../../utils/dateUtils'

const card = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } }
}

export default function GreetingCard() {
  const { user } = useAuth()
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening'
  const emoji = hour < 12 ? '🌅' : hour < 17 ? '☀️' : '🌙'

  return (
    <motion.div
      variants={card}
      className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-700 to-purple-700 p-6 shadow-xl"
    >
      {/* Decorative circles */}
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/5" />
      <div className="pointer-events-none absolute -bottom-6 right-20 h-24 w-24 rounded-full bg-white/5" />
      <div className="pointer-events-none absolute top-0 left-1/3 h-full w-px bg-white/5" />

      <div className="relative">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-blue-200">{formatFullDate(new Date())}</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-white">
              {greeting}, {user?.name?.split(' ')[0] || 'Student'} {emoji}
            </h2>
            <p className="mt-2 text-sm text-blue-200 max-w-md">
              Your academic command center is ready. Let's make today count.
            </p>
          </div>
          <div className="hidden md:flex flex-col items-end text-right">
            <span className="text-4xl">{emoji}</span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
