import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
} from 'lucide-react'
import {
  applicationsApi,
  extractErrorMessage,
  notificationsApi,
  remindersApi,
} from '../services/api'
import { useToast } from '../context/ToastContext'
import { REMINDER_TYPES, formatDateTime, formatRelativeTime } from '../utils/constants'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import EmptyState from '../components/common/EmptyState'
import Modal from '../components/common/Modal'

export default function NotificationsPage() {
  const toast = useToast()
  const [notifications, setNotifications] = useState([])
  const [reminders, setReminders] = useState([])
  const [applications, setApplications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)

  const [categoryFilter, setCategoryFilter] = useState('all')
  const [remFilter, setRemFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: '',
    description: '',
    due_at: '',
    reminder_type: 'Follow-up',
    application_id: '',
  })

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [notifRes, remRes, appRes] = await Promise.all([
        notificationsApi.list({ category: categoryFilter }),
        remindersApi.list({ status: remFilter === 'all' ? undefined : remFilter }),
        applicationsApi.list({ per_page: 100 }),
      ])
      setNotifications(notifRes.notifications || [])
      setUnreadCount(notifRes.unread_count || 0)
      setReminders(remRes.reminders || [])
      setApplications(appRes.applications || [])
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load alerts & reminders.'))
    } finally {
      setLoading(false)
    }
  }, [categoryFilter, remFilter, toast])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleMarkRead = async (id) => {
    try {
      await notificationsApi.markRead(id)
      loadAll()
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update notification.'))
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead()
      toast.success('All notifications marked as read.')
      loadAll()
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to mark all as read.'))
    }
  }

  const handleDeleteNotif = async (id) => {
    try {
      await notificationsApi.remove(id)
      loadAll()
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not delete notification.'))
    }
  }

  const handleCreateReminder = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await remindersApi.create({
        ...form,
        application_id: form.application_id ? Number(form.application_id) : null,
      })
      toast.success('Reminder created.')
      setModalOpen(false)
      setForm({ title: '', description: '', due_at: '', reminder_type: 'Follow-up', application_id: '' })
      loadAll()
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to create reminder.'))
    } finally {
      setSaving(false)
    }
  }

  const handleToggleReminder = async (id) => {
    try {
      await remindersApi.toggle(id)
      loadAll()
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to toggle reminder.'))
    }
  }

  const handleDeleteReminder = async (id) => {
    try {
      await remindersApi.remove(id)
      toast.success('Reminder deleted.')
      loadAll()
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete reminder.'))
    }
  }

  const overdueCount = reminders.filter((r) => r.is_overdue).length

  if (loading) return <LoadingSpinner label="Syncing reminders & notifications..." />

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Reminders & Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Stay ahead of upcoming interviews, application deadlines, and overdue follow-ups.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {unreadCount > 0 && (
            <button type="button" onClick={handleMarkAllRead} className="btn-secondary">
              <CheckCheck className="h-4 w-4" /> Mark All Read ({unreadCount})
            </button>
          )}
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> New Reminder
          </button>
        </div>
      </div>

      {overdueCount > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200">
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-500" />
          <span>
            You have <strong>{overdueCount}</strong> overdue task(s) needing attention.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Notifications Feed */}
        <div className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              In-App Notifications ({unreadCount} unread)
            </h2>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="all">All Categories</option>
              <option value="interview">Interviews</option>
              <option value="deadline">Deadlines</option>
              <option value="reminder">Reminders</option>
              <option value="status_update">Status Updates</option>
            </select>
          </div>

          {notifications.length === 0 ? (
            <EmptyState icon={Bell} title="All caught up" description="No notifications match the selected category." />
          ) : (
            <div className="space-y-2.5">
              {notifications.map((n) => {
                const badgeTone =
                  n.severity === 'urgent'
                    ? 'border-l-4 border-l-rose-500 bg-rose-50/40 dark:bg-rose-950/20'
                    : n.severity === 'warning'
                      ? 'border-l-4 border-l-amber-500 bg-amber-50/40 dark:bg-amber-950/20'
                      : n.severity === 'success'
                        ? 'border-l-4 border-l-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20'
                        : 'border-l-4 border-l-indigo-500'

                return (
                  <div
                    key={n.id}
                    className={`rounded-xl border border-slate-100 p-3.5 transition dark:border-slate-800 ${badgeTone} ${
                      n.is_read ? 'opacity-70' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</p>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {formatRelativeTime(n.created_at)}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      {n.application_id ? (
                        <Link
                          to={`/applications/${n.application_id}`}
                          className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          Open Application
                        </Link>
                      ) : (
                        <span />
                      )}
                      <div className="flex items-center gap-2">
                        {!n.is_read && (
                          <button
                            type="button"
                            onClick={() => handleMarkRead(n.id)}
                            className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/60"
                          >
                            <Check className="h-3 w-3" /> Mark Read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteNotif(n.id)}
                          className="rounded p-1 text-slate-400 hover:text-rose-500"
                          aria-label="Delete notification"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Reminders & Follow-up Tasks */}
        <div className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Follow-up Reminders ({reminders.length})
            </h2>
            <select
              value={remFilter}
              onChange={(e) => setRemFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="all">All Tasks</option>
              <option value="pending">Pending</option>
              <option value="overdue">Overdue Only</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          {reminders.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No reminders yet"
              description="Create follow-up tasks or deadline reminders to stay organized."
            />
          ) : (
            <div className="space-y-2.5">
              {reminders.map((rem) => (
                <div
                  key={rem.id}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 transition ${
                    rem.is_overdue
                      ? 'border-rose-200 bg-rose-50/50 dark:border-rose-900/50 dark:bg-rose-950/20'
                      : 'border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleReminder(rem.id)}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                      rem.is_completed
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-slate-300 hover:border-indigo-500 dark:border-slate-600'
                    }`}
                    aria-label="Toggle reminder completion"
                  >
                    {rem.is_completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`text-sm font-semibold ${
                          rem.is_completed
                            ? 'text-slate-400 line-through'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {rem.title}
                      </p>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {rem.reminder_type}
                      </span>
                      {rem.is_overdue && (
                        <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                          Overdue
                        </span>
                      )}
                    </div>
                    {rem.description && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{rem.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {formatDateTime(rem.due_at)}
                      </span>
                      {rem.company_name && (
                        <Link
                          to={`/applications/${rem.application_id}`}
                          className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          {rem.company_name}
                        </Link>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteReminder(rem.id)}
                    className="rounded p-1 text-slate-400 hover:text-rose-500"
                    aria-label="Delete reminder"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Reminder" maxWidth="max-w-md">
        <form onSubmit={handleCreateReminder} className="space-y-4">
          <div>
            <label className="label-text">Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Follow up with Stripe recruiter"
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label-text">Linked Application (Optional)</label>
            <select
              value={form.application_id}
              onChange={(e) => setForm((p) => ({ ...p, application_id: e.target.value }))}
              className="input-field"
            >
              <option value="">General reminder (no linked app)</option>
              {applications.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.company_name} — {a.job_title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Type</label>
              <select
                value={form.reminder_type}
                onChange={(e) => setForm((p) => ({ ...p, reminder_type: e.target.value }))}
                className="input-field"
              >
                {REMINDER_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Due Date & Time *</label>
              <input
                type="datetime-local"
                value={form.due_at}
                onChange={(e) => setForm((p) => ({ ...p, due_at: e.target.value }))}
                className="input-field"
                required
              />
            </div>
          </div>
          <div>
            <label className="label-text">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Create Reminder'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
