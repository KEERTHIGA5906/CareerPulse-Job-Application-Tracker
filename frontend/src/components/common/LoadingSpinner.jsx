export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent dark:border-indigo-400 dark:border-t-transparent" />
      <p className="mt-3 text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  )
}

export function CardSkeleton({ rows = 3 }) {
  return (
    <div className="card space-y-3 p-5">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-4 animate-pulse rounded bg-slate-200/70 dark:bg-slate-800" />
      ))}
    </div>
  )
}
