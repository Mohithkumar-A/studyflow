export function SkeletonText({ className = '' }) {
  return (
    <div className={`h-4 rounded-lg bg-gray-800 shimmer ${className}`} />
  )
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="h-8 w-8 rounded-lg bg-gray-800 shimmer flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-2/3 rounded-lg bg-gray-800 shimmer" />
        <div className="h-3 w-1/3 rounded-lg bg-gray-800 shimmer" />
      </div>
      <div className="h-6 w-16 rounded-lg bg-gray-800 shimmer" />
    </div>
  )
}

export function SkeletonCard({ className = '' }) {
  return (
    <div className={`rounded-2xl border border-gray-800 bg-gray-900 p-5 space-y-4 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="h-4 w-32 rounded-lg bg-gray-800 shimmer" />
        <div className="h-6 w-6 rounded-lg bg-gray-800 shimmer" />
      </div>
      <div className="space-y-2">
        <div className="h-3.5 w-full rounded-lg bg-gray-800 shimmer" />
        <div className="h-3.5 w-4/5 rounded-lg bg-gray-800 shimmer" />
        <div className="h-3.5 w-3/5 rounded-lg bg-gray-800 shimmer" />
      </div>
      <div className="h-8 w-24 rounded-xl bg-gray-800 shimmer" />
    </div>
  )
}

export default function Skeleton({ variant = 'card', count = 1, className = '' }) {
  const Component = variant === 'row' ? SkeletonRow : variant === 'text' ? SkeletonText : SkeletonCard
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <Component key={i} className={className} />
      ))}
    </>
  )
}
