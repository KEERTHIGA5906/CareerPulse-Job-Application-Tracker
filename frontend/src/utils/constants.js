export const APPLICATION_STATUSES = [
  'Wishlist',
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
  'Withdrawn',
]

export const EMPLOYMENT_TYPES = [
  'Full-time',
  'Part-time',
  'Internship',
  'Contract',
  'Freelance',
]

export const WORK_MODES = ['Remote', 'Hybrid', 'On-site']
export const PRIORITIES = ['Low', 'Medium', 'High']
export const INTERVIEW_TYPES = ['Phone', 'Video', 'Technical', 'Behavioral', 'On-site', 'Panel', 'Take-home']
export const INTERVIEW_STATUSES = ['Scheduled', 'Completed', 'Cancelled', 'Rescheduled']
export const REMINDER_TYPES = ['Deadline', 'Interview', 'Follow-up', 'General']

export const STATUS_STYLES = {
  Wishlist: {
    badge: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
    dot: 'bg-slate-500',
    chart: '#64748b',
  },
  Applied: {
    badge: 'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800',
    dot: 'bg-blue-500',
    chart: '#2563eb',
  },
  Assessment: {
    badge: 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800',
    dot: 'bg-amber-500',
    chart: '#d97706',
  },
  Interview: {
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800',
    dot: 'bg-indigo-500',
    chart: '#4f46e5',
  },
  Offer: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800',
    dot: 'bg-emerald-500',
    chart: '#10b981',
  },
  Rejected: {
    badge: 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800',
    dot: 'bg-rose-500',
    chart: '#e11d48',
  },
  Withdrawn: {
    badge: 'bg-zinc-100 text-zinc-600 ring-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-zinc-700',
    dot: 'bg-zinc-400',
    chart: '#71717a',
  },
}

export const INTERVIEW_STATUS_STYLES = {
  Scheduled: 'bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800',
  Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800',
  Cancelled: 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800',
  Rescheduled: 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800',
}

export const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  Medium: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  High: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
}

export function formatDate(value) {
  if (!value) return '—'
  const dateObj = new Date(value.length === 10 ? `${value}T00:00:00` : value)
  if (Number.isNaN(dateObj.getTime())) return value
  return dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatDateTime(value) {
  if (!value) return '—'
  const dateObj = new Date(value)
  if (Number.isNaN(dateObj.getTime())) return value
  return dateObj.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatRelativeTime(value) {
  if (!value) return ''
  const dateObj = new Date(value)
  if (Number.isNaN(dateObj.getTime())) return ''
  const diffMs = dateObj.getTime() - Date.now()
  const absMins = Math.round(Math.abs(diffMs) / 60000)
  if (absMins < 60) return diffMs >= 0 ? `in ${absMins}m` : `${absMins}m ago`
  const absHours = Math.round(absMins / 60)
  if (absHours < 24) return diffMs >= 0 ? `in ${absHours}h` : `${absHours}h ago`
  const absDays = Math.round(absHours / 24)
  return diffMs >= 0 ? `in ${absDays}d` : `${absDays}d ago`
}

export function toDatetimeLocalValue(isoString) {
  if (!isoString) return ''
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
