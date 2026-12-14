import { useEffect, useState } from 'react'
import {
  APPLICATION_STATUSES,
  EMPLOYMENT_TYPES,
  PRIORITIES,
  WORK_MODES,
} from '../../utils/constants'

const DEFAULT_VALUES = {
  company_name: '',
  job_title: '',
  job_description: '',
  job_location: '',
  employment_type: 'Full-time',
  work_mode: 'Hybrid',
  salary_range: '',
  application_date: new Date().toISOString().slice(0, 10),
  application_deadline: '',
  application_source: '',
  company_website: '',
  job_posting_url: '',
  recruiter_name: '',
  recruiter_email: '',
  recruiter_contact: '',
  status: 'Applied',
  priority: 'Medium',
  personal_notes: '',
}

export default function ApplicationForm({ initialValues, onSubmit, onCancel, submitLabel = 'Save Application', loading = false }) {
  const [form, setForm] = useState(DEFAULT_VALUES)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (initialValues) {
      setForm({
        ...DEFAULT_VALUES,
        ...initialValues,
        application_date: initialValues.application_date || DEFAULT_VALUES.application_date,
        application_deadline: initialValues.application_deadline || '',
        job_description: initialValues.job_description || '',
        job_location: initialValues.job_location || '',
        salary_range: initialValues.salary_range || '',
        application_source: initialValues.application_source || '',
        company_website: initialValues.company_website || '',
        job_posting_url: initialValues.job_posting_url || '',
        recruiter_name: initialValues.recruiter_name || '',
        recruiter_email: initialValues.recruiter_email || '',
        recruiter_contact: initialValues.recruiter_contact || '',
        personal_notes: initialValues.personal_notes || '',
      })
    }
  }, [initialValues])

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  const validate = () => {
    const next = {}
    if (!form.company_name.trim()) next.company_name = 'Company name is required.'
    if (!form.job_title.trim()) next.job_title = 'Job title is required.'
    if (!form.application_date) next.application_date = 'Application date is required.'
    if (form.recruiter_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.recruiter_email.trim())) {
      next.recruiter_email = 'Enter a valid email address.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validate()) return
    onSubmit({
      ...form,
      application_deadline: form.application_deadline || null,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Core Role Details */}
      <div className="card p-6">
        <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">
          Role & Company Information
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="company_name">Company Name *</label>
            <input
              id="company_name"
              name="company_name"
              type="text"
              value={form.company_name}
              onChange={handleChange('company_name')}
              placeholder="e.g. Stripe, Linear, Google"
              className="input-field"
              required
            />
            {errors.company_name && <p className="mt-1 text-xs text-rose-500">{errors.company_name}</p>}
          </div>

          <div>
            <label className="label-text" htmlFor="job_title">Job Title *</label>
            <input
              id="job_title"
              name="job_title"
              type="text"
              value={form.job_title}
              onChange={handleChange('job_title')}
              placeholder="e.g. Senior Full-Stack Engineer"
              className="input-field"
              required
            />
            {errors.job_title && <p className="mt-1 text-xs text-rose-500">{errors.job_title}</p>}
          </div>

          <div>
            <label className="label-text" htmlFor="job_location">Job Location</label>
            <input
              id="job_location"
              name="job_location"
              type="text"
              value={form.job_location}
              onChange={handleChange('job_location')}
              placeholder="e.g. San Francisco, CA or Remote"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text" htmlFor="salary_range">Salary Range</label>
            <input
              id="salary_range"
              name="salary_range"
              type="text"
              value={form.salary_range}
              onChange={handleChange('salary_range')}
              placeholder="e.g. $140,000 - $175,000"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text" htmlFor="employment_type">Employment Type</label>
            <select
              id="employment_type"
              name="employment_type"
              value={form.employment_type}
              onChange={handleChange('employment_type')}
              className="input-field"
            >
              {EMPLOYMENT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text" htmlFor="work_mode">Work Mode</label>
            <select
              id="work_mode"
              name="work_mode"
              value={form.work_mode}
              onChange={handleChange('work_mode')}
              className="input-field"
            >
              {WORK_MODES.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="label-text" htmlFor="job_description">Job Description</label>
            <textarea
              id="job_description"
              name="job_description"
              rows={3}
              value={form.job_description}
              onChange={handleChange('job_description')}
              placeholder="Key responsibilities, tech stack, or role summary..."
              className="input-field"
            />
          </div>
        </div>
      </div>

      {/* Application Tracking */}
      <div className="card p-6">
        <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">
          Application Timeline & Links
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="label-text" htmlFor="status">Application Status</label>
            <select
              id="status"
              name="status"
              value={form.status}
              onChange={handleChange('status')}
              className="input-field"
            >
              {APPLICATION_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text" htmlFor="priority">Priority</label>
            <select
              id="priority"
              name="priority"
              value={form.priority}
              onChange={handleChange('priority')}
              className="input-field"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text" htmlFor="application_source">Application Source</label>
            <input
              id="application_source"
              name="application_source"
              type="text"
              value={form.application_source}
              onChange={handleChange('application_source')}
              placeholder="e.g. LinkedIn, Referral, Wellfound"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text" htmlFor="application_date">Application Date *</label>
            <input
              id="application_date"
              name="application_date"
              type="date"
              value={form.application_date}
              onChange={handleChange('application_date')}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="label-text" htmlFor="application_deadline">Application Deadline</label>
            <input
              id="application_deadline"
              name="application_deadline"
              type="date"
              value={form.application_deadline}
              onChange={handleChange('application_deadline')}
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text" htmlFor="company_website">Company Website</label>
            <input
              id="company_website"
              name="company_website"
              type="text"
              value={form.company_website}
              onChange={handleChange('company_website')}
              placeholder="https://company.com"
              className="input-field"
            />
          </div>

          <div className="md:col-span-3">
            <label className="label-text" htmlFor="job_posting_url">Job Posting URL</label>
            <input
              id="job_posting_url"
              name="job_posting_url"
              type="text"
              value={form.job_posting_url}
              onChange={handleChange('job_posting_url')}
              placeholder="https://company.com/careers/role-id"
              className="input-field"
            />
          </div>
        </div>
      </div>

      {/* Recruiter & Personal Notes */}
      <div className="card p-6">
        <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">
          Recruiter Contact & Personal Notes
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="label-text" htmlFor="recruiter_name">Recruiter Name</label>
            <input
              id="recruiter_name"
              name="recruiter_name"
              type="text"
              value={form.recruiter_name}
              onChange={handleChange('recruiter_name')}
              placeholder="e.g. Hannah Kim"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text" htmlFor="recruiter_email">Recruiter Email</label>
            <input
              id="recruiter_email"
              name="recruiter_email"
              type="email"
              value={form.recruiter_email}
              onChange={handleChange('recruiter_email')}
              placeholder="recruiter@company.com"
              className="input-field"
            />
            {errors.recruiter_email && <p className="mt-1 text-xs text-rose-500">{errors.recruiter_email}</p>}
          </div>

          <div>
            <label className="label-text" htmlFor="recruiter_contact">Recruiter Phone / Handle</label>
            <input
              id="recruiter_contact"
              name="recruiter_contact"
              type="text"
              value={form.recruiter_contact}
              onChange={handleChange('recruiter_contact')}
              placeholder="+1 (415) 555-0142"
              className="input-field"
            />
          </div>

          <div className="md:col-span-3">
            <label className="label-text" htmlFor="personal_notes">Personal Notes</label>
            <textarea
              id="personal_notes"
              name="personal_notes"
              rows={4}
              value={form.personal_notes}
              onChange={handleChange('personal_notes')}
              placeholder="Preparation reminders, referral context, compensation discussion, or follow-up items..."
              className="input-field"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        <button type="button" onClick={onCancel} className="btn-secondary" disabled={loading}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
