"use client"

import { useState, useCallback } from 'react'
import {
  clockIn,
  clockOut,
  getTimeEntriesByEmployee,
  getTimeReport,
  getLateEntries,
} from '@/lib/api/employees'
import { TimeEntryDto, ClockInRequest, ClockOutRequest, TimeReportDto } from '@/lib/api/types'

export function useTimeEntries() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const doClockIn = useCallback(async (data: ClockInRequest) => {
    setLoading(true)
    try {
      const result = await clockIn(data)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to clock in'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const doClockOut = useCallback(async (entryId: number, data: ClockOutRequest) => {
    setLoading(true)
    try {
      const result = await clockOut(entryId, data)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to clock out'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchByEmployee = useCallback(async (employeeId: number, startDate: string, endDate: string) => {
    setLoading(true)
    try {
      const data = await getTimeEntriesByEmployee(employeeId, startDate, endDate)
      return data
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch time entries'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchTimeReport = useCallback(async (employeeId: number, startDate: string, endDate: string) => {
    setLoading(true)
    try {
      const data = await getTimeReport(employeeId, startDate, endDate)
      return data
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch time report'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchLateEntries = useCallback(async (startDate: string, endDate: string) => {
    setLoading(true)
    try {
      const data = await getLateEntries(startDate, endDate)
      return data
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch late entries'))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    loading,
    error,
    clockIn: doClockIn,
    clockOut: doClockOut,
    fetchByEmployee,
    fetchTimeReport,
    fetchLateEntries,
  }
}
