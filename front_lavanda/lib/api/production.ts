// Production Task API Client

import { API_CONFIG, ENDPOINTS, buildApiUrl, apiFetch } from './config'
import { ProductionTaskDto } from './types'

const BASE_URL = API_CONFIG.ORDER_SERVICE

export async function getProductionTasks(): Promise<ProductionTaskDto[]> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.PRODUCTION_TASKS)
  return apiFetch<ProductionTaskDto[]>(url)
}