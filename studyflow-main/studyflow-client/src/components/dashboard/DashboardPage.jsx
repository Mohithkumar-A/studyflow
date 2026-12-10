import { motion } from 'framer-motion'
import GreetingCard from './GreetingCard'
import TodayTasksWidget from './TodayTasksWidget'
import HabitRingWidget from './HabitRingWidget'
import NextClassWidget from './NextClassWidget'
import ProductivityWidget from './ProductivityWidget'
import AcademicSnapshotWidget from './AcademicSnapshotWidget'
import ExamCountdownWidget from './ExamCountdownWidget'
import PortalSyncBadge from './PortalSyncBadge'
import { ArrowPathIcon } from '@heroicons/react/24/outline'
import { useQuote } from '../../hooks/useQuote'

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } }
}

const card = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }

function QuoteBanner() {
  const { quote, loading, refresh } = useQuote()

  return (
    <motion.div
      variants={card}
      className="relative rounded-2xl border border-amber-500/20 bg-gradient-to-r from-gray-900 via-amber-950/20 to-gray-900 shadow-xl"
    >
      {/* Refresh button */}
      <button
        type="button"
        onClick={refresh}
        title="New quote"
        className="absolute top-4 right-4 z-10 text-gray-600 hover:text-amber-400 transition-colors"
      >
        <ArrowPathIcon className="h-4 w-4" />
      </button>

      <div className="px-8 py-7">
        {loading ? (
          <div className="space-y-3 animate-pulse max-w-3xl">
            <div className="h-5 rounded bg-gray-800 w-full" />
            <div className="h-5 rounded bg-gray-800 w-4/5" />
            <div className="h-3 rounded bg-gray-800 w-1/4 mt-3" />
          </div>
        ) : quote ? (
          <div className="flex items-start gap-4">

            {/* Left quote mark */}
            <span
              aria-hidden="true"
              className="font-serif text-5xl leading-none text-amber-400/25 select-none flex-shrink-0 mt-1"
            >
              &ldquo;
            </span>

            {/* Quote content */}
            <div className="flex-1 flex flex-col gap-3 min-w-0 pr-8">
              <div className="h-px w-10 rounded-full bg-amber-400/60" />
              <p className="text-xl font-light italic text-gray-100 leading-relaxed">
                {quote.text}
                <span
                  aria-hidden="true"
                  className="font-serif text-5xl leading-none text-amber-400/25 select-none ml-1 align-bottom"
                >
                  &rdquo;
                </span>
              </p>
              <p className="text-sm font-semibold text-amber-400 tracking-wide">
                — {quote.author}
              </p>
            </div>

          </div>
        ) : (
          <p className="text-sm text-gray-500">Unable to load quote</p>
        )}
      </div>
    </motion.div>
  )
}

export default function DashboardPage() {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-5"
    >
      {/* Row 0: Greeting — full width */}
      <GreetingCard />

      {/* Row 1: Quote banner — full width, large */}
      <QuoteBanner />

      {/* Row 2: Urgent / time-sensitive widgets */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <NextClassWidget />
        <TodayTasksWidget />
        <HabitRingWidget />
      </div>

      {/* Row 3: Performance / metrics widgets */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <ProductivityWidget />
        <AcademicSnapshotWidget />
        <ExamCountdownWidget />
      </div>

      {/* Row 4: Utility strip — portal badge left-anchored at 1/3 width */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <PortalSyncBadge />
        <div className="hidden md:block" />
        <div className="hidden md:block" />
      </div>
    </motion.div>
  )
}
