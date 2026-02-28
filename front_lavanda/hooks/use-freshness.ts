'use client'

import { useState, useEffect, useCallback } from 'react'
import * as freshnessApi from '@/lib/api/freshness'
import { 
  FreshnessCalendarDto,
  FreshnessStatsDto,
  FreshnessStatus,
} from '@/lib/api/types'

// ==================== useFreshnessCalendar Hook ====================
export function useFreshnessCalendar() {
  const [data, setData] = useState<FreshnessCalendarDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await freshnessApi.getFreshnessCalendar()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch freshness calendar'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const updateItem = useCallback((updatedItem: FreshnessCalendarDto) => {
    setData(prev => (prev ?? []).map(item => item.id === updatedItem.id ? updatedItem : item))
  }, [])

  return { data, loading, error, refetch: fetchData, updateItem }
}

// ==================== useFreshnessStats Hook ====================
export function useFreshnessStats() {
  const [data, setData] = useState<FreshnessStatsDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await freshnessApi.getFreshnessStats()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch freshness stats'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useExpiringSoon Hook ====================
export function useExpiringSoon(days: number = 3) {
  const [data, setData] = useState<FreshnessCalendarDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await freshnessApi.getExpiringSoon(days)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch expiring items'))
    } finally {
      setLoading(false)
    }
  }, [days])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useCriticalItems Hook ====================
export function useCriticalItems() {
  const [data, setData] = useState<FreshnessCalendarDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await freshnessApi.getCriticalItems()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch critical items'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useFreshnessMutations Hook ====================
export function useFreshnessMutations() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const applyDiscount = useCallback(async (id: number, percentage: number) => {
    try {
      setLoading(true)
      setError(null)
      await freshnessApi.applyDiscount(id, percentage)
      return true
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to apply discount'))
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  const applyRecommendedDiscount = useCallback(async (id: number) => {
    try {
      setLoading(true)
      setError(null)
      await freshnessApi.applyRecommendedDiscount(id)
      return true
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to apply recommended discount'))
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  const applyMlDiscount = useCallback(async (id: number): Promise<freshnessApi.MlDiscountResult | null> => {
    try {
      setLoading(true)
      setError(null)
      const result = await freshnessApi.applyMlDiscount(id)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to apply ML discount'))
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const writeOff = useCallback(async (id: number, reason?: string) => {
    try {
      setLoading(true)
      setError(null)
      await freshnessApi.writeOffProduct(id, reason)
      return true
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to write off product'))
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  const markAsSold = useCallback(async (id: number) => {
    try {
      setLoading(true)
      setError(null)
      await freshnessApi.markAsSold(id)
      return true
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to mark as sold'))
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  return { 
    applyDiscount, 
    applyRecommendedDiscount,
    applyMlDiscount,
    writeOff, 
    markAsSold,
    loading, 
    error 
  }
}
