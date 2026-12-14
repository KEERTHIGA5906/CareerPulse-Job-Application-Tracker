import { useEffect, useState } from 'react'
import Modal from '../common/Modal'
import { INTERVIEW_STATUSES, INTERVIEW_TYPES, toDatetimeLocalValue } from '../../utils/constants'

const DEFAULT_FORM = {
  application_id: '',
  round_name: '',
  round_number: 1,
  interview_type: 'Video',
  scheduled_at: '',
  duration_minutes: 45,
  interviewer_name: '',
  interviewer_email: '',
  interviewer_role: '',
  meeting_link_or_location: '',
  preparation_notes: '',
  feedback_notes: '',
  status: 'Scheduled',
}

export default function InterviewModal({
  open,
  onClose,
  onSave,
  applications = [],
  initialInterview = null,
  fixedApplicationId = null,
  loading = false,
}) {
  const [form, setForm] = useState(DEFAULT_FORM)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setError('')
    if (initialInterview) {
      setForm({
        application_id: String(initialInterview.application_id || ''),
        round_name: initialInterview.round_name || '',
        round_number: initialInterview.round_number || 1,
        interview_type: initialInterview.interview_type || 'Video',
        scheduled_at: toDatetimeLocalValue(initialInterview.scheduled_at),
        duration_minutes: initialInterview.duration_minutes || 45,
        interviewer_name: initialInterview.interviewer_name || '',
        interviewer_email: initialInterview.interviewer_email || '',
        interviewer_role: initialInterview.interviewer_role || '',
        meeting_link_or_location: initialInterview.meeting_link_or_location || '',
        preparation_notes: initialInterview.preparation_notes || '',
        feedback_notes: initialInterview.feedback_notes || '',
        status: initialInterview.status || 'Scheduled',
      })
    } else {
      const defaultAppId = fixedApplicationId
        ? String(fixedApplicationId)
        : applications[0]?.id
          ? String(applications[0].id)
          : ''
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
      tomorrow.setHours(11, 0, 0, 0)
      setForm({
        ...DEFAULT_FORM,
        application_id: defaultAppId,
        scheduled_at: toDatetimeLocalValue(tomorrow.toISOString()),
      })
    }
  }, [open, initialInterview, fixedApplicationId, applications])

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.application_id) {
      setError('Please select a job application.')
      return
    }
    if (!form.round_name.trim()) {
      setError('Interview round name is required.')
      return
    }
    if (!form.scheduled_at) {
      setError('Interview date and time are required.')
      return
    }
    onSave({
      ...form,
      application_id: Number(form.application_id),
      round_number: Number(form.round_number) || 1,
      duration_minutes: Number(form.duration_minutes) || 45,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialInterview ? 'Edit Interview' : 'Schedule Interview'}
      subtitle="Keep interviewer details, meeting links, and prep notes organized."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label-text">Job Application *</label>
            <select
              value={form.application_id}
              onChange={handleChange('application_id')}
              disabled={Boolean(fixedApplicationId)}
              className="input-field"
              required
            >
              <option value="">Select an application...</option>
              {applications.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.company_name} — {app.job_title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text">Round Name *</label>
            <input
              type="text"
              value={form.round_name}
              onChange={handleChange('round_name')}
              placeholder="e.g. Technical Round 1"
              className="input-field"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Round #</label>
              <input
                type="number"
                min={1}
                max={20}
                value={form.round_number}
                onChange={handleChange('round_number')}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Duration (min)</label>
              <input
                type="number"
                min={10}
                max={480}
                value={form.duration_minutes}
                onChange={handleChange('duration_minutes')}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label-text">Interview Type</label>
            <select value={form.interview_type} onChange={handleChange('interview_type')} className="input-field">
              {INTERVIEW_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text">Status</label>
            <select value={form.status} onChange={handleChange('status')} className="input-field">
              {INTERVIEW_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text">Date & Time *</label>
            <input
              type="datetime-local"
              value={form.scheduled_at}
              onChange={handleChange('scheduled_at')}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="label-text">Meeting Link / Location</label>
            <input
              type="text"
              value={form.meeting_link_or_location}
              onChange={handleChange('meeting_link_or_location')}
              placeholder="https://meet.google.com/... or Office HQ"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Interviewer Name</label>
            <input
              type="text"
              value={form.interviewer_name}
              onChange={handleChange('interviewer_name')}
              placeholder="e.g. Sarah Jenkins"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Interviewer Role</label>
            <input
              type="text"
              value={form.interviewer_role}
              onChange={handleChange('interviewer_role')}
              placeholder="e.g. Staff Software Engineer"
              className="input-field"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="label-text">Interviewer Email</label>
            <input
              type="email"
              value={form.interviewer_email}
              onChange={handleChange('interviewer_email')}
              placeholder="interviewer@company.com"
              className="input-field"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="label-text">Preparation Notes</label>
            <textarea
              rows={3}
              value={form.preparation_notes}
              onChange={handleChange('preparation_notes')}
              placeholder="Topics to review, questions to ask, system design notes..."
              className="input-field"
            />
          </div>

          {initialInterview && (
            <div className="sm:col-span-2">
              <label className="label-text">Post-Interview Feedback / Reflections</label>
              <textarea
                rows={2}
                value={form.feedback_notes}
                onChange={handleChange('feedback_notes')}
                placeholder="How did the interview go?"
                className="input-field"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary" disabled={loading}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Saving...' : initialInterview ? 'Update Interview' : 'Schedule Interview'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
