import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, Plus } from 'lucide-react'
import { applicationsApi, extractErrorMessage, interviewsApi, remindersApi } from '../services/api'
import { useToast } from '../context/ToastContext'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import InterviewModal from '../components/interviews/InterviewModal'
import { formatDateTime } from '../utils/constants'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function CalendarPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [selectedDay, setSelectedDay] = useState(() => new Date().toISOString().slice(0, 10))
  const [interviews, setInterviews] = useState([])
  const [applications, setApplications] = useState([])
  const [reminders, setReminders] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const loadCalendarData = async () => {
    setLoading(true)
    try {
      const [ivRes, appRes, remRes] = await Promise.all([
        interviewsApi.list(),
        applicationsApi.list({ per_page: 100 }),
        remindersApi.list({ status: 'pending' }),
      ])
      setInterviews(ivRes.interviews || [])
      setApplications(appRes.applications || [])
      setReminders(remRes.reminders || [])
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load calendar events.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCalendarData()
  }, [])

  const eventsByDate = useMemo(() => {
    const map = {}
    const pushEvent = (dateKey, evt) => {
      if (!dateKey) return
      if (!map[dateKey]) map[dateKey] = []
      map[dateKey].push(evt)
    }

    interviews.forEach((iv) => {
      const key = iv.scheduled_at?.slice(0, 10)
      pushEvent(key, {
        id: `iv-${iv.id}`,
        type: 'interview',
        title: `${iv.company_name}: ${iv.round_name}`,
        subtitle: `${iv.interview_type} · ${formatDateTime(iv.scheduled_at)}`,
        applicationId: iv.application_id,
        color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-200',
      })
    })

    applications.forEach((app) => {
      if (app.application_deadline) {
        pushEvent(app.application_deadline, {
          id: `dl-${app.id}`,
          type: 'deadline',
          title: `Deadline: ${app.company_name}`,
          subtitle: `${app.job_title} (${app.status})`,
          applicationId: app.id,
          color: 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-200',
        })
      }
    })

    reminders.forEach((rem) => {
      const key = rem.due_at?.slice(0, 10)
      pushEvent(key, {
        id: `rem-${rem.id}`,
        type: 'reminder',
        title: rem.title,
        subtitle: `Task · ${formatDateTime(rem.due_at)}`,
        applicationId: rem.application_id,
        color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200',
      })
    })

    return map
  }, [interviews, applications, reminders])

  const calendarCells = useMemo(() => {
    const year = currentMonth.getFullYear()
    const month = currentMonth.getMonth()
    const firstDayIdx = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    const cells = []
    for (let i = 0; i < firstDayIdx; i += 1) {
      cells.push({ dateKey: null, day: null })
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      cells.push({ dateKey: key, day: d })
    }
    return cells
  }, [currentMonth])

  const handleSaveInterview = async (payload) => {
    setSaving(true)
    try {
      await interviewsApi.create(payload)
      toast.success('Interview scheduled on calendar.')
      setModalOpen(false)
      loadCalendarData()
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not schedule interview.'))
    } finally {
      setSaving(false)
    }
  }

  const todayKey = new Date().toISOString().slice(0, 10)
  const selectedEvents = eventsByDate[selectedDay] || []

  if (loading) return <LoadingSpinner label="Loading schedule calendar..." />

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Interview & Deadline Calendar
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Visual monthly schedule of interviews, application deadlines, and follow-up tasks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          disabled={applications.length === 0}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" /> Schedule Interview
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Calendar Grid */}
        <div className="card p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {currentMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCurrentMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
                }
                className="btn-secondary p-2"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date()
                  setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1))
                  setSelectedDay(todayKey)
                }}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() =>
                  setCurrentMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
                }
                className="btn-secondary p-2"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase tracking-wide text-slate-400">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-2">{w}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell.dateKey) {
                return <div key={`empty-${idx}`} className="min-h-[84px] rounded-lg bg-slate-50/40 dark:bg-slate-900/30" />
              }
              const dayEvents = eventsByDate[cell.dateKey] || []
              const isToday = cell.dateKey === todayKey
              const isSelected = cell.dateKey === selectedDay

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDay(cell.dateKey)}
                  className={`flex min-h-[84px] flex-col rounded-xl border p-2 text-left transition ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-950/30'
                      : 'border-slate-100 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                      isToday
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {cell.day}
                  </span>
                  <div className="mt-1 space-y-1 overflow-hidden">
                    {dayEvents.slice(0, 2).map((evt) => (
                      <div
                        key={evt.id}
                        className={`truncate rounded px-1.5 py-0.5 text-[10px] font-medium ${evt.color}`}
                      >
                        {evt.title}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="px-1 text-[10px] font-semibold text-slate-400">
                        +{dayEvents.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> Interviews
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Application Deadlines
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Follow-up Tasks
            </span>
          </div>
        </div>

        {/* Selected Day Agenda */}
        <div className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Agenda for {selectedDay}
            </h3>
          </div>

          {selectedEvents.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              No interviews, deadlines, or reminders on this date.
            </p>
          ) : (
            <div className="space-y-3">
              {selectedEvents.map((evt) => (
                <div
                  key={evt.id}
                  onClick={() => evt.applicationId && navigate(`/applications/${evt.applicationId}`)}
                  className={`rounded-xl border border-slate-100 p-3 transition dark:border-slate-800 ${
                    evt.applicationId ? 'cursor-pointer hover:border-indigo-300' : ''
                  }`}
                >
                  <span className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${evt.color}`}>
                    {evt.type}
                  </span>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {evt.title}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Clock className="h-3 w-3" /> {evt.subtitle}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <InterviewModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveInterview}
        applications={applications}
        loading={saving}
      />
    </div>
  )
}
