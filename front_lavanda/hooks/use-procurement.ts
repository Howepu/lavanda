'use client'

import { useCallback, useEffect, useState } from 'react'
import * as procurementApi from '@/lib/api/procurement'
import {
  CreateProcurementOrderRequest,
  ProcurementOrderDto,
  ProcurementRestockPlanDto,
  SupplierDto,
} from '@/lib/api/types'

export function useSuppliers() {
  const [data, setData] = useState<SupplierDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await procurementApi.getSuppliers()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch suppliers'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

export function useProcurementOrders() {
  const [data, setData] = useState<ProcurementOrderDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await procurementApi.getProcurementOrders()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch procurement orders'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

export function useProcurementRestockPlan() {
  const [data, setData] = useState<ProcurementRestockPlanDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await procurementApi.getProcurementRestockPlan()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch restock plan'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

export function useProcurementMutations() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const createSupplier = async (data: Omit<SupplierDto, 'id' | 'createdAt' | 'updatedAt'>): Promise<SupplierDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await procurementApi.createSupplier(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to create supplier'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const updateSupplier = async (id: number, data: Partial<SupplierDto>): Promise<SupplierDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await procurementApi.updateSupplier(id, data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update supplier'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const deleteSupplier = async (id: number): Promise<boolean> => {
    try {
      setLoading(true)
      setError(null)
      await procurementApi.deleteSupplier(id)
      return true
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to deactivate supplier'))
      return false
    } finally {
      setLoading(false)
    }
  }

  const createOrderFromRestockPlan = async (data: CreateProcurementOrderRequest): Promise<ProcurementOrderDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await procurementApi.createProcurementOrderFromRestockPlan(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to create procurement order'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const receiveOrder = async (id: number): Promise<ProcurementOrderDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await procurementApi.receiveProcurementOrder(id)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to receive procurement order'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const receiveOrderActual = async (
    id: number,
    data: procurementApi.ReceiveProcurementOrderRequest,
  ): Promise<ProcurementOrderDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await procurementApi.receiveProcurementOrderActual(id, data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to receive procurement order'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const cancelOrder = async (id: number): Promise<ProcurementOrderDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await procurementApi.cancelProcurementOrder(id)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to cancel procurement order'))
      return null
    } finally {
      setLoading(false)
    }
  }

  return {
    loading,
    error,
    createSupplier,
    updateSupplier,
    deleteSupplier,
    createOrderFromRestockPlan,
    receiveOrder,
    receiveOrderActual,
    cancelOrder,
  }
}