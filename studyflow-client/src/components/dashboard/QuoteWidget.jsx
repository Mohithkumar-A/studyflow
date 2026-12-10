import { motion } from 'framer-motion'
import { ArrowPathIcon } from '@heroicons/react/24/outline'
import { useQuote } from '../../hooks/useQuote'

const card = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }

export default function QuoteWidget() {
  const { quote, loading, refresh } = useQuote()

  return (
    <motion.div variants={card} className="rounded-2xl border border-gray-800 bg-gray-900 shadow-xl">
      <div className="flex items-center gap-2.5 border-b border-gray-800 px-5 py-4">
        <span className="text-amber-400 text-sm">✨</span>
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-300">Daily Quote</h3>
        <button
          type="button"
          onClick={refresh}
          title="Get new quote"
          className="ml-auto text-gray-500 hover:text-amber-400 transition-colors"
        >
          <ArrowPathIcon className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="p-6 relative min-h-[140px]">
        {loading ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-5 rounded bg-gray-800 w-full" />
            <div className="h-5 rounded bg-gray-800 w-5/6" />
            <div className="h-5 rounded bg-gray-800 w-3/4" />
            <div className="h-3 rounded bg-gray-800 w-1/3 mt-4" />
          </div>
        ) : quote ? (
          <>
            <div className="absolute top-2 left-4 font-display text-6xl leading-none text-amber-400/10 select-none">"</div>
            <div className="mb-3 h-0.5 w-8 rounded-full bg-amber-400/50" />
            <p className="relative z-10 text-lg font-light italic text-gray-200 leading-relaxed mb-4">
              {quote.text}
            </p>
            <p className="text-sm font-medium text-amber-400/70">— {quote.author}</p>
          </>
        ) : (
          <p className="text-sm text-gray-500 text-center py-4">Unable to load quote</p>
        )}
      </div>
    </motion.div>
  )
}
