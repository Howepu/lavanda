// ═══════════════════════════════════════════════════════════
// API-клиент для загрузки файлов в MinIO через inventory-service
// ═══════════════════════════════════════════════════════════

import { getAccessToken } from './auth'

export interface FileUploadResponse {
  objectName: string
  url: string
  originalFilename: string
  contentType: string
  size: number
}

const BASE_URL = '/api/upload'

function authHeaders(): Record<string, string> {
  const token = getAccessToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

/**
 * Загрузить один файл.
 * @param file — файл для загрузки
 * @param folder — подпапка в MinIO (products | bouquets | templates)
 */
export async function uploadFile(
  file: File,
  folder: string = 'products'
): Promise<FileUploadResponse> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('folder', folder)

  const res = await fetch(BASE_URL, {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Ошибка загрузки: ${res.status} ${text}`)
  }

  return res.json()
}

/**
 * Загрузить несколько файлов.
 */
export async function uploadFiles(
  files: File[],
  folder: string = 'products'
): Promise<FileUploadResponse[]> {
  const formData = new FormData()
  files.forEach((f) => formData.append('files', f))
  formData.append('folder', folder)

  const res = await fetch(`${BASE_URL}/batch`, {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Ошибка загрузки: ${res.status} ${text}`)
  }

  return res.json()
}

/**
 * Получить presigned URL для скачивания файла.
 */
export async function getFileUrl(objectName: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/url?objectName=${encodeURIComponent(objectName)}`, {
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
  })

  if (!res.ok) throw new Error('Ошибка получения URL')
  return res.text()
}

/**
 * Удалить файл из MinIO.
 */
export async function deleteFile(objectName: string): Promise<void> {
  const res = await fetch(`${BASE_URL}?objectName=${encodeURIComponent(objectName)}`, {
    method: 'DELETE',
    headers: authHeaders(),
  })

  if (!res.ok) throw new Error('Ошибка удаления файла')
}
