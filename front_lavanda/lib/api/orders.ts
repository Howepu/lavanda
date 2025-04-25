// Order Service API Client

import { API_CONFIG, ENDPOINTS, buildApiUrl, apiFetch } from './config'
import { 
  OrderDto, 
  CreateOrderRequest, 
  UpdateOrderStatusRequest,
  OrderStatisticsDto,
  Page,
  OrderStatus
} from './types'

const BASE_URL = API_CONFIG.ORDER_SERVICE

function normalizeDateTimeParam(value: string, endOfDay = false): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return `${value}T${endOfDay ? '23:59:59' : '00:00:00'}`
  }

  return value
}

// ==================== GET Operations ====================

export async function getOrders(params?: {
  page?: number
  size?: number
  sortBy?: string
  sortDir?: 'asc' | 'desc'
}): Promise<Page<OrderDto>> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.ORDERS, params)
  return apiFetch<Page<OrderDto>>(url)
}

export async function getOrderById(id: number): Promise<OrderDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/${id}`)
  return apiFetch<OrderDto>(url)
}

export async function getOrderByNumber(orderNumber: string): Promise<OrderDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/number/${orderNumber}`)
  return apiFetch<OrderDto>(url)
}

export async function getOrdersByStatus(status: OrderStatus): Promise<OrderDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/status/${status}`)
  return apiFetch<OrderDto[]>(url)
}

export async function getOrdersByCustomerPhone(phone: string): Promise<OrderDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/customer/phone/${phone}`)
  return apiFetch<OrderDto[]>(url)
}

export async function searchOrders(query: string, page = 0, size = 20): Promise<Page<OrderDto>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/search`, { query, page, size })
  return apiFetch<Page<OrderDto>>(url)
}

export async function getOrdersByDateRange(startDate: string, endDate: string): Promise<OrderDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/date-range`, {
    startDate: normalizeDateTimeParam(startDate),
    endDate: normalizeDateTimeParam(endDate, true),
  })
  return apiFetch<OrderDto[]>(url)
}

export async function getOrderStatistics(): Promise<OrderStatisticsDto> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.ORDER_STATISTICS)
  return apiFetch<OrderStatisticsDto>(url)
}

export async function getOrderStatisticsByDateRange(startDate: string, endDate: string): Promise<OrderStatisticsDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDER_STATISTICS}/date-range`, {
    startDate: normalizeDateTimeParam(startDate),
    endDate: normalizeDateTimeParam(endDate, true),
  })
  return apiFetch<OrderStatisticsDto>(url)
}

export async function getTodayOrders(): Promise<OrderDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/today`)
  return apiFetch<OrderDto[]>(url)
}

export async function getOverdueOrders(): Promise<OrderDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/overdue`)
  return apiFetch<OrderDto[]>(url)
}

export async function getActiveOrdersByFlorist(floristId: number): Promise<OrderDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/florist/${floristId}/active`)
  return apiFetch<OrderDto[]>(url)
}

// ==================== POST Operations ====================

export async function createOrder(data: CreateOrderRequest): Promise<OrderDto> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.ORDERS)
  return apiFetch<OrderDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

// ==================== PUT/PATCH Operations ====================

export async function updateOrder(id: number, data: Partial<OrderDto>): Promise<OrderDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/${id}`)
  return apiFetch<OrderDto>(url, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function updateOrderStatus(id: number, data: UpdateOrderStatusRequest): Promise<OrderDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/${id}/status`)
  return apiFetch<OrderDto>(url, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function assignFloristToOrder(orderId: number, floristId: number): Promise<OrderDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/${orderId}/assign-florist/${floristId}`)
  return apiFetch<OrderDto>(url, {
    method: 'PATCH',
  })
}

export async function cancelOrder(id: number, reason?: string): Promise<OrderDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/${id}/cancel`, reason ? { reason } : undefined)
  return apiFetch<OrderDto>(url, {
    method: 'PATCH',
  })
}

export async function returnOrder(id: number, reason?: string): Promise<OrderDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/${id}/return`, reason ? { reason } : undefined)
  return apiFetch<OrderDto>(url, {
    method: 'PATCH',
  })
}

export async function recalculateOrderAmount(id: number): Promise<OrderDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/${id}/recalculate`)
  return apiFetch<OrderDto>(url, {
    method: 'PATCH',
  })
}

// ==================== DELETE Operations ====================

export async function deleteOrder(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ORDERS}/${id}`)
  await apiFetch<void>(url, {
    method: 'DELETE',
  })
}

export async function getCurrentShift(): Promise<import('./types').ShiftDto | null> {
  try {
    return await apiFetch<import('./types').ShiftDto>(buildApiUrl(BASE_URL, '/api/shifts/current'))
  } catch (err: any) {
    if (err.message && err.message.includes('404')) return null
    throw err
  }
}

export async function openShift(): Promise<import('./types').ShiftDto> {
  return await apiFetch<import('./types').ShiftDto>(buildApiUrl(BASE_URL, '/api/shifts/open'), { method: 'POST' })
}

export async function closeShift(): Promise<import('./types').ShiftDto> {
  return await apiFetch<import('./types').ShiftDto>(buildApiUrl(BASE_URL, '/api/shifts/close'), { method: 'POST' })
}

export async function getXReport(): Promise<import('./types').ShiftDto> {
  return await apiFetch<import('./types').ShiftDto>(buildApiUrl(BASE_URL, '/api/shifts/reports/x'))
}
