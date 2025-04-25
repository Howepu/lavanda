"use client"

import { useState, useCallback } from 'react'
import {
  getWorkSchedulesByEmployee,
  getWorkSchedulesByDateRange,
  createWorkSchedule,
  updateWorkSchedule,
  deleteWorkSchedule,
} from '@/lib/api/employees'
import { WorkScheduleDto, CreateWorkScheduleRequest, UpdateWorkScheduleRequest } from '@/lib/api/types'

export function useSchedules() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const fetchByEmployee = useCallback(async (employeeId: number, startDate: string, endDate: string) => {
    setLoading(true)
    try {
      const data = await getWorkSchedulesByEmployee(employeeId, startDate, endDate)
      return data
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch schedules'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchByDateRange = useCallback(async (startDate: string, endDate: string) => {
    setLoading(true)
    try {
      const data = await getWorkSchedulesByDateRange(startDate, endDate)
      return data
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch schedules'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const create = useCallback(async (data: CreateWorkScheduleRequest) => {
    setLoading(true)
    try {
      const result = await createWorkSchedule(data)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to create schedule'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const update = useCallback(async (id: number, data: UpdateWorkScheduleRequest) => {
    setLoading(true)
    try {
      const result = await updateWorkSchedule(id, data)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update schedule'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const remove = useCallback(async (id: number) => {
    setLoading(true)
    try {
      await deleteWorkSchedule(id)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to delete schedule'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    loading,
    error,
    fetchByEmployee,
    fetchByDateRange,
    create,
    update,
    remove,
  }
}
