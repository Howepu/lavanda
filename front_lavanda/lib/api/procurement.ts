import { API_CONFIG, ENDPOINTS, apiFetch, buildApiUrl } from './config'
import {
  CreateProcurementOrderRequest,
  ProcurementOrderDto,
  ProcurementRestockPlanDto,
  SupplierDto,
} from './types'

const BASE_URL = API_CONFIG.INVENTORY_SERVICE

export async function getSuppliers(): Promise<SupplierDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PROCUREMENT}/suppliers`)
  return apiFetch<SupplierDto[]>(url)
}

export async function getSupplierById(id: number): Promise<SupplierDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PROCUREMENT}/suppliers/${id}`)
  return apiFetch<SupplierDto>(url)
}

export async function createSupplier(data: Omit<SupplierDto, 'id' | 'createdAt' | 'updatedAt'>): Promise<SupplierDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PROCUREMENT}/suppliers`)
  return apiFetch<SupplierDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateSupplier(id: number, data: Partial<SupplierDto>): Promise<SupplierDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PROCUREMENT}/suppliers/${id}`)
  return apiFetch<SupplierDto>(url, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteSupplier(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PROCUREMENT}/suppliers/${id}`)
  await apiFetch<void>(url, {
    method: 'DELETE',
  })
}

export async function getProcurementRestockPlan(): Promise<ProcurementRestockPlanDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PROCUREMENT}/restock-plan`)
  return apiFetch<ProcurementRestockPlanDto>(url)
}

export async function getProcurementOrders(): Promise<ProcurementOrderDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PROCUREMENT}/orders`)
  return apiFetch<ProcurementOrderDto[]>(url)
}

export async function createProcurementOrderFromRestockPlan(data: CreateProcurementOrderRequest): Promise<ProcurementOrderDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PROCUREMENT}/orders/from-restock-plan`)
  return apiFetch<ProcurementOrderDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function receiveProcurementOrder(id: number): Promise<ProcurementOrderDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PROCUREMENT}/orders/${id}/receive`)
  return apiFetch<ProcurementOrderDto>(url, {
    method: 'POST',
  })
}

export interface ReceiveItemDto {
  itemId: number
  quantityReceived: number
  batchNumber?: string
  notes?: string
}

export interface ReceiveProcurementOrderRequest {
  items: ReceiveItemDto[]
  notes?: string
}

export async function receiveProcurementOrderActual(
  id: number,
  data: ReceiveProcurementOrderRequest,
): Promise<ProcurementOrderDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PROCUREMENT}/orders/${id}/receive-actual`)
  return apiFetch<ProcurementOrderDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function cancelProcurementOrder(id: number): Promise<ProcurementOrderDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PROCUREMENT}/orders/${id}/cancel`)
  return apiFetch<ProcurementOrderDto>(url, {
    method: 'POST',
  })
}