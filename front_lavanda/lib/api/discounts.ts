// Discount Service API Client

import { API_CONFIG, ENDPOINTS, buildApiUrl, apiFetch } from './config'
import { 
  DiscountDto,
  CreateDiscountRequest,
  UpdateDiscountRequest,
  DiscountValidationResult,
  Page,
  DiscountStatus
} from './types'

const BASE_URL = API_CONFIG.DISCOUNT_SERVICE

// ==================== GET Operations ====================

export async function getDiscounts(params?: {
  page?: number
  size?: number
  sortBy?: string
  sortDir?: 'asc' | 'desc'
}): Promise<Page<DiscountDto>> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.DISCOUNTS, params)
  return apiFetch<Page<DiscountDto>>(url)
}

export async function getDiscountById(id: number): Promise<DiscountDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.DISCOUNTS}/${id}`)
  return apiFetch<DiscountDto>(url)
}

export async function getDiscountByPromoCode(promoCode: string): Promise<DiscountDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.DISCOUNTS}/promo/${promoCode}`)
  return apiFetch<DiscountDto>(url)
}

export async function getDiscountsByStatus(status: DiscountStatus): Promise<DiscountDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.DISCOUNTS}/status/${status}`)
  return apiFetch<DiscountDto[]>(url)
}

export async function getActiveDiscounts(params?: { page?: number; size?: number }): Promise<Page<DiscountDto>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.DISCOUNTS}/active`, params)
  return apiFetch<Page<DiscountDto>>(url)
}

export async function searchDiscounts(query: string, page = 0, size = 20): Promise<Page<DiscountDto>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.DISCOUNTS}/search`, { query, page, size })
  return apiFetch<Page<DiscountDto>>(url)
}

export async function getDiscountStatistics(): Promise<Record<string, unknown>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.DISCOUNTS}/statistics`)
  return apiFetch<Record<string, unknown>>(url)
}

// ==================== POST Operations ====================

export async function createDiscount(data: CreateDiscountRequest): Promise<DiscountDto> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.DISCOUNTS)
  return apiFetch<DiscountDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function validatePromoCode(promoCode: string, orderAmount?: number): Promise<DiscountValidationResult> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.DISCOUNTS}/validate/${encodeURIComponent(promoCode)}`, orderAmount ? { orderAmount } : undefined)
  return apiFetch<DiscountValidationResult>(url)
}

export async function applyPromoCode(promoCode: string, orderId: number): Promise<DiscountDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.DISCOUNTS}/apply`)
  return apiFetch<DiscountDto>(url, {
    method: 'POST',
    body: JSON.stringify({ promoCode, orderId }),
  })
}

// ==================== PUT/PATCH Operations ====================

export async function updateDiscount(id: number, data: UpdateDiscountRequest): Promise<DiscountDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.DISCOUNTS}/${id}`)
  return apiFetch<DiscountDto>(url, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function updateDiscountStatus(id: number, status: DiscountStatus): Promise<DiscountDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.DISCOUNTS}/${id}/status`, { status })
  return apiFetch<DiscountDto>(url, {
    method: 'PATCH',
  })
}

export async function activateDiscount(id: number): Promise<DiscountDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.DISCOUNTS}/${id}/activate`)
  return apiFetch<DiscountDto>(url, {
    method: 'PATCH',
  })
}

export async function deactivateDiscount(id: number): Promise<DiscountDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.DISCOUNTS}/${id}/pause`)
  return apiFetch<DiscountDto>(url, {
    method: 'PATCH',
  })
}

// ==================== DELETE Operations ====================

export async function deleteDiscount(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.DISCOUNTS}/${id}`)
  await apiFetch<void>(url, {
    method: 'DELETE',
  })
}
