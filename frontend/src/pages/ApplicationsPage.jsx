import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Edit3,
  ExternalLink,
  Eye,
  Filter,
  MapPin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { applicationsApi, extractErrorMessage } from '../services/api'
import { useToast } from '../context/ToastContext'
import { APPLICATION_STATUSES, EMPLOYMENT_TYPES, WORK_MODES, formatDate } from '../utils/constants'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { PriorityBadge, StatusBadge } from '../components/common/StatusBadge'
import EmptyState from '../components/common/EmptyState'
import ConfirmDialog from '../components/common/ConfirmDialog'

export default function ApplicationsPage() {
  const navigate = useNavigate()
  const toast = useToast()

  const [applications, setApplications] = useState([])
  const [locations, setLocations] = useState([])
  const [pagination, setPagination] = useState({ page: 1, per_page: 8, total: 0, pages: 1 })
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [employmentFilter, setEmploymentFilter] = useState('All')
  const [workModeFilter, setWorkModeFilter] = useState('All')
  const [locationFilter, setLocationFilter] = useState('')
  const [sortBy, setSortBy] = useState('application_date')
  const [sortDir, setSortDir] = useState('desc')
  const [page, setPage] = useState(1)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 280)
    return () => clearTimeout(timer)
  }, [search])

  const loadApplications = useCallback(async () => {
    setLoading(true)
    try {
      const data = await applicationsApi.list({
        search: debouncedSearch,
        status: statusFilter,
        employment_type: employmentFilter,
        work_mode: workModeFilter,
        location: locationFilter,
        sort_by: sortBy,
        sort_dir: sortDir,
        page,
        per_page: 8,
      })
      setApplications(data.applications || [])
      setPagination(data.pagination || { page: 1, per_page: 8, total: 0, pages: 1 })
      setLocations(data.filters?.locations || [])
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to fetch applications.'))
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, statusFilter, employmentFilter, workModeFilter, locationFilter, sortBy, sortDir, page, toast])

  useEffect(() => {
    loadApplications()
  }, [loadApplications])

  const handleQuickStatusChange = async (appId, newStatus) => {
    try {
      await applicationsApi.updateStatus(appId, newStatus)
      setApplications((prev) =>
        prev.map((item) => (item.id === appId ? { ...item, status: newStatus } : item))
      )
      toast.success(`Status updated to ${newStatus}`)
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update status.'))
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await applicationsApi.remove(deleteTarget.id)
      toast.success(`Deleted ${deleteTarget.company_name} application.`)
      setDeleteTarget(null)
      loadApplications()
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete application.'))
    } finally {
      setDeleting(false)
    }
  }

  const resetFilters = () => {
    setSearch('')
    setDebouncedSearch('')
    setStatusFilter('All')
    setEmploymentFilter('All')
    setWorkModeFilter('All')
    setLocationFilter('')
    setSortBy('application_date')
    setSortDir('desc')
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Job Applications
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Search, filter, sort, and manage every role in your pipeline ({pagination.total} total).
          </p>
        </div>
        <Link to="/applications/new" className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Application
        </Link>
      </div>

      {/* Filters & Search Bar */}
      <div className="card p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company or job title..."
              aria-label="Search applications"
              className="input-field pl-9"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
            aria-label="Filter by status"
            className="input-field"
          >
            <option value="All">All Statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={employmentFilter}
            onChange={(e) => {
              setEmploymentFilter(e.target.value)
              setPage(1)
            }}
            aria-label="Filter by employment type"
            className="input-field"
          >
            <option value="All">All Job Types</option>
            {EMPLOYMENT_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <select
            value={locationFilter}
            onChange={(e) => {
              setLocationFilter(e.target.value)
              setPage(1)
            }}
            aria-label="Filter by location"
            className="input-field"
          >
            <option value="">All Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>{loc}</option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={`${sortBy}:${sortDir}`}
              onChange={(e) => {
                const [col, dir] = e.target.value.split(':')
                setSortBy(col)
                setSortDir(dir)
                setPage(1)
              }}
              aria-label="Sort applications"
              className="input-field"
            >
              <option value="application_date:desc">Newest Applied</option>
              <option value="application_date:asc">Oldest Applied</option>
              <option value="company_name:asc">Company (A-Z)</option>
              <option value="job_title:asc">Job Title (A-Z)</option>
              <option value="application_deadline:asc">Upcoming Deadline</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
              <Filter className="h-3.5 w-3.5" /> Work Mode:
            </span>
            {['All', ...WORK_MODES].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setWorkModeFilter(mode)
                  setPage(1)
                }}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  workModeFilter === mode
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
          {(search || statusFilter !== 'All' || employmentFilter !== 'All' || workModeFilter !== 'All' || locationFilter) && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <LoadingSpinner label="Loading job applications..." />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No matching job applications"
          description="Try adjusting your search or filters, or add a new job application to start tracking."
          action={
            <Link to="/applications/new" className="btn-primary">
              <Plus className="h-4 w-4" />
              Add Application
            </Link>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="px-5 py-3.5">Company & Role</th>
                  <th className="px-4 py-3.5">Location & Mode</th>
                  <th className="px-4 py-3.5">Applied</th>
                  <th className="px-4 py-3.5">Deadline</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Priority</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {applications.map((app) => (
                  <tr
                    key={app.id}
                    className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-5 py-4">
                      <Link
                        to={`/applications/${app.id}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                      >
                        {app.company_name}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{app.job_title}</p>
                      {app.salary_range && (
                        <p className="mt-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          {app.salary_range}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        <span>{app.job_location || 'Unspecified'}</span>
                      </div>
                      <span className="mt-1 inline-block text-[11px] text-slate-400">
                        {app.employment_type} · {app.work_mode}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600 dark:text-slate-300">
                      {formatDate(app.application_date)}
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600 dark:text-slate-300">
                      {formatDate(app.application_deadline)}
                    </td>
                    <td className="px-4 py-4">
                      <select
                        value={app.status}
                        onChange={(e) => handleQuickStatusChange(app.id, e.target.value)}
                        aria-label={`Change status for ${app.company_name}`}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {APPLICATION_STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-4">
                      <PriorityBadge priority={app.priority} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        {app.job_posting_url && (
                          <a
                            href={app.job_posting_url}
                            target="_blank"
                            rel="noreferrer"
                            title="Open job posting"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => navigate(`/applications/${app.id}`)}
                          title="View details"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/applications/${app.id}/edit`)}
                          title="Edit application"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(app)}
                          title="Delete application"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
            {applications.map((app) => (
              <div key={app.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/applications/${app.id}`}
                      className="text-sm font-semibold text-slate-900 dark:text-white"
                    >
                      {app.company_name}
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{app.job_title}</p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span>{app.job_location || 'Remote'}</span>
                  <span>·</span>
                  <span>{app.work_mode}</span>
                  <span>·</span>
                  <span>Applied {formatDate(app.application_date)}</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <select
                    value={app.status}
                    onChange={(e) => handleQuickStatusChange(app.id, e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
                  >
                    {APPLICATION_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => navigate(`/applications/${app.id}`)}
                      className="btn-secondary px-2.5 py-1 text-xs"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(app)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/60"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Page <span className="font-semibold text-slate-900 dark:text-white">{pagination.page}</span> of{' '}
                <span className="font-semibold text-slate-900 dark:text-white">{pagination.pages}</span> ({pagination.total} results)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.has_prev}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={!pagination.has_next}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Job Application"
        message={`Are you sure you want to delete "${deleteTarget?.company_name} — ${deleteTarget?.job_title}"? Linked interviews and reminders will also be removed.`}
        confirmLabel="Delete Application"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
