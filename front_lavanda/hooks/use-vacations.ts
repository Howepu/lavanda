"use client"

import { useState, useCallback } from 'react'
import {
  getVacationsByEmployee,
  getVacationsByStatus,
  getPendingVacations,
  createVacation,
  approveVacation,
  rejectVacation,
  cancelVacation,
  getVacationBalance,
  deleteVacation,
} from '@/lib/api/employees'
import { VacationDto, CreateVacationRequest, ApproveVacationRequest, RejectVacationRequest, VacationStatus, VacationBalanceDto } from '@/lib/api/types'

export function useVacations() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const fetchByEmployee = useCallback(async (employeeId: number) => {
    setLoading(true)
    try {
      const data = await getVacationsByEmployee(employeeId)
      return data
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch vacations'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchByStatus = useCallback(async (status: VacationStatus) => {
    setLoading(true)
    try {
      const data = await getVacationsByStatus(status)
      return data
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch vacations'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchPending = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getPendingVacations()
      return data
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch pending vacations'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const create = useCallback(async (data: CreateVacationRequest) => {
    setLoading(true)
    try {
      const result = await createVacation(data)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to create vacation'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const approve = useCallback(async (id: number, data: ApproveVacationRequest) => {
    setLoading(true)
    try {
      const result = await approveVacation(id, data)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to approve vacation'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const reject = useCallback(async (id: number, data: RejectVacationRequest) => {
    setLoading(true)
    try {
      const result = await rejectVacation(id, data)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to reject vacation'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const cancel = useCallback(async (id: number) => {
    setLoading(true)
    try {
      const result = await cancelVacation(id)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to cancel vacation'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchBalance = useCallback(async (employeeId: number, year: number) => {
    setLoading(true)
    try {
      const data = await getVacationBalance(employeeId, year)
      return data
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch vacation balance'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const remove = useCallback(async (id: number) => {
    setLoading(true)
    try {
      await deleteVacation(id)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to delete vacation'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    loading,
    error,
    fetchByEmployee,
    fetchByStatus,
    fetchPending,
    create,
    approve,
    reject,
    cancel,
    fetchBalance,
    remove,
  }
}
