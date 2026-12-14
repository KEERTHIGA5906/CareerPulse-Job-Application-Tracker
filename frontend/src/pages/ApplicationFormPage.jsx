import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import ApplicationForm from '../components/applications/ApplicationForm'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { useToast } from '../context/ToastContext'
import { applicationsApi, extractErrorMessage } from '../services/api'

export default function ApplicationFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()

  const [initialValues, setInitialValues] = useState(null)
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isEdit) return
    let active = true
    const load = async () => {
      try {
        const data = await applicationsApi.get(id)
        if (active) setInitialValues(data.application)
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Application not found.'))
        navigate('/applications')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [id, isEdit, navigate, toast])

  const handleSubmit = async (payload) => {
    setSaving(true)
    try {
      if (isEdit) {
        await applicationsApi.update(id, payload)
        toast.success('Application updated successfully.')
        navigate(`/applications/${id}`)
      } else {
        const res = await applicationsApi.create(payload)
        toast.success('Application added successfully.')
        navigate(`/applications/${res.application.id}`)
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save application.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingSpinner label="Loading application details..." />

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          to={isEdit ? `/applications/${id}` : '/applications'}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {isEdit ? 'Back to Application Details' : 'Back to Applications'}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {isEdit ? `Edit ${initialValues?.company_name || 'Application'}` : 'Add New Job Application'}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isEdit
            ? 'Update role information, recruiter contacts, deadlines, and notes.'
            : 'Record a new opportunity to track progress, interviews, and follow-ups.'}
        </p>
      </div>

      <ApplicationForm
        initialValues={initialValues}
        onSubmit={handleSubmit}
        onCancel={() => navigate(isEdit ? `/applications/${id}` : '/applications')}
        submitLabel={isEdit ? 'Save Changes' : 'Create Application'}
        loading={saving}
      />
    </div>
  )
}
