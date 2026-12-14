import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  Clock,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  User,
  Users,
  Video,
} from 'lucide-react'
import { applicationsApi, extractErrorMessage, interviewsApi } from '../services/api'
import { useToast } from '../context/ToastContext'
import { INTERVIEW_STATUSES, formatDateTime, formatRelativeTime } from '../utils/constants'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { InterviewStatusBadge } from '../components/common/StatusBadge'
import EmptyState from '../components/common/EmptyState'
import InterviewModal from '../components/interviews/InterviewModal'
import ConfirmDialog from '../components/common/ConfirmDialog'

export default function InterviewsPage() {
  const toast = useToast()
  const [interviews, setInterviews] = useState([])
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)

  const [timeframe, setTimeframe] = useState('all')
  const [statusFilter, setStatusFilter] = useState('All')
  const [search, setSearch] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [ivData, appData] = await Promise.all([
        interviewsApi.list({
          timeframe: timeframe === 'all' ? undefined : timeframe,
          status: statusFilter,
          search: search.trim() || undefined,
        }),
        applicationsApi.list({ per_page: 100 }),
      ])
      setInterviews(ivData.interviews || [])
      setApplications(appData.applications || [])
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load interviews.'))
    } finally {
      setLoading(false)
    }
  }, [timeframe, statusFilter, search, toast])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleSave = async (payload) => {
    setSaving(true)
    try {
      if (editing) {
        await interviewsApi.update(editing.id, payload)
        toast.success('Interview updated.')
      } else {
        await interviewsApi.create(payload)
        toast.success('Interview scheduled.')
      }
      setModalOpen(false)
      setEditing(null)
      loadData()
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save interview.'))
    } finally {
      setSaving(false)
    }
  }

  const handleStatusChange = async (id, newStatus) => {
    try {
      await interviewsApi.updateStatus(id, newStatus)
      setInterviews((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
      )
      toast.success(`Interview marked as ${newStatus}`)
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update interview status.'))
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await interviewsApi.remove(deleteTarget.id)
      toast.success('Interview removed.')
      setDeleteTarget(null)
      loadData()
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete interview.'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Interview Management
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Organize interview rounds, meeting links, interviewers, and preparation notes.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/calendar" className="btn-secondary">
            <Calendar className="h-4 w-4" /> Calendar View
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditing(null)
              setModalOpen(true)
            }}
            disabled={applications.length === 0}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" /> Schedule Interview
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Rounds' },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'past', label: 'Past' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTimeframe(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                timeframe === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company or round..."
              className="input-field pl-9 sm:w-56"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field sm:w-40"
          >
            <option value="All">All Statuses</option>
            {INTERVIEW_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <LoadingSpinner label="Loading interviews..." />
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No interviews found"
          description={
            applications.length === 0
              ? 'Add a job application first before scheduling interviews.'
              : 'Schedule an interview round to track preparation notes and times.'
          }
          action={
            applications.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null)
                  setModalOpen(true)
                }}
                className="btn-primary"
              >
                <Plus className="h-4 w-4" /> Schedule Interview
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {interviews.map((iv) => (
            <div key={iv.id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/applications/${iv.application_id}`}
                        className="text-base font-semibold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                      >
                        {iv.company_name}
                      </Link>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        Round {iv.round_number}
                      </span>
                      <InterviewStatusBadge status={iv.status} />
                    </div>
                    <p className="mt-0.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                      {iv.round_name} · {iv.job_title}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                    {formatRelativeTime(iv.scheduled_at)}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-600 dark:text-slate-300 sm:grid-cols-2">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span>{formatDateTime(iv.scheduled_at)} ({iv.duration_minutes}m)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Video className="h-3.5 w-3.5 text-slate-400" />
                    <span>{iv.interview_type}</span>
                  </div>
                  {iv.interviewer_name && (
                    <div className="flex items-center gap-1.5 sm:col-span-2">
                      <User className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        {iv.interviewer_name}
                        {iv.interviewer_role ? ` — ${iv.interviewer_role}` : ''}
                      </span>
                    </div>
                  )}
                </div>

                {iv.meeting_link_or_location && (
                  <div className="mt-3">
                    {iv.meeting_link_or_location.startsWith('http') ? (
                      <a
                        href={iv.meeting_link_or_location}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Join Meeting Link
                      </a>
                    ) : (
                      <p className="text-xs text-slate-500">Location: {iv.meeting_link_or_location}</p>
                    )}
                  </div>
                )}

                {iv.preparation_notes && (
                  <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">Prep Notes: </span>
                    {iv.preparation_notes}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <select
                  value={iv.status}
                  onChange={(e) => handleStatusChange(iv.id, e.target.value)}
                  aria-label={`Update status for ${iv.round_name}`}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
                >
                  {INTERVIEW_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(iv)
                      setModalOpen(true)
                    }}
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(iv)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60"
                    aria-label="Delete interview"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <InterviewModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        onSave={handleSave}
        applications={applications}
        initialInterview={editing}
        loading={saving}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Interview"
        message={`Remove "${deleteTarget?.round_name}" for ${deleteTarget?.company_name}?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
