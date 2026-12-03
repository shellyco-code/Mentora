export const Skeleton = ({ className = 'h-4 w-full' }) => (
  <div className={`bg-subtle rounded-lg animate-pulse ${className}`} aria-hidden="true" />
)

export const CardSkeleton = ({ lines = 3 }) => (
  <div className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-3" aria-hidden="true">
    <Skeleton className="h-5 w-1/3" />
    {Array.from({ length: lines }).map((_, idx) => (
      <Skeleton key={idx} className={`h-4 ${idx === lines - 1 ? 'w-2/3' : 'w-full'}`} />
    ))}
  </div>
)

export default Skeleton
