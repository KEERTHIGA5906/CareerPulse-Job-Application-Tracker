import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit3,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
  Plus,
  Trash2,
  User,
} from 'lucide-react'
import {
  applicationsApi,
  extractErrorMessage,
  interviewsApi,
  remindersApi,
} from '../services/api'
import { useToast } from '../context/ToastContext'
import { APPLICATION_STATUSES, formatDate, formatDateTime } from '../utils/constants'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import {
  InterviewStatusBadge,
  PriorityBadge,
  StatusBadge,
} from '../components/common/StatusBadge'
import ConfirmDialog from '../components/common/ConfirmDialog'
import InterviewModal from '../components/interviews/InterviewModal'
import Modal from '../components/common/Modal'

export default function ApplicationDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [app, setApp] = useState(null)
  const [loading, setLoading] = useState(true)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [ivModalOpen, setIvModalOpen] = useState(false)
  const [editingIv, setEditingIv] = useState(null)
  const [savingIv, setSavingIv] = useState(false)

  const [remModalOpen, setRemModalOpen] = useState(false)
  const [remForm, setRemForm] = useState({ title: '', due_at: '', reminder_type: 'Follow-up', description: '' })
  const [savingRem, setSavingRem] = useState(false)

  const loadDetail = useCallback(async () => {
    try {
      const data = await applicationsApi.get(id)
      setApp(data.application)
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Application not found.'))
      navigate('/applications')
    } finally {
      setLoading(false)
    }
  }, [id, navigate, toast])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  const handleStatusChange = async (newStatus) => {
    try {
      await applicationsApi.updateStatus(app.id, newStatus)
      toast.success(`Status moved to ${newStatus}`)
      loadDetail()
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update status.'))
    }
  }

  const handleDeleteApp = async () => {
    setDeleting(true)
    try {
      await applicationsApi.remove(app.id)
      toast.success('Application deleted.')
      navigate('/applications')
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete application.'))
    } finally {
      setDeleting(false)
    }
  }

  const handleSaveInterview = async (payload) => {
    setSavingIv(true)
    try {
      if (editingIv) {
        await interviewsApi.update(editingIv.id, payload)
        toast.success('Interview updated.')
      } else {
        await interviewsApi.create(payload)
        toast.success('Interview scheduled.')
      }
      setIvModalOpen(false)
      setEditingIv(null)
      loadDetail()
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save interview.'))
    } finally {
      setSavingIv(false)
    }
  }

  const handleCreateReminder = async (e) => {
    e.preventDefault()
    setSavingRem(true)
    try {
      await remindersApi.create({
        ...remForm,
        application_id: app.id,
      })
      toast.success('Reminder added.')
      setRemModalOpen(false)
      setRemForm({ title: '', due_at: '', reminder_type: 'Follow-up', description: '' })
      loadDetail()
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to add reminder.'))
    } finally {
      setSavingRem(false)
    }
  }

  const handleToggleReminder = async (remId) => {
    try {
      await remindersApi.toggle(remId)
      loadDetail()
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update reminder.'))
    }
  }

  if (loading || !app) return <LoadingSpinner label="Loading application..." />

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div>
        <Link
          to="/applications"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Applications
        </Link>

        <div className="card p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {app.company_name}
                </h1>
                <StatusBadge status={app.status} />
                <PriorityBadge priority={app.priority} />
              </div>
              <p className="text-base font-medium text-slate-700 dark:text-slate-300">{app.job_title}</p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {app.job_location || 'Location not specified'}
                </span>
                <span className="flex items-center gap-1">
                  <Briefcase className="h-3.5 w-3.5" /> {app.employment_type} · {app.work_mode}
                </span>
                {app.salary_range && (
                  <span className="flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                    <DollarSign className="h-3.5 w-3.5" /> {app.salary_range}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={app.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                aria-label="Update application status"
                className="input-field w-auto"
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <Link to={`/applications/${app.id}/edit`} className="btn-secondary">
                <Edit3 className="h-4 w-4" /> Edit
              </Link>
              <button type="button" onClick={() => setDeleteOpen(true)} className="btn-danger">
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns */}
        <div className="space-y-6 lg:col-span-2">
          {/* Job Description & Personal Notes */}
          <div className="card space-y-5 p-6">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Job Description
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {app.job_description || 'No job description recorded.'}
              </p>
            </div>
            <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Personal Notes
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {app.personal_notes || 'No personal notes added yet.'}
              </p>
            </div>
          </div>

          {/* Interviews */}
          <div className="card p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Interview Rounds ({app.interviews?.length || 0})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Track scheduled rounds, interviewers, and preparation notes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingIv(null)
                  setIvModalOpen(true)
                }}
                className="btn-primary px-3 py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Schedule Interview
              </button>
            </div>

            {(!app.interviews || app.interviews.length === 0) ? (
              <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500 dark:border-slate-800">
                No interviews scheduled for this application yet.
              </p>
            ) : (
              <div className="space-y-3">
                {app.interviews.map((iv) => (
                  <div
                    key={iv.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                            Round {iv.round_number}
                          </span>
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {iv.round_name}
                          </span>
                          <InterviewStatusBadge status={iv.status} />
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {iv.interview_type} · {formatDateTime(iv.scheduled_at)} ({iv.duration_minutes} min)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingIv(iv)
                          setIvModalOpen(true)
                        }}
                        className="btn-secondary px-2.5 py-1 text-xs"
                      >
                        Edit
                      </button>
                    </div>
                    {iv.interviewer_name && (
                      <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                        Interviewer: <span className="font-medium">{iv.interviewer_name}</span>
                        {iv.interviewer_role ? ` (${iv.interviewer_role})` : ''}
                      </p>
                    )}
                    {iv.preparation_notes && (
                      <p className="mt-2 rounded-lg bg-white p-2.5 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                        {iv.preparation_notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Metadata Column */}
        <div className="space-y-6">
          {/* Timeline & URLs */}
          <div className="card space-y-4 p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Application Metadata</h2>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> Applied Date
                </span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {formatDate(app.application_date)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Clock className="h-3.5 w-3.5" /> Deadline
                </span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {formatDate(app.application_deadline)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Source</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {app.application_source || '—'}
                </span>
              </div>
            </div>

            {(app.company_website || app.job_posting_url) && (
              <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                {app.company_website && (
                  <a
                    href={app.company_website}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:bg-slate-800/60 dark:text-indigo-400"
                  >
                    <span className="flex items-center gap-1.5"><Globe className="h-3.5 w-3.5" /> Company Website</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {app.job_posting_url && (
                  <a
                    href={app.job_posting_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:bg-slate-800/60 dark:text-indigo-400"
                  >
                    <span className="flex items-center gap-1.5"><Briefcase className="h-3.5 w-3.5" /> Job Posting Link</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Recruiter Card */}
          <div className="card space-y-3 p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recruiter Information</h2>
            {!app.recruiter_name && !app.recruiter_email && !app.recruiter_contact ? (
              <p className="text-xs text-slate-500">No recruiter contact details saved.</p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {app.recruiter_name && (
                  <p className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                    <User className="h-3.5 w-3.5 text-slate-400" /> {app.recruiter_name}
                  </p>
                )}
                {app.recruiter_email && (
                  <a
                    href={`mailto:${app.recruiter_email}`}
                    className="flex items-center gap-2 text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    <Mail className="h-3.5 w-3.5" /> {app.recruiter_email}
                  </a>
                )}
                {app.recruiter_contact && (
                  <p className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                    <Phone className="h-3.5 w-3.5 text-slate-400" /> {app.recruiter_contact}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Linked Reminders */}
          <div className="card space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Follow-up Reminders</h2>
              <button
                type="button"
                onClick={() => setRemModalOpen(true)}
                className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                + Add
              </button>
            </div>
            {(!app.reminders || app.reminders.length === 0) ? (
              <p className="text-xs text-slate-500">No reminders linked to this role.</p>
            ) : (
              <div className="space-y-2">
                {app.reminders.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-start gap-2.5 rounded-lg border border-slate-100 p-2.5 dark:border-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleReminder(r.id)}
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        r.is_completed
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                      aria-label="Toggle reminder"
                    >
                      {r.is_completed && <CheckCircle2 className="h-3 w-3" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-medium ${
                          r.is_completed ? 'text-slate-400 line-through' : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {r.title}
                      </p>
                      <p className={`text-[11px] ${r.is_overdue ? 'font-semibold text-rose-500' : 'text-slate-400'}`}>
                        {formatDateTime(r.due_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Status History */}
          <div className="card space-y-3 p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Status History</h2>
            <div className="space-y-2.5">
              {(app.status_history || []).map((h) => (
                <div key={h.id} className="flex items-start justify-between gap-2 text-xs">
                  <div>
                    <span className="font-medium text-slate-800 dark:text-slate-200">{h.new_status}</span>
                    {h.note && <p className="text-[11px] text-slate-500">{h.note}</p>}
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-400">{formatDate(h.changed_at)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <InterviewModal
        open={ivModalOpen}
        onClose={() => {
          setIvModalOpen(false)
          setEditingIv(null)
        }}
        onSave={handleSaveInterview}
        applications={[app]}
        initialInterview={editingIv}
        fixedApplicationId={app.id}
        loading={savingIv}
      />

      <Modal
        open={remModalOpen}
        onClose={() => setRemModalOpen(false)}
        title="Add Follow-up Reminder"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateReminder} className="space-y-4">
          <div>
            <label className="label-text">Title *</label>
            <input
              type="text"
              value={remForm.title}
              onChange={(e) => setRemForm((p) => ({ ...p, title: e.target.value }))}
              placeholder={`Follow up with ${app.company_name}`}
              className="input-field"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Type</label>
              <select
                value={remForm.reminder_type}
                onChange={(e) => setRemForm((p) => ({ ...p, reminder_type: e.target.value }))}
                className="input-field"
              >
                <option value="Follow-up">Follow-up</option>
                <option value="Deadline">Deadline</option>
                <option value="Interview">Interview</option>
                <option value="General">General</option>
              </select>
            </div>
            <div>
              <label className="label-text">Due Date & Time *</label>
              <input
                type="datetime-local"
                value={remForm.due_at}
                onChange={(e) => setRemForm((p) => ({ ...p, due_at: e.target.value }))}
                className="input-field"
                required
              />
            </div>
          </div>
          <div>
            <label className="label-text">Notes</label>
            <textarea
              rows={2}
              value={remForm.description}
              onChange={(e) => setRemForm((p) => ({ ...p, description: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRemModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={savingRem} className="btn-primary">
              <Bell className="h-4 w-4" />
              {savingRem ? 'Saving...' : 'Add Reminder'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete Job Application"
        message={`Permanently delete ${app.company_name} (${app.job_title}) and all linked interviews?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDeleteApp}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  )
}
