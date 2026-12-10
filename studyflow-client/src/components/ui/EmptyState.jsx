import { motion } from 'framer-motion'
import Button from './Button'

export default function EmptyState({ icon, message, description, buttonLabel, onButtonClick }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 text-center"
    >
      {icon && (
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-800 text-3xl">
          {icon}
        </div>
      )}
      <p className="text-base font-semibold text-gray-300">{message}</p>
      {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
      {buttonLabel && onButtonClick && (
        <Button variant="primary" className="mt-5" onClick={onButtonClick}>
          {buttonLabel}
        </Button>
      )}
    </motion.div>
  )
}
