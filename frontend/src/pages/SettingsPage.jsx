import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { KeyRound, LogOut, Save, Sliders, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'
import { extractErrorMessage, profileApi } from '../services/api'

const AVATAR_COLORS = ['#4F46E5', '#2563EB', '#059669', '#D97706', '#E11D48', '#7C3AED']

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const toast = useToast()
  const navigate = useNavigate()

  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    location: user?.location || '',
    target_role: user?.target_role || '',
    bio: user?.bio || '',
    avatar_color: user?.avatar_color || '#4F46E5',
    theme_preference: user?.theme_preference || theme || 'light',
    email_notifications: user?.email_notifications ?? true,
    deadline_reminder_days: user?.deadline_reminder_days ?? 3,
  })
  const [savingProfile, setSavingProfile] = useState(false)

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  })
  const [savingPassword, setSavingPassword] = useState(false)

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      const res = await profileApi.update(profileForm)
      updateUser(res.user)
      if (profileForm.theme_preference === 'light' || profileForm.theme_preference === 'dark') {
        setTheme(profileForm.theme_preference)
      }
      toast.success('Profile and preferences saved.')
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update profile.'))
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (passwordForm.new_password.length < 6) {
      toast.error('New password must be at least 6 characters.')
      return
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error('New passwords do not match.')
      return
    }
    setSavingPassword(true)
    try {
      await profileApi.changePassword({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      })
      toast.success('Password updated successfully.')
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' })
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not change password.'))
    } finally {
      setSavingPassword(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Profile & Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your personal details, notification thresholds, appearance, and account security.
        </p>
      </div>

      {/* Personal Profile & Preferences */}
      <form onSubmit={handleSaveProfile} className="space-y-6">
        <div className="card p-6">
          <div className="mb-5 flex items-center gap-2">
            <User className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Personal Information</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text" htmlFor="prof-name">Full Name</label>
              <input
                id="prof-name"
                type="text"
                value={profileForm.full_name}
                onChange={(e) => setProfileForm((p) => ({ ...p, full_name: e.target.value }))}
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="label-text" htmlFor="prof-email">Email Address</label>
              <input
                id="prof-email"
                type="email"
                value={user?.email || ''}
                disabled
                className="input-field cursor-not-allowed opacity-70"
              />
            </div>

            <div>
              <label className="label-text" htmlFor="prof-role">Target Role</label>
              <input
                id="prof-role"
                type="text"
                value={profileForm.target_role}
                onChange={(e) => setProfileForm((p) => ({ ...p, target_role: e.target.value }))}
                placeholder="e.g. Senior Backend Engineer"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text" htmlFor="prof-loc">Location</label>
              <input
                id="prof-loc"
                type="text"
                value={profileForm.location}
                onChange={(e) => setProfileForm((p) => ({ ...p, location: e.target.value }))}
                placeholder="San Francisco, CA"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text" htmlFor="prof-phone">Phone Number</label>
              <input
                id="prof-phone"
                type="text"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Avatar Accent Color</label>
              <div className="flex items-center gap-2 pt-1">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setProfileForm((p) => ({ ...p, avatar_color: c }))}
                    className={`h-7 w-7 rounded-full transition ${
                      profileForm.avatar_color === c ? 'ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-900' : ''
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Select color ${c}`}
                  />
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="label-text" htmlFor="prof-bio">Career Summary / Bio</label>
              <textarea
                id="prof-bio"
                rows={3}
                value={profileForm.bio}
                onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>
        </div>

        {/* Account & Alert Preferences */}
        <div className="card p-6">
          <div className="mb-5 flex items-center gap-2">
            <Sliders className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Workspace Preferences</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text" htmlFor="prof-theme">Default Theme</label>
              <select
                id="prof-theme"
                value={profileForm.theme_preference}
                onChange={(e) => setProfileForm((p) => ({ ...p, theme_preference: e.target.value }))}
                className="input-field"
              >
                <option value="light">Light Mode</option>
                <option value="dark">Dark Mode</option>
              </select>
            </div>

            <div>
              <label className="label-text" htmlFor="prof-days">Deadline Alert Window (Days Ahead)</label>
              <input
                id="prof-days"
                type="number"
                min={1}
                max={30}
                value={profileForm.deadline_reminder_days}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, deadline_reminder_days: Number(e.target.value) || 3 }))
                }
                className="input-field"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 dark:border-slate-800 sm:col-span-2">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">In-App Deadline & Interview Alerts</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Automatically generate alerts for upcoming interviews and deadlines.
                </p>
              </div>
              <input
                type="checkbox"
                checked={profileForm.email_notifications}
                onChange={(e) => setProfileForm((p) => ({ ...p, email_notifications: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <button type="submit" disabled={savingProfile} className="btn-primary">
              <Save className="h-4 w-4" />
              {savingProfile ? 'Saving...' : 'Save Profile & Settings'}
            </button>
          </div>
        </div>
      </form>

      {/* Change Password */}
      <form onSubmit={handleChangePassword} className="card p-6">
        <div className="mb-5 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Change Password</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="label-text" htmlFor="cur-pass">Current Password</label>
            <input
              id="cur-pass"
              type="password"
              value={passwordForm.current_password}
              onChange={(e) => setPasswordForm((p) => ({ ...p, current_password: e.target.value }))}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label-text" htmlFor="new-pass">New Password</label>
            <input
              id="new-pass"
              type="password"
              value={passwordForm.new_password}
              onChange={(e) => setPasswordForm((p) => ({ ...p, new_password: e.target.value }))}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label-text" htmlFor="conf-pass">Confirm New Password</label>
            <input
              id="conf-pass"
              type="password"
              value={passwordForm.confirm_password}
              onChange={(e) => setPasswordForm((p) => ({ ...p, confirm_password: e.target.value }))}
              className="input-field"
              required
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <button type="button" onClick={handleLogout} className="btn-secondary text-rose-600 dark:text-rose-400">
            <LogOut className="h-4 w-4" /> Sign Out of Account
          </button>
          <button type="submit" disabled={savingPassword} className="btn-primary">
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  )
}
