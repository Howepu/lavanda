// ═══════════════════════════════════════════════════════════
// API-клиент для настроек приложения (серверное хранение)
// Замена localStorage — настройки хранятся в PostgreSQL
// ═══════════════════════════════════════════════════════════

import { getAccessToken } from './auth'

export interface AppSettingDto {
  id: number
  key: string
  value: string
  category: string
  description: string | null
  valueType: string
}

const BASE_URL = '/api/settings'

function authHeaders(): Record<string, string> {
  const token = getAccessToken()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

/**
 * Получить все настройки как плоский map (key → value).
 */
export async function getAllSettings(): Promise<Record<string, string>> {
  const res = await fetch(BASE_URL, { headers: authHeaders() })
  if (!res.ok) throw new Error(`Ошибка: ${res.status}`)
  return res.json()
}

/**
 * Получить настройки, сгруппированные по категории.
 */
export async function getGroupedSettings(): Promise<Record<string, AppSettingDto[]>> {
  const res = await fetch(`${BASE_URL}/grouped`, { headers: authHeaders() })
  if (!res.ok) throw new Error(`Ошибка: ${res.status}`)
  return res.json()
}

/**
 * Получить настройки по категории.
 */
export async function getSettingsByCategory(category: string): Promise<AppSettingDto[]> {
  const res = await fetch(`${BASE_URL}/category/${category}`, { headers: authHeaders() })
  if (!res.ok) throw new Error(`Ошибка: ${res.status}`)
  return res.json()
}

/**
 * Получить значение по ключу.
 */
export async function getSetting(key: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/${key}`, { headers: authHeaders() })
  if (!res.ok) throw new Error(`Ошибка: ${res.status}`)
  return res.text()
}

/**
 * Обновить одну настройку.
 */
export async function updateSetting(key: string, value: string): Promise<AppSettingDto> {
  const res = await fetch(`${BASE_URL}/${key}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ value }),
  })
  if (!res.ok) throw new Error(`Ошибка: ${res.status}`)
  return res.json()
}

/**
 * Массовое обновление настроек.
 */
export async function updateBatchSettings(settings: Record<string, string>): Promise<Record<string, string>> {
  const res = await fetch(`${BASE_URL}/batch`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(settings),
  })
  if (!res.ok) throw new Error(`Ошибка: ${res.status}`)
  return res.json()
}
