import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Compass, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { extractErrorMessage } from '../services/api'

export default function LoginPage() {
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      toast.success('Welcome back!')
      navigate('/dashboard')
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'))
    } finally {
      setLoading(false)
    }
  }

  const fillDemoCredentials = () => {
    setEmail('alex.morgan@careerpulse.dev')
    setPassword('DemoPass@123')
  }

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Left Brand Panel */}
      <div className="hidden w-1/2 flex-col justify-between bg-indigo-950 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600">
            <Compass className="h-6 w-6 text-white" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight">CareerPulse</span>
            <p className="text-xs text-indigo-300">Job Search Command Center</p>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            Organize every application, interview, and offer in one calm workspace.
          </h1>
          <p className="text-sm leading-relaxed text-indigo-200">
            Replace scattered spreadsheets with structured pipeline tracking, interview prep timelines,
            deadline alerts, and real conversion analytics.
          </p>
          <div className="space-y-3 pt-2 text-sm text-indigo-100">
            {[
              'Track status across Wishlist, Applied, Assessment, Interview & Offer',
              'Schedule multi-round interviews with interviewer prep notes',
              'Automated deadline & overdue follow-up alerts',
              'Export full search history to CSV anytime',
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-indigo-300/80">
          Built with React, Flask REST API, and MySQL relational persistence.
        </p>
      </div>

      {/* Right Auth Form */}
      <div className="flex flex-1 flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Compass className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-slate-900 dark:text-white">CareerPulse</span>
          </div>

          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Sign in to your account
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Enter your credentials to access your job search dashboard.
            </p>
          </div>

          <div className="card p-6 sm:p-7">
            {error && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label-text" htmlFor="login-email">Email address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-field pl-9"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label-text" htmlFor="login-password">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-field pl-9 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-2 rounded p-1 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                {loading ? 'Signing in...' : 'Sign In'}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            {(import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_HINT === 'true') && (
              <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5 dark:border-indigo-900/50 dark:bg-indigo-950/30">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                      Evaluation Demo Account
                    </p>
                    <p className="mt-0.5 text-[11px] text-indigo-700/80 dark:text-indigo-300/80">
                      alex.morgan@careerpulse.dev / DemoPass@123
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={fillDemoCredentials}
                    className="shrink-0 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-subtle ring-1 ring-indigo-200 transition hover:bg-indigo-50 dark:bg-slate-800 dark:text-indigo-300 dark:ring-indigo-800"
                  >
                    Fill Demo
                  </button>
                </div>
              </div>
            )}
          </div>

          <p className="text-center text-sm text-slate-600 dark:text-slate-400">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
