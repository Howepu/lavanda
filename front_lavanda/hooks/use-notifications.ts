import { useState, useEffect, useCallback } from 'react'
import { getNotifications, NotificationDto, NotificationChannel, NotificationStatus } from '@/lib/api/notifications'
import { Page } from '@/lib/api/types'

export function useNotifications(initialPage = 0, initialSize = 20) {
  const [data, setData] = useState<Page<NotificationDto> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  
  const [page, setPage] = useState(initialPage)
  const [size, setSize] = useState(initialSize)
  const [channel, setChannel] = useState<NotificationChannel | undefined>()
  const [status, setStatus] = useState<NotificationStatus | undefined>()

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true)
      const result = await getNotifications(page, size, channel, status)
      setData(result)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'))
    } finally {
      setLoading(false)
    }
  }, [page, size, channel, status])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  return {
    data,
    loading,
    error,
    page, setPage,
    size, setSize,
    channel, setChannel,
    status, setStatus,
    refetch: fetchNotifications
  }
}
