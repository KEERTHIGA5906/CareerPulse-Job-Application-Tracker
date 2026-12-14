import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authApi } from '../services/api'
import { useTheme } from './ThemeContext'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('cp_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(true)
  const { setTheme } = useTheme()

  const clearSession = useCallback(() => {
    localStorage.removeItem('cp_token')
    localStorage.removeItem('cp_user')
    setUser(null)
  }, [])

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem('cp_token')
    if (!token) {
      setLoading(false)
      return
    }
    try {
      const data = await authApi.me()
      setUser(data.user)
      localStorage.setItem('cp_user', JSON.stringify(data.user))
      if (data.user?.theme_preference === 'dark' || data.user?.theme_preference === 'light') {
        if (!localStorage.getItem('cp_theme_manual')) {
          setTheme(data.user.theme_preference)
        }
      }
    } catch {
      clearSession()
    } finally {
      setLoading(false)
    }
  }, [clearSession, setTheme])

  useEffect(() => {
    loadSession()
  }, [loadSession])

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession()
    }
    window.addEventListener('cp-unauthorized', handleUnauthorized)
    return () => window.removeEventListener('cp-unauthorized', handleUnauthorized)
  }, [clearSession])

  const login = async (email, password) => {
    const data = await authApi.login({ email, password })
    localStorage.setItem('cp_token', data.token)
    localStorage.setItem('cp_user', JSON.stringify(data.user))
    setUser(data.user)
    if (data.user?.theme_preference === 'dark' || data.user?.theme_preference === 'light') {
      setTheme(data.user.theme_preference)
    }
    return data.user
  }

  const register = async (payload) => {
    const data = await authApi.register(payload)
    localStorage.setItem('cp_token', data.token)
    localStorage.setItem('cp_user', JSON.stringify(data.user))
    setUser(data.user)
    return data.user
  }

  const logout = async () => {
    try {
      await authApi.logout()
    } catch {
      // Ignore network errors during logout
    } finally {
      clearSession()
    }
  }

  const updateUser = (updated) => {
    setUser(updated)
    localStorage.setItem('cp_user', JSON.stringify(updated))
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        updateUser,
        refreshUser: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
