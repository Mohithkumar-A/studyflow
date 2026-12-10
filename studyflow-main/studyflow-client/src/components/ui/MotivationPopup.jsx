import { motion, AnimatePresence } from 'framer-motion'
import { useNotif } from '../../context/NotifContext'
import Badge from './Badge'

const categoryColors = {
  focus: 'primary',
  discipline: 'accent',
  persistence: 'success',
  exam: 'warning',
  health: 'info',
  success: 'portal',
}

export default function MotivationPopup() {
  const { showMotivationPopup, motivationQuote, hideMotivation } = useNotif()

  return (
    <AnimatePresence>
      {showMotivationPopup && motivationQuote && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={hideMotivation}
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 10 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            onClick={e => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl border border-gray-700 bg-gray-900 p-8 shadow-2xl text-center"
          >
            {/* Decorative quote marks */}
            <div className="absolute top-4 left-6 font-display text-7xl leading-none text-blue-500/20 select-none">"</div>
            <div className="absolute bottom-16 right-6 font-display text-7xl leading-none text-purple-500/20 select-none rotate-180">"</div>

            <div className="mb-4 flex justify-center">
              <span className="text-4xl">✨</span>
            </div>

            <p className="relative z-10 text-lg font-semibold leading-relaxed text-white mb-4">
              {motivationQuote.text}
            </p>
            <p className="text-sm text-gray-400 mb-4">— {motivationQuote.author}</p>

            {motivationQuote.category && (
              <div className="mb-6 flex justify-center">
                <Badge variant={categoryColors[motivationQuote.category] || 'default'}>
                  {motivationQuote.category}
                </Badge>
              </div>
            )}

            <button
              onClick={hideMotivation}
              className="w-full rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition-all hover:bg-blue-500 active:scale-95"
            >
              Got it, let's go! 🚀
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
