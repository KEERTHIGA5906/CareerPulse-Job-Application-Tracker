import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
  Send,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { analyticsApi, extractErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { StatusBadge } from '../components/common/StatusBadge'
import EmptyState from '../components/common/EmptyState'
import { STATUS_STYLES, formatDate, formatDateTime, formatRelativeTime } from '../utils/constants'

export default function DashboardPage() {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const res = await analyticsApi.dashboard()
        if (active) setData(res)
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load dashboard data.'))
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [toast])

  if (loading) return <LoadingSpinner label="Loading dashboard metrics..." />

  const summary = data?.summary || {}
  const statusData = (data?.status_distribution || []).filter((s) => s.count > 0)
  const monthlyData = data?.monthly_activity || []
  const upcomingInterviews = data?.upcoming_interviews || []
  const upcomingDeadlines = data?.upcoming_deadlines || []
  const recentActivity = data?.recent_activity || []

  const statCards = [
    {
      label: 'Total Applications',
      value: summary.total_applications ?? 0,
      icon: Briefcase,
      color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
    },
    {
      label: 'Applied Jobs',
      value: summary.applied_jobs ?? 0,
      icon: Send,
      color: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    },
    {
      label: 'Interviews Scheduled',
      value: summary.interviews_scheduled ?? 0,
      icon: Users,
      color: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
    },
    {
      label: 'Offers Received',
      value: summary.offers_received ?? 0,
      icon: Award,
      color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      label: 'Rejected',
      value: summary.rejected_applications ?? 0,
      icon: XCircle,
      color: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {user?.full_name?.split(' ')[0] || 'there'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real-time overview of your applications, interview pipeline, and deadlines.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/applications" className="btn-secondary">
            View Pipeline
          </Link>
          <Link to="/applications/new" className="btn-primary">
            <Plus className="h-4 w-4" />
            New Application
          </Link>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${color}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* Conversion Rate Highlight Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="card flex items-center justify-between p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Application Success Rate
            </p>
            <p className="mt-1.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {summary.success_rate ?? 0}%
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Offers out of submitted applications
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>

        <div className="card flex items-center justify-between p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Interview Conversion Rate
            </p>
            <p className="mt-1.5 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              {summary.interview_conversion_rate ?? 0}%
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Applications advancing to interviews
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>

        <div
          onClick={() => navigate('/notifications')}
          className="card flex cursor-pointer items-center justify-between p-5 transition hover:border-amber-300 dark:hover:border-amber-700"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Overdue Deadlines & Tasks
            </p>
            <p
              className={`mt-1.5 text-2xl font-bold ${
                (summary.overdue_tasks ?? 0) > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {summary.overdue_tasks ?? 0}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Click to review reminders & alerts
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Monthly Application Activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Applications submitted vs interviews & offers over recent months
              </p>
            </div>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Full Analytics <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="short_label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '0.75rem',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="applications" name="Applications" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="interviews" name="Interviews" fill="#2563eb" radius={[6, 6, 0, 0]} />
                <Bar dataKey="offers" name="Offers" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Status Distribution
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Breakdown across pipeline stages
            </p>
          </div>
          {statusData.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No applications yet"
              description="Add your first job application to visualize your pipeline."
            />
          ) : (
            <>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="count"
                      nameKey="status"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={3}
                    >
                      {statusData.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_STYLES[entry.status]?.chart || '#64748b'}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '0.75rem',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {statusData.map((item) => (
                  <div key={item.status} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: STATUS_STYLES[item.status]?.chart }}
                      />
                      {item.status}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">{item.count}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Panels: Upcoming Interviews, Upcoming Deadlines, Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Upcoming Interviews */}
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Upcoming Interviews
            </h2>
            <Link
              to="/interviews"
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Manage
            </Link>
          </div>
          {upcomingInterviews.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No upcoming interviews"
              description="Scheduled interview rounds will appear here."
            />
          ) : (
            <div className="space-y-3">
              {upcomingInterviews.map((iv) => (
                <div
                  key={iv.id}
                  onClick={() => navigate(`/applications/${iv.application_id}`)}
                  className="cursor-pointer rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-indigo-800"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {iv.company_name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {iv.round_name} · {iv.interview_type}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                      {formatRelativeTime(iv.scheduled_at)}
                    </span>
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDateTime(iv.scheduled_at)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Deadlines */}
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Application Deadlines
            </h2>
            <Link
              to="/calendar"
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Calendar
            </Link>
          </div>
          {upcomingDeadlines.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No pending deadlines"
              description="Applications with upcoming deadlines will show here."
            />
          ) : (
            <div className="space-y-3">
              {upcomingDeadlines.map((dl) => (
                <div
                  key={dl.id}
                  onClick={() => navigate(`/applications/${dl.id}`)}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {dl.company_name}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{dl.job_title}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        dl.is_overdue
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : dl.days_remaining <= 2
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {dl.is_overdue
                        ? `${Math.abs(dl.days_remaining)}d overdue`
                        : dl.days_remaining === 0
                          ? 'Due today'
                          : `${dl.days_remaining}d left`}
                    </span>
                    <p className="mt-1 text-[11px] text-slate-400">{formatDate(dl.application_deadline)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Application Activity */}
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Activity
            </h2>
            <Link
              to="/applications"
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              All Apps
            </Link>
          </div>
          {recentActivity.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No activity yet"
              description="Status changes and new submissions appear here."
            />
          ) : (
            <div className="space-y-3">
              {recentActivity.map((act) => (
                <div
                  key={act.id}
                  onClick={() => navigate(`/applications/${act.application_id}`)}
                  className="flex cursor-pointer items-start justify-between gap-2 rounded-lg p-2 transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {act.company_name}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {act.note || `${act.job_title}`}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <StatusBadge status={act.new_status} />
                    <p className="mt-1 text-[10px] text-slate-400">{formatRelativeTime(act.changed_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
