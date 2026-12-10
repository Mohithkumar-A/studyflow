import { motion } from 'framer-motion'

export default function Card({ title, icon, children, className = '', delay = 0, noPadding = false }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: 'easeOut' }}
      className={`rounded-2xl border border-gray-800 bg-gray-900 shadow-xl dark:border-gray-800 dark:bg-gray-900 ${className}`}
    >
      {title && (
        <div className="flex items-center gap-2.5 border-b border-gray-800 px-5 py-4">
          {icon && <span className="text-blue-400">{icon}</span>}
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-300">{title}</h3>
        </div>
      )}
      <div className={noPadding ? '' : 'p-5'}>
        {children}
      </div>
    </motion.div>
  )
}
