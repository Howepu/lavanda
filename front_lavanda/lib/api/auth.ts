// Auth Service API Client

export interface LoginRequest {
  username: string
  password: string
}

export interface AuthUser {
  id: number
  username: string
  email: string
  fullName: string
  role: 'ADMIN' | 'MANAGER' | 'CASHIER' | 'FLORIST'
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
  user: AuthUser
}

const AUTH_API = '/api/auth'

export async function login(request: LoginRequest): Promise<AuthResponse> {
  const res = await fetch(`${AUTH_API}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Ошибка авторизации' }))
    throw new Error(error.error || 'Неверный логин или пароль')
  }

  return res.json()
}

export async function refreshToken(token: string): Promise<AuthResponse> {
  const res = await fetch(`${AUTH_API}/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: token }),
  })

  if (!res.ok) {
    throw new Error('Не удалось обновить токен')
  }

  return res.json()
}

export async function getCurrentUser(accessToken: string): Promise<AuthUser> {
  const res = await fetch(`${AUTH_API}/me`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  })

  if (!res.ok) {
    throw new Error('Не удалось получить данные пользователя')
  }

  return res.json()
}

export async function logout(accessToken: string): Promise<void> {
  await fetch(`${AUTH_API}/logout`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  })
}

// ==================== Token Storage ====================

const ACCESS_TOKEN_KEY = 'lavanda_access_token'
const REFRESH_TOKEN_KEY = 'lavanda_refresh_token'
const USER_KEY = 'lavanda_user'

export function saveAuth(auth: AuthResponse) {
  if (typeof window === 'undefined') return
  localStorage.setItem(ACCESS_TOKEN_KEY, auth.accessToken)
  localStorage.setItem(REFRESH_TOKEN_KEY, auth.refreshToken)
  localStorage.setItem(USER_KEY, JSON.stringify(auth.user))
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshTokenFromStorage(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function getSavedUser(): AuthUser | null {
  if (typeof window === 'undefined') return null
  const data = localStorage.getItem(USER_KEY)
  if (!data) return null
  try {
    return JSON.parse(data)
  } catch {
    return null
  }
}

export function clearAuth() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export interface RegisterRequest {
  username: string
  email: string
  password: string
  fullName: string
  role?: string
}

export async function register(request: RegisterRequest): Promise<AuthResponse> {
  const token = getAccessToken()
  const res = await fetch(`${AUTH_API}/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(request),
  })

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Ошибка регистрации' }))
    throw new Error(error.error || 'Не удалось зарегистрировать пользователя')
  }

  return res.json()
}

export async function getAllUsers(): Promise<AuthUser[]> {
  const token = getAccessToken()
  const res = await fetch(`${AUTH_API}/users`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
  })

  if (!res.ok) {
    throw new Error('Не удалось получить список пользователей')
  }

  return res.json()
}

export interface UpdateUserRequest {
  id: number
  username: string
  email: string
  password?: string
  fullName: string
  role: string
  isActive?: boolean
}

export async function updateUser(request: UpdateUserRequest): Promise<AuthUser> {
  const token = getAccessToken()
  const res = await fetch(`${AUTH_API}/users/${request.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(request),
  })

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Ошибка обновления' }))
    throw new Error(error.error || 'Не удалось обновить пользователя')
  }

  return res.json()
}

export async function deleteUser(id: number): Promise<void> {
  const token = getAccessToken()
  const res = await fetch(`${AUTH_API}/users/${id}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
  })

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Ошибка удаления' }))
    throw new Error(error.error || 'Не удалось удалить пользователя')
  }
}
