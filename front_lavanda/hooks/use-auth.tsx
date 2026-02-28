'use client'

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import {
  AuthUser,
  AuthResponse,
  login as apiLogin,
  logout as apiLogout,
  refreshToken as apiRefresh,
  saveAuth,
  getAccessToken,
  getRefreshTokenFromStorage,
  getSavedUser,
  clearAuth,
  LoginRequest,
} from '@/lib/api/auth'

interface AuthContextType {
  user: AuthUser | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (request: LoginRequest) => Promise<void>
  logout: () => Promise<void>
  hasRole: (roles: string[]) => boolean
  accessToken: string | null
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Инициализация: проверяем сохранённую сессию
  useEffect(() => {
    const savedUser = getSavedUser()
    const savedToken = getAccessToken()

    if (savedUser && savedToken) {
      setUser(savedUser)
      setAccessToken(savedToken)
    }
    setIsLoading(false)
  }, [])

  const login = useCallback(async (request: LoginRequest) => {
    const response: AuthResponse = await apiLogin(request)
    saveAuth(response)
    setUser(response.user)
    setAccessToken(response.accessToken)
  }, [])

  const logout = useCallback(async () => {
    const token = getAccessToken()
    if (token) {
      try {
        await apiLogout(token)
      } catch {
        // Игнорируем ошибки при выходе
      }
    }
    clearAuth()
    setUser(null)
    setAccessToken(null)
  }, [])

  const hasRole = useCallback((roles: string[]) => {
    if (!user) return false
    return roles.includes(user.role)
  }, [user])

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
        hasRole,
        accessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
