import { useEffect, useState } from 'react'
import { Award, BarChart3, Download, Percent, TrendingUp } from 'lucide-react'
import {
  Area,
  AreaChart,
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
import { useToast } from '../context/ToastContext'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { APPLICATION_STATUSES, STATUS_STYLES } from '../utils/constants'
import EmptyState from '../components/common/EmptyState'

const PALETTE = ['#4f46e5', '#2563eb', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6']

export default function AnalyticsPage() {
  const toast = useToast()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [exportStatus, setExportStatus] = useState('All')
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const res = await analyticsApi.analytics()
        if (active) setData(res)
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load analytics.'))
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [toast])

  const handleExportCsv = async () => {
    setExporting(true)
    try {
      await analyticsApi.exportCsv(exportStatus)
      toast.success('CSV report downloaded.')
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not export CSV.'))
    } finally {
      setExporting(false)
    }
  }

  if (loading) return <LoadingSpinner label="Analyzing job search metrics..." />

  const summary = data?.summary || {}
  const byStatus = data?.by_status || []
  const byCompany = data?.by_company || []
  const monthlyTrends = data?.monthly_trends || []
  const byWorkMode = data?.by_work_mode || []
  const bySource = data?.by_source || []

  return (
    <div className="space-y-6">
      {/* Header + CSV Export */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Analytics & Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Conversion rates, monthly application trends, and company performance insights.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={exportStatus}
            onChange={(e) => setExportStatus(e.target.value)}
            aria-label="Filter CSV export by status"
            className="input-field w-auto"
          >
            <option value="All">Export: All Statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="btn-primary"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Total Applications</span>
            <BarChart3 className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            {summary.total_applications ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">{summary.interviews_scheduled ?? 0} upcoming interviews</p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Application Success Rate</span>
            <Award className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-3xl font-bold text-emerald-600 dark:text-emerald-400">
            {summary.success_rate ?? 0}%
          </p>
          <p className="mt-1 text-xs text-slate-500">{summary.offers_received ?? 0} offers received</p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Interview Conversion</span>
            <TrendingUp className="h-4 w-4 text-blue-500" />
          </div>
          <p className="mt-2 text-3xl font-bold text-blue-600 dark:text-blue-400">
            {summary.interview_conversion_rate ?? 0}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Submitted roles reaching interview</p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Interview-to-Offer</span>
            <Percent className="h-4 w-4 text-violet-500" />
          </div>
          <p className="mt-2 text-3xl font-bold text-indigo-600 dark:text-indigo-400">
            {summary.interview_to_offer_rate ?? 0}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Interviewed roles turning into offers</p>
        </div>
      </div>

      {/* Monthly Trends & Status Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            12-Month Application Trend
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Volume of applications, interviews, and offers by month
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrends} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorApps" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="short_label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '0.75rem', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="applications"
                  name="Applications"
                  stroke="#4f46e5"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorApps)"
                />
                <Area
                  type="monotone"
                  dataKey="interviews"
                  name="Interviews"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Applications by Status
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Current stage distribution across all tracked applications
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byStatus} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '0.75rem', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Bar dataKey="count" name="Applications" radius={[6, 6, 0, 0]}>
                  {byStatus.map((entry) => (
                    <Cell key={entry.status} fill={STATUS_STYLES[entry.status]?.chart || '#4f46e5'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Company Breakdown + Work Mode + Sources */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">
            Applications by Company
          </h2>
          {byCompany.length === 0 ? (
            <EmptyState icon={BarChart3} title="No company data yet" description="Add applications to compare company pipelines." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800">
                    <th className="py-2.5">Company</th>
                    <th className="py-2.5 text-right">Applications</th>
                    <th className="py-2.5 text-right">Interviews</th>
                    <th className="py-2.5 text-right">Offers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {byCompany.map((row) => (
                    <tr key={row.company}>
                      <td className="py-2.5 font-medium text-slate-900 dark:text-white">{row.company}</td>
                      <td className="py-2.5 text-right text-slate-600 dark:text-slate-300">{row.total}</td>
                      <td className="py-2.5 text-right text-indigo-600 dark:text-indigo-400">{row.interviews}</td>
                      <td className="py-2.5 text-right font-semibold text-emerald-600 dark:text-emerald-400">{row.offers}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card space-y-5 p-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Work Mode Split</h2>
            {byWorkMode.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">No data yet.</p>
            ) : (
              <div className="mt-2 h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={byWorkMode} dataKey="count" nameKey="name" innerRadius={40} outerRadius={66} paddingAngle={4}>
                      {byWorkMode.map((entry, idx) => (
                        <Cell key={entry.name} fill={PALETTE[idx % PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '0.75rem', fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="flex flex-wrap gap-3 text-xs">
              {byWorkMode.map((m, idx) => (
                <span key={m.name} className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PALETTE[idx % PALETTE.length] }} />
                  {m.name} ({m.count})
                </span>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="mb-2.5 text-sm font-semibold text-slate-900 dark:text-white">Top Sources</h3>
            <div className="space-y-2">
              {bySource.slice(0, 5).map((src) => (
                <div key={src.source} className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">{src.source}</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{src.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
