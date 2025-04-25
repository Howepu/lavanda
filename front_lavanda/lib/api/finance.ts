// Finance Service API Client

import { API_CONFIG, buildApiUrl, apiFetch } from './config'
import {
  TransactionDto,
  CreateTransactionRequest,
  CategoryDto,
  CreateCategoryRequest,
  DashboardStatsDto,
  FinancialReportDto,
  PnLReportDto,
  Page,
} from './types'

const BASE_URL = API_CONFIG.FINANCE_SERVICE || 'http://localhost:8086'

// ==================== Dashboard ====================

export async function getDashboardStats(): Promise<DashboardStatsDto> {
  const url = buildApiUrl(BASE_URL, '/finance-service/api/reports/dashboard')
  return apiFetch<DashboardStatsDto>(url)
}

// ==================== Transactions ====================

export async function getTransactions(params?: {
  startDate?: string
  endDate?: string
  page?: number
  size?: number
}): Promise<Page<TransactionDto>> {
  const url = buildApiUrl(BASE_URL, '/finance-service/api/transactions', params)
  return apiFetch<Page<TransactionDto>>(url)
}

export async function getTransactionsByType(
  type: string,
  startDate: string,
  endDate: string
): Promise<TransactionDto[]> {
  const url = buildApiUrl(BASE_URL, `/finance-service/api/transactions/type/${type}`, { startDate, endDate })
  return apiFetch<TransactionDto[]>(url)
}

export async function createTransaction(data: CreateTransactionRequest): Promise<TransactionDto> {
  const url = buildApiUrl(BASE_URL, '/finance-service/api/transactions')
  return apiFetch<TransactionDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function deleteTransaction(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `/finance-service/api/transactions/${id}`)
  await apiFetch<void>(url, { method: 'DELETE' })
}

// ==================== Income/Expense Stats ====================

export async function getIncomeForPeriod(startDate: string, endDate: string): Promise<number> {
  const url = buildApiUrl(BASE_URL, '/finance-service/api/transactions/stats/income', { startDate, endDate })
  return apiFetch<number>(url)
}

export async function getExpensesForPeriod(startDate: string, endDate: string): Promise<number> {
  const url = buildApiUrl(BASE_URL, '/finance-service/api/transactions/stats/expenses', { startDate, endDate })
  return apiFetch<number>(url)
}

export async function getProfitForPeriod(startDate: string, endDate: string): Promise<number> {
  const url = buildApiUrl(BASE_URL, '/finance-service/api/transactions/stats/profit', { startDate, endDate })
  return apiFetch<number>(url)
}

// ==================== Categories ====================

export async function getCategories(type?: string): Promise<CategoryDto[]> {
  const params = type ? { type } : undefined
  const url = buildApiUrl(BASE_URL, '/finance-service/api/categories', params)
  return apiFetch<CategoryDto[]>(url)
}

export async function createCategory(data: CreateCategoryRequest): Promise<CategoryDto> {
  const url = buildApiUrl(BASE_URL, '/finance-service/api/categories')
  return apiFetch<CategoryDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

// ==================== Reports ====================

export async function getPnLReport(startDate: string, endDate: string): Promise<PnLReportDto> {
  const url = buildApiUrl(BASE_URL, '/finance-service/api/reports/pnl', { startDate, endDate })
  return apiFetch<PnLReportDto>(url)
}

export async function getMonthlyReport(year: number, month: number): Promise<FinancialReportDto> {
  const url = buildApiUrl(BASE_URL, `/finance-service/api/reports/monthly/${year}/${month}`)
  return apiFetch<FinancialReportDto>(url)
}

export async function getQuarterlyReport(year: number, quarter: number): Promise<FinancialReportDto> {
  const url = buildApiUrl(BASE_URL, `/finance-service/api/reports/quarterly/${year}/${quarter}`)
  return apiFetch<FinancialReportDto>(url)
}

export async function getYearlyReport(year: number): Promise<FinancialReportDto> {
  const url = buildApiUrl(BASE_URL, `/finance-service/api/reports/yearly/${year}`)
  return apiFetch<FinancialReportDto>(url)
}
