// ═══════════════════════════════════════════════════════════
// API-клиент для аудит-логов (Spring AOP журналирование)
// ═══════════════════════════════════════════════════════════

import { getAccessToken } from './auth'

export interface AuditLogDto {
  id: number
  entityType: string
  entityId: string
  action: string
  previousValue: string | null
  newValue: string | null
  description: string | null
  userId: number | null
  username: string
  ipAddress: string | null
  serviceName: string
  timestamp: string
}

export interface AuditPage {
  content: AuditLogDto[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export interface AuditFilters {
  entityType?: string | null
  action?: string | null
  username?: string | null
  from?: string | null
  to?: string | null
  page?: number
  size?: number
}

export interface AuditStats {
  total: number
  byAction: Record<string, number>
  byEntity: Record<string, number>
}

const BASE_URL = '/api/audit'

async function authFetch(url: string): Promise<Response> {
  const token = getAccessToken()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(url, { headers })
  if (!res.ok) throw new Error(`Ошибка: ${res.status}`)
  return res
}

/**
 * Получить аудит-логи с фильтрами.
 */
export async function getAuditLogs(filters: AuditFilters = {}): Promise<AuditPage> {
  const params = new URLSearchParams()
  if (filters.entityType) params.set('entityType', filters.entityType)
  if (filters.action) params.set('action', filters.action)
  if (filters.username) params.set('username', filters.username)
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  params.set('page', String(filters.page ?? 0))
  params.set('size', String(filters.size ?? 20))

  const res = await authFetch(`${BASE_URL}?${params.toString()}`)
  return res.json()
}

/**
 * Получить один лог по ID.
 */
export async function getAuditLogById(id: number): Promise<AuditLogDto> {
  const res = await authFetch(`${BASE_URL}/${id}`)
  return res.json()
}

/**
 * Статистика аудит-логов.
 */
export async function getAuditStats(): Promise<AuditStats> {
  const res = await authFetch(`${BASE_URL}/stats`)
  return res.json()
}
