'use client'

import { useCallback, useEffect, useState } from 'react'
import * as productionApi from '@/lib/api/production'
import { ProductionTaskDto } from '@/lib/api/types'

export function useProductionTasks() {
  const [data, setData] = useState<ProductionTaskDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await productionApi.getProductionTasks()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch production tasks'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}