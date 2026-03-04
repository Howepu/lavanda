'use client'

import { useState, useCallback } from 'react'
import * as uploadApi from '@/lib/api/upload'
import type { FileUploadResponse } from '@/lib/api/upload'

// ═══════════════════════════════════════════════════
// Хук для загрузки файлов в MinIO
// ═══════════════════════════════════════════════════

export function useFileUpload() {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<Error | null>(null)

  const upload = useCallback(
    async (file: File, folder: string = 'products'): Promise<FileUploadResponse | null> => {
      try {
        setUploading(true)
        setError(null)
        setProgress(30) // simulated progress
        const result = await uploadApi.uploadFile(file, folder)
        setProgress(100)
        return result
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Ошибка загрузки'))
        return null
      } finally {
        setUploading(false)
        setTimeout(() => setProgress(0), 500)
      }
    },
    []
  )

  const uploadMultiple = useCallback(
    async (files: File[], folder: string = 'products'): Promise<FileUploadResponse[]> => {
      try {
        setUploading(true)
        setError(null)
        setProgress(30)
        const result = await uploadApi.uploadFiles(files, folder)
        setProgress(100)
        return result
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Ошибка загрузки'))
        return []
      } finally {
        setUploading(false)
        setTimeout(() => setProgress(0), 500)
      }
    },
    []
  )

  const remove = useCallback(async (objectName: string): Promise<boolean> => {
    try {
      setError(null)
      await uploadApi.deleteFile(objectName)
      return true
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Ошибка удаления'))
      return false
    }
  }, [])

  return { upload, uploadMultiple, remove, uploading, progress, error }
}
