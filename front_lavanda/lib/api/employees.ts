// Employee Service API Client

import { API_CONFIG, ENDPOINTS, buildApiUrl, apiFetch } from './config'
import { 
  EmployeeDto,
  CreateEmployeeRequest,
  UpdateEmployeeRequest,
  EmployeeStatisticsDto,
  Page,
  EmployeeStatus,
  Department
} from './types'

const BASE_URL = API_CONFIG.EMPLOYEE_SERVICE

// ==================== GET Operations ====================

export async function getEmployees(params?: {
  page?: number
  size?: number
  sortBy?: string
  sortDir?: 'asc' | 'desc'
  search?: string
  department?: Department
  status?: EmployeeStatus
}): Promise<Page<EmployeeDto>> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.EMPLOYEES, params)
  return apiFetch<Page<EmployeeDto>>(url)
}

export async function getEmployeeById(id: number): Promise<EmployeeDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.EMPLOYEES}/${id}`)
  return apiFetch<EmployeeDto>(url)
}

export async function getEmployeeByEmail(email: string): Promise<EmployeeDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.EMPLOYEES}/email/${encodeURIComponent(email)}`)
  return apiFetch<EmployeeDto>(url)
}

export async function getEmployeesByDepartment(department: Department): Promise<EmployeeDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.EMPLOYEES}/department/${department}`)
  return apiFetch<EmployeeDto[]>(url)
}

export async function getEmployeesByStatus(status: EmployeeStatus): Promise<EmployeeDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.EMPLOYEES}/status/${status}`)
  return apiFetch<EmployeeDto[]>(url)
}

export async function searchEmployees(query: string, page = 0, size = 20): Promise<Page<EmployeeDto>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.EMPLOYEES}/search`, { query, page, size })
  return apiFetch<Page<EmployeeDto>>(url)
}

export async function getEmployeeStatistics(): Promise<EmployeeStatisticsDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.EMPLOYEES}/statistics`)
  return apiFetch<EmployeeStatisticsDto>(url)
}

export async function getDepartments(): Promise<{ department: Department; displayName: string }[]> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.DEPARTMENTS)
  return apiFetch<{ department: Department; displayName: string }[]>(url)
}

export async function getFlorists(): Promise<EmployeeDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.EMPLOYEES}/florists`)
  return apiFetch<EmployeeDto[]>(url)
}

export async function getCouriers(): Promise<EmployeeDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.EMPLOYEES}/couriers`)
  return apiFetch<EmployeeDto[]>(url)
}

// ==================== POST Operations ====================

export async function createEmployee(data: CreateEmployeeRequest): Promise<EmployeeDto> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.EMPLOYEES)
  return apiFetch<EmployeeDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

// ==================== PUT/PATCH Operations ====================

export async function updateEmployee(id: number, data: UpdateEmployeeRequest): Promise<EmployeeDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.EMPLOYEES}/${id}`)
  return apiFetch<EmployeeDto>(url, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function updateEmployeeStatus(id: number, status: EmployeeStatus): Promise<EmployeeDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.EMPLOYEES}/${id}/status`)
  return apiFetch<EmployeeDto>(url, {
    method: 'PATCH',
    body: JSON.stringify({ newStatus: status }),
  })
}

export async function updateEmployeeDepartment(id: number, department: Department): Promise<EmployeeDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.EMPLOYEES}/${id}/department`, { department })
  return apiFetch<EmployeeDto>(url, {
    method: 'PATCH',
  })
}

// ==================== DELETE Operations ====================

export async function deleteEmployee(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.EMPLOYEES}/${id}`)
  await apiFetch<void>(url, {
    method: 'DELETE',
  })
}

export async function terminateEmployee(id: number, reason?: string): Promise<EmployeeDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.EMPLOYEES}/${id}/terminate`, { reason })
  return apiFetch<EmployeeDto>(url, {
    method: 'PATCH',
  })
}
