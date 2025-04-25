// Employee Service API Client

import { API_CONFIG, ENDPOINTS, buildApiUrl, apiFetch } from './config'
import {
  EmployeeDto,
  CreateEmployeeRequest,
  UpdateEmployeeRequest,
  EmployeeStatisticsDto,
  Page,
  EmployeeStatus,
  Department,
  WorkScheduleDto,
  CreateWorkScheduleRequest,
  UpdateWorkScheduleRequest,
  TimeEntryDto,
  ClockInRequest,
  ClockOutRequest,
  TimeReportDto,
  VacationDto,
  CreateVacationRequest,
  ApproveVacationRequest,
  RejectVacationRequest,
  VacationBalanceDto,
  VacationStatus,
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

// ==================== Work Schedule Operations ====================

export async function getWorkSchedulesByEmployee(employeeId: number, startDate: string, endDate: string): Promise<WorkScheduleDto[]> {
  const url = buildApiUrl(BASE_URL, `/api/schedules/employee/${employeeId}/range`, { startDate, endDate })
  return apiFetch<WorkScheduleDto[]>(url)
}

export async function getWorkSchedulesByDateRange(startDate: string, endDate: string): Promise<WorkScheduleDto[]> {
  const url = buildApiUrl(BASE_URL, `/api/schedules/range`, { startDate, endDate })
  return apiFetch<WorkScheduleDto[]>(url)
}

export async function createWorkSchedule(data: CreateWorkScheduleRequest): Promise<WorkScheduleDto> {
  const url = buildApiUrl(BASE_URL, `/api/schedules`)
  return apiFetch<WorkScheduleDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateWorkSchedule(id: number, data: UpdateWorkScheduleRequest): Promise<WorkScheduleDto> {
  const url = buildApiUrl(BASE_URL, `/api/schedules/${id}`)
  return apiFetch<WorkScheduleDto>(url, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteWorkSchedule(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `/api/schedules/${id}`)
  await apiFetch<void>(url, { method: 'DELETE' })
}

// ==================== Time Entry Operations ====================

export async function clockIn(data: ClockInRequest): Promise<TimeEntryDto> {
  const url = buildApiUrl(BASE_URL, `/api/time-entries/clock-in`)
  return apiFetch<TimeEntryDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function clockOut(entryId: number, data: ClockOutRequest): Promise<TimeEntryDto> {
  const url = buildApiUrl(BASE_URL, `/api/time-entries/${entryId}/clock-out`)
  return apiFetch<TimeEntryDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function getTimeEntriesByEmployee(employeeId: number, startDate: string, endDate: string): Promise<TimeEntryDto[]> {
  const url = buildApiUrl(BASE_URL, `/api/time-entries/employee/${employeeId}/range`, { startDate, endDate })
  return apiFetch<TimeEntryDto[]>(url)
}

export async function getTimeReport(employeeId: number, startDate: string, endDate: string): Promise<TimeReportDto> {
  const url = buildApiUrl(BASE_URL, `/api/time-entries/report/${employeeId}`, { startDate, endDate })
  return apiFetch<TimeReportDto>(url)
}

export async function getLateEntries(startDate: string, endDate: string): Promise<TimeEntryDto[]> {
  const url = buildApiUrl(BASE_URL, `/api/time-entries/late`, { startDate, endDate })
  return apiFetch<TimeEntryDto[]>(url)
}

// ==================== Vacation Operations ====================

export async function getVacationsByEmployee(employeeId: number): Promise<VacationDto[]> {
  const url = buildApiUrl(BASE_URL, `/api/vacations/employee/${employeeId}`)
  return apiFetch<VacationDto[]>(url)
}

export async function getVacationsByStatus(status: VacationStatus): Promise<VacationDto[]> {
  const url = buildApiUrl(BASE_URL, `/api/vacations/status/${status}`)
  return apiFetch<VacationDto[]>(url)
}

export async function getPendingVacations(): Promise<VacationDto[]> {
  const url = buildApiUrl(BASE_URL, `/api/vacations/pending`)
  return apiFetch<VacationDto[]>(url)
}

export async function createVacation(data: CreateVacationRequest): Promise<VacationDto> {
  const url = buildApiUrl(BASE_URL, `/api/vacations`)
  return apiFetch<VacationDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function approveVacation(id: number, data: ApproveVacationRequest): Promise<VacationDto> {
  const url = buildApiUrl(BASE_URL, `/api/vacations/${id}/approve`)
  return apiFetch<VacationDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function rejectVacation(id: number, data: RejectVacationRequest): Promise<VacationDto> {
  const url = buildApiUrl(BASE_URL, `/api/vacations/${id}/reject`)
  return apiFetch<VacationDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function cancelVacation(id: number): Promise<VacationDto> {
  const url = buildApiUrl(BASE_URL, `/api/vacations/${id}/cancel`)
  return apiFetch<VacationDto>(url, { method: 'POST' })
}

export async function getVacationBalance(employeeId: number, year: number): Promise<VacationBalanceDto> {
  const url = buildApiUrl(BASE_URL, `/api/vacations/balance/${employeeId}`, { year })
  return apiFetch<VacationBalanceDto>(url)
}

export async function deleteVacation(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `/api/vacations/${id}`)
  await apiFetch<void>(url, { method: 'DELETE' })
}
