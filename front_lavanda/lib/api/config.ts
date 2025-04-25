// API Configuration for LAVANDA ERP Backend Services

// Use proxy through Next.js rewrites (avoids CORS issues)
// Server-side SSR requests go through the gateway; client-side go via Next.js rewrites
const SERVER_BASE = typeof window === 'undefined'
  ? (process.env.GATEWAY_URL || 'http://localhost:8080')
  : ''

export const API_CONFIG = {
  ORDER_SERVICE: SERVER_BASE,
  INVENTORY_SERVICE: SERVER_BASE,
  EMPLOYEE_SERVICE: SERVER_BASE,
  DISCOUNT_SERVICE: SERVER_BASE,
  BOUQUET_SERVICE: SERVER_BASE,
  FINANCE_SERVICE: SERVER_BASE,
} as const

// API Endpoints
export const ENDPOINTS = {
  // Order Service
  ORDERS: '/api/orders',
  ORDER_STATISTICS: '/api/orders/statistics',
  PRODUCTION_TASKS: '/api/production-tasks',
  
  // Inventory Service (Сырьё/Материалы)
  MATERIALS: '/api/floristic-products',
  MATERIAL_CATEGORIES: '/api/categories',
  PRODUCTS: '/api/products',
  CATEGORIES: '/api/categories',
  FLORISTIC_PRODUCTS: '/api/floristic-products',
  PROCUREMENT: '/api/procurement',
  ANALYTICS: '/api/analytics',
  
  // Bouquet Service (Готовая продукция)
  BOUQUET_TEMPLATES: '/api/bouquet-templates',
  BOUQUET_CATEGORIES: '/api/bouquet-categories',
  BOUQUETS: '/api/bouquets',

  // Employee Service
  EMPLOYEES: '/api/employees',
  DEPARTMENTS: '/api/employees/departments',
  
  // Discount Service
  DISCOUNTS: '/api/discounts',
} as const

// Default fetch options
export const defaultFetchOptions: RequestInit = {
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
}

// Helper function to build full API URL
export function buildApiUrl(baseUrl: string, endpoint: string, params?: Record<string, string | number | boolean | undefined>): string {
  // In browser (baseUrl is empty), use relative path with endpoint
  // On server, use full URL with baseUrl + endpoint path (excluding /api prefix)
  let fullUrl: string
  
  if (baseUrl) {
    // Server-side: baseUrl is like 'http://localhost:8081/order-service'
    // endpoint is like '/api/orders' but backend needs '/order-service/api/orders'
    // So we need to extract the path from endpoint and append it
    const endpointPath = endpoint.replace('/api/', '/api/')
    fullUrl = `${baseUrl}${endpointPath}`
  } else {
    // Client-side: use endpoint as-is (/api/orders) - will be proxied by Next.js
    fullUrl = endpoint
  }
  
  // Add query parameters
  if (params && Object.keys(params).length > 0) {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value))
      }
    })
    fullUrl = `${fullUrl}?${searchParams.toString()}`
  }
  
  return fullUrl
}

// Generic API error class
export class ApiError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    message?: string
  ) {
    super(message || `API Error: ${status} ${statusText}`)
    this.name = 'ApiError'
  }
}

// Получить заголовок авторизации из localStorage
export function getAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  const token = localStorage.getItem('lavanda_access_token')
  return token ? { 'Authorization': `Bearer ${token}` } : {}
}

// Флаг для предотвращения параллельных refreshов
let isRefreshing = false
let refreshPromise: Promise<string | null> | null = null

async function tryRefreshToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null
  if (isRefreshing && refreshPromise) return refreshPromise

  isRefreshing = true
  refreshPromise = (async () => {
    try {
      const refreshTokenValue = localStorage.getItem('lavanda_refresh_token')
      if (!refreshTokenValue) return null

      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: refreshTokenValue }),
      })

      if (!res.ok) return null

      const data = await res.json()
      localStorage.setItem('lavanda_access_token', data.accessToken)
      localStorage.setItem('lavanda_refresh_token', data.refreshToken)
      if (data.user) localStorage.setItem('lavanda_user', JSON.stringify(data.user))
      return data.accessToken as string
    } catch {
      return null
    } finally {
      isRefreshing = false
      refreshPromise = null
    }
  })()

  return refreshPromise
}

function forceLogout() {
  if (typeof window === 'undefined') return
  localStorage.removeItem('lavanda_access_token')
  localStorage.removeItem('lavanda_refresh_token')
  localStorage.removeItem('lavanda_user')
  window.location.href = '/login'
}

// Generic fetch wrapper with error handling
export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  // Only include Content-Type for requests with a body (POST, PUT, PATCH)
  const method = options?.method?.toUpperCase() || 'GET'
  const needsContentType = ['POST', 'PUT', 'PATCH'].includes(method)

  // Автоматически добавляем JWT-токен из localStorage
  let authHeader: Record<string, string> = {}
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('lavanda_access_token')
    if (token) {
      authHeader = { 'Authorization': `Bearer ${token}` }
    }
  }

  const headers: Record<string, string> = {
    'Accept': 'application/json',
    ...(needsContentType ? { 'Content-Type': 'application/json' } : {}),
    ...authHeader,
    ...(options?.headers as Record<string, string>),
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    })

    // При 401 — пробуем обновить токен и повторить запрос
    if (response.status === 401 && typeof window !== 'undefined') {
      const newToken = await tryRefreshToken()
      if (newToken) {
        const retryHeaders = { ...headers, 'Authorization': `Bearer ${newToken}` }
        const retryResponse = await fetch(url, { ...options, headers: retryHeaders })
        if (retryResponse.ok) {
          const text = await retryResponse.text()
          if (!text) return {} as T
          return JSON.parse(text) as T
        }
      }
      // Refresh не помог — разлогиниваем
      forceLogout()
      throw new ApiError(401, 'Unauthorized', 'Сессия истекла, перенаправление на страницу входа')
    }

    if (!response.ok) {
      const errorText = await response.text().catch(() => '')
      console.error(`[apiFetch] ${method} ${url} → ${response.status} ${response.statusText}`, errorText)
      throw new ApiError(response.status, response.statusText, errorText || undefined)
    }

    // Handle empty responses
    const text = await response.text()
    if (!text) {
      return {} as T
    }

    return JSON.parse(text) as T
  } catch (error) {
    if (error instanceof ApiError) throw error
    console.error(`[apiFetch] ${method} ${url} → Network error:`, error)
    throw error
  }
}
