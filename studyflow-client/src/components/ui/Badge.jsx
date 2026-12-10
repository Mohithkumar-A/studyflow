export default function Badge({ children, variant = 'default', className = '' }) {
  const variants = {
    default: 'bg-gray-700 text-gray-300',
    primary: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
    portal: 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30',
    success: 'bg-green-500/15 text-green-400 border border-green-500/30',
    warning: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
    danger: 'bg-red-500/15 text-red-400 border border-red-500/30',
    accent: 'bg-purple-500/15 text-purple-400 border border-purple-500/30',
    info: 'bg-sky-500/15 text-sky-400 border border-sky-500/30',
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold ${variants[variant]} ${className}`}>
      {children}
    </span>
  )
}
