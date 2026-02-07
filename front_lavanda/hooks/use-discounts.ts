'use client'

import { useState, useEffect, useCallback } from 'react'
import * as discountsApi from '@/lib/api/discounts'
import { 
  DiscountDto, 
  Page, 
  DiscountStatus,
  CreateDiscountRequest,
  UpdateDiscountRequest,
  DiscountValidationResult
} from '@/lib/api/types'

// ==================== useDiscounts Hook ====================
export function useDiscounts(params?: {
  page?: number
  size?: number
  sortBy?: string
  sortDir?: 'asc' | 'desc'
}) {
  const [data, setData] = useState<Page<DiscountDto> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await discountsApi.getDiscounts(params)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch discounts'))
    } finally {
      setLoading(false)
    }
  }, [params?.page, params?.size, params?.sortBy, params?.sortDir])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useDiscount Hook ====================
export function useDiscount(id: number | null) {
  const [data, setData] = useState<DiscountDto | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    if (id === null) return
    try {
      setLoading(true)
      setError(null)
      const result = await discountsApi.getDiscountById(id)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch discount'))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useActiveDiscounts Hook ====================
export function useActiveDiscounts() {
  const [data, setData] = useState<DiscountDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await discountsApi.getActiveDiscounts()
      setData(result.content || [])
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch active discounts'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useDiscountsByStatus Hook ====================
export function useDiscountsByStatus(status: DiscountStatus | null) {
  const [data, setData] = useState<DiscountDto[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    if (status === null) return
    try {
      setLoading(true)
      setError(null)
      const result = await discountsApi.getDiscountsByStatus(status)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch discounts'))
    } finally {
      setLoading(false)
    }
  }, [status])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== Discount Mutations ====================
export function useDiscountMutations() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const createDiscount = async (data: CreateDiscountRequest): Promise<DiscountDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await discountsApi.createDiscount(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to create discount'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const updateDiscount = async (id: number, data: UpdateDiscountRequest): Promise<DiscountDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await discountsApi.updateDiscount(id, data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update discount'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (id: number, status: DiscountStatus): Promise<DiscountDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await discountsApi.updateDiscountStatus(id, status)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update discount status'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const activateDiscount = async (id: number): Promise<DiscountDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await discountsApi.activateDiscount(id)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to activate discount'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const deactivateDiscount = async (id: number): Promise<DiscountDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await discountsApi.deactivateDiscount(id)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to deactivate discount'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const deleteDiscount = async (id: number): Promise<boolean> => {
    try {
      setLoading(true)
      setError(null)
      await discountsApi.deleteDiscount(id)
      return true
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to delete discount'))
      return false
    } finally {
      setLoading(false)
    }
  }

  const validatePromoCode = async (promoCode: string, orderAmount: number): Promise<DiscountValidationResult | null> => {
    try {
      setLoading(true)
      setError(null)
      return await discountsApi.validatePromoCode(promoCode, orderAmount)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to validate promo code'))
      return null
    } finally {
      setLoading(false)
    }
  }

  return {
    loading,
    error,
    createDiscount,
    updateDiscount,
    updateStatus,
    activateDiscount,
    deactivateDiscount,
    deleteDiscount,
    validatePromoCode,
  }
}
