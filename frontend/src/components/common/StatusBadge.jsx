import { INTERVIEW_STATUS_STYLES, PRIORITY_STYLES, STATUS_STYLES } from '../../utils/constants'

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Applied
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  )
}

export function InterviewStatusBadge({ status }) {
  const cls = INTERVIEW_STATUS_STYLES[status] || INTERVIEW_STATUS_STYLES.Scheduled
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}
    >
      {status}
    </span>
  )
}

export function PriorityBadge({ priority }) {
  const cls = PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${cls}`}>
      {priority}
    </span>
  )
}
