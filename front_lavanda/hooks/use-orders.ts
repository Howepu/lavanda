'use client'

import { useState, useEffect, useCallback } from 'react'
import * as ordersApi from '@/lib/api/orders'
import { OrderDto, Page, OrderStatus, OrderStatisticsDto, CreateOrderRequest, UpdateOrderStatusRequest } from '@/lib/api/types'

// ==================== useOrders Hook ====================
export function useOrders(params?: {
  page?: number
  size?: number
  sortBy?: string
  sortDir?: 'asc' | 'desc'
}) {
  const [data, setData] = useState<Page<OrderDto> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await ordersApi.getOrders(params)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch orders'))
    } finally {
      setLoading(false)
    }
  }, [params?.page, params?.size, params?.sortBy, params?.sortDir])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useOrder Hook ====================
export function useOrder(id: number | null) {
  const [data, setData] = useState<OrderDto | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    if (id === null) return
    try {
      setLoading(true)
      setError(null)
      const result = await ordersApi.getOrderById(id)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch order'))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useOrdersByStatus Hook ====================
export function useOrdersByStatus(status: OrderStatus | null) {
  const [data, setData] = useState<OrderDto[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    if (status === null) return
    try {
      setLoading(true)
      setError(null)
      const result = await ordersApi.getOrdersByStatus(status)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch orders'))
    } finally {
      setLoading(false)
    }
  }, [status])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useOrderStatistics Hook ====================
export function useOrderStatistics() {
  const [data, setData] = useState<OrderStatisticsDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await ordersApi.getOrderStatistics()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch order statistics'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== Order Mutations ====================
export function useOrderMutations() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const createOrder = async (data: CreateOrderRequest): Promise<OrderDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await ordersApi.createOrder(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to create order'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const updateOrderStatus = async (id: number, data: UpdateOrderStatusRequest): Promise<OrderDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await ordersApi.updateOrderStatus(id, data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update order status'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const cancelOrder = async (id: number, reason?: string): Promise<OrderDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await ordersApi.cancelOrder(id, reason)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to cancel order'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const deleteOrder = async (id: number): Promise<boolean> => {
    try {
      setLoading(true)
      setError(null)
      await ordersApi.deleteOrder(id)
      return true
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to delete order'))
      return false
    } finally {
      setLoading(false)
    }
  }

  return {
    loading,
    error,
    createOrder,
    updateOrderStatus,
    cancelOrder,
    deleteOrder,
  }
}

// ==================== Shift Hooks ====================
export function useCurrentShift() {
  const [data, setData] = useState<import('@/lib/api/types').ShiftDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const result = await ordersApi.getCurrentShift()
      setData(result)
    } catch (err: any) {
      if (err.status !== 404) {
        setError(err instanceof Error ? err : new Error('Failed to fetch current shift'))
      } else {
        setData(null)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

export function useShiftMutations(onSuccess?: () => void) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const openShift = async () => {
    try {
      setLoading(true)
      const result = await ordersApi.openShift()
      onSuccess?.()
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to open shift'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const closeShift = async () => {
    try {
      setLoading(true)
      const result = await ordersApi.closeShift()
      onSuccess?.()
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to close shift'))
      return null
    } finally {
      setLoading(false)
    }
  }

  return { loading, error, openShift, closeShift }
}
