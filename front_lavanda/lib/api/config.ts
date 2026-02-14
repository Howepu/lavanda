// API Configuration for LAVANDA ERP Backend Services

// Use proxy through Next.js rewrites (avoids CORS issues)
export const API_CONFIG = {
  // When running in browser, use relative paths (proxied by Next.js)
  // When running on server, use direct URLs
  ORDER_SERVICE: typeof window !== 'undefined' ? '' : (process.env.NEXT_PUBLIC_ORDER_SERVICE_URL || 'http://localhost:8081/order-service'),
  INVENTORY_SERVICE: typeof window !== 'undefined' ? '' : (process.env.NEXT_PUBLIC_INVENTORY_SERVICE_URL || 'http://localhost:8082/inventory-service'),
  EMPLOYEE_SERVICE: typeof window !== 'undefined' ? '' : (process.env.NEXT_PUBLIC_EMPLOYEE_SERVICE_URL || 'http://localhost:8083/employee-service'),
  DISCOUNT_SERVICE: typeof window !== 'undefined' ? '' : (process.env.NEXT_PUBLIC_DISCOUNT_SERVICE_URL || 'http://localhost:8084/discount-service'),
  BOUQUET_SERVICE: typeof window !== 'undefined' ? '' : (process.env.NEXT_PUBLIC_BOUQUET_SERVICE_URL || 'http://localhost:8085/bouquet-service'),
} as const

// API Endpoints
export const ENDPOINTS = {
  // Order Service
  ORDERS: '/api/orders',
  ORDER_STATISTICS: '/api/orders/statistics',
  
  // Inventory Service (Сырьё/Материалы)
  MATERIALS: '/api/floristic-products',
  MATERIAL_CATEGORIES: '/api/categories',
  PRODUCTS: '/api/products',
  CATEGORIES: '/api/categories',
  FLORISTIC_PRODUCTS: '/api/floristic-products',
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

// Generic fetch wrapper with error handling
export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  // Only include Content-Type for requests with a body (POST, PUT, PATCH)
  const method = options?.method?.toUpperCase() || 'GET'
  const needsContentType = ['POST', 'PUT', 'PATCH'].includes(method)

  const headers: Record<string, string> = {
    'Accept': 'application/json',
    ...(needsContentType ? { 'Content-Type': 'application/json' } : {}),
    ...(options?.headers as Record<string, string>),
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    })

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
