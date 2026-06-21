// Freshness Calendar API Client

import { API_CONFIG, ENDPOINTS, buildApiUrl, apiFetch } from './config'
import {
  FreshnessCalendarDto,
  FreshnessStatsDto,
  FreshnessTraceDto,
  FreshnessStatus,
} from './types'

const BASE_URL = API_CONFIG.INVENTORY_SERVICE

// ==================== Freshness Calendar ====================

export async function getFreshnessCalendar(): Promise<FreshnessCalendarDto[]> {
  const url = buildApiUrl(BASE_URL, `/api/freshness`)
  return apiFetch<FreshnessCalendarDto[]>(url)
}

export async function getFreshnessById(id: number): Promise<FreshnessCalendarDto> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/${id}`)
  return apiFetch<FreshnessCalendarDto>(url)
}

export async function getFreshnessTrace(id: number): Promise<FreshnessTraceDto> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/${id}/trace`)
  return apiFetch<FreshnessTraceDto>(url)
}

export async function getFreshnessByStatus(status: FreshnessStatus): Promise<FreshnessCalendarDto[]> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/status/${status}`)
  return apiFetch<FreshnessCalendarDto[]>(url)
}

export async function getExpiringSoon(days: number = 3): Promise<FreshnessCalendarDto[]> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/expiring-soon`, { days })
  return apiFetch<FreshnessCalendarDto[]>(url)
}

export async function getCriticalItems(): Promise<FreshnessCalendarDto[]> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/critical`)
  return apiFetch<FreshnessCalendarDto[]>(url)
}

export async function getFreshnessStats(): Promise<FreshnessStatsDto> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/stats`)
  return apiFetch<FreshnessStatsDto>(url)
}

export async function createFreshness(data: Omit<FreshnessCalendarDto, 'id'>): Promise<FreshnessCalendarDto> {
  const url = buildApiUrl(BASE_URL, `/api/freshness`)
  return apiFetch<FreshnessCalendarDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateFreshness(id: number, data: Partial<FreshnessCalendarDto>): Promise<FreshnessCalendarDto> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/${id}`)
  return apiFetch<FreshnessCalendarDto>(url, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function applyDiscount(id: number, percentage: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/${id}/discount`, { percentage })
  await apiFetch<void>(url, {
    method: 'PATCH',
  })
}

export async function applyRecommendedDiscount(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/${id}/recommended-discount`)
  await apiFetch<void>(url, {
    method: 'PATCH',
  })
}

export interface MlDiscountResult {
  optimal_discount: number
  confidence_low: number
  confidence_high: number
  rule_based_discount: number
  model_name: string
  features_used: Record<string, number | string | boolean | null>
  source?: string
  message?: string
}

export async function applyMlDiscount(id: number): Promise<MlDiscountResult> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/${id}/ml-discount`)
  return apiFetch<MlDiscountResult>(url, {
    method: 'PATCH',
  })
}

export async function markAsSold(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/${id}/sell`)
  await apiFetch<void>(url, {
    method: 'PATCH',
  })
}

export async function writeOffProduct(id: number, reason: string = 'Истек срок годности'): Promise<void> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/${id}/write-off`)
  await apiFetch<void>(url, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  })
}

export async function deleteFreshness(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/${id}`)
  await apiFetch<void>(url, {
    method: 'DELETE',
  })
}

export async function updateAllFreshnessStatuses(): Promise<{ updated: number }> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/update-statuses`)
  return apiFetch<{ updated: number }>(url, {
    method: 'POST',
  })
}

export interface ShapFactor {
  feature: string
  label: string
  shap_value: number
}

export interface ShapExplainResult {
  prediction: number
  base_value: number
  top_factors: ShapFactor[]
  explanation: string
}

export async function getPricingExplanation(
  freshnessPercentage: number,
  daysRemaining: number,
  stockQuantity: number,
  flowerCategory: string = 'ROSE'
): Promise<ShapExplainResult> {
  return apiFetch<ShapExplainResult>('/api/pricing/explain', {
    method: 'POST',
    body: JSON.stringify({
      freshness_percentage: freshnessPercentage,
      days_remaining: daysRemaining,
      stock_quantity: stockQuantity,
      flower_category: flowerCategory,
    }),
  })
}
