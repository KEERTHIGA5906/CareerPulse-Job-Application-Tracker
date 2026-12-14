import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cp_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname
      if (currentPath !== '/login' && currentPath !== '/register') {
        localStorage.removeItem('cp_token')
        localStorage.removeItem('cp_user')
        window.dispatchEvent(new CustomEvent('cp-unauthorized'))
      }
    }
    return Promise.reject(error)
  }
)

export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
}

export const profileApi = {
  get: () => api.get('/profile').then((r) => r.data),
  update: (payload) => api.put('/profile', payload).then((r) => r.data),
  changePassword: (payload) => api.put('/profile/password', payload).then((r) => r.data),
}

export const applicationsApi = {
  list: (params) => api.get('/applications', { params }).then((r) => r.data),
  get: (id) => api.get(`/applications/${id}`).then((r) => r.data),
  create: (payload) => api.post('/applications', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/applications/${id}`, payload).then((r) => r.data),
  updateStatus: (id, status, note) =>
    api.patch(`/applications/${id}/status`, { status, note }).then((r) => r.data),
  remove: (id) => api.delete(`/applications/${id}`).then((r) => r.data),
}

export const interviewsApi = {
  list: (params) => api.get('/interviews', { params }).then((r) => r.data),
  get: (id) => api.get(`/interviews/${id}`).then((r) => r.data),
  create: (payload) => api.post('/interviews', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/interviews/${id}`, payload).then((r) => r.data),
  updateStatus: (id, status) => api.patch(`/interviews/${id}/status`, { status }).then((r) => r.data),
  remove: (id) => api.delete(`/interviews/${id}`).then((r) => r.data),
}

export const remindersApi = {
  list: (params) => api.get('/reminders', { params }).then((r) => r.data),
  create: (payload) => api.post('/reminders', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/reminders/${id}`, payload).then((r) => r.data),
  toggle: (id) => api.patch(`/reminders/${id}/toggle`).then((r) => r.data),
  remove: (id) => api.delete(`/reminders/${id}`).then((r) => r.data),
}

export const notificationsApi = {
  list: (params) => api.get('/notifications', { params }).then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data),
  remove: (id) => api.delete(`/notifications/${id}`).then((r) => r.data),
}

export const analyticsApi = {
  dashboard: () => api.get('/dashboard').then((r) => r.data),
  analytics: () => api.get('/analytics').then((r) => r.data),
  exportCsv: async (status = 'All') => {
    const response = await api.get('/analytics/export', {
      params: { status },
      responseType: 'blob',
    })
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv;charset=utf-8;' }))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', 'job_applications_report.csv')
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  },
}

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.error || err?.message || fallback
}

export default api
