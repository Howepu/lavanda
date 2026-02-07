'use client'

import { useState, useEffect, useCallback } from 'react'
import * as employeesApi from '@/lib/api/employees'
import { 
  EmployeeDto, 
  Page, 
  EmployeeStatus, 
  Department,
  CreateEmployeeRequest,
  UpdateEmployeeRequest,
  EmployeeStatisticsDto
} from '@/lib/api/types'

// ==================== useEmployees Hook ====================
export function useEmployees(params?: {
  page?: number
  size?: number
  sortBy?: string
  sortDir?: 'asc' | 'desc'
  search?: string
  department?: Department
  status?: EmployeeStatus
}) {
  const [data, setData] = useState<Page<EmployeeDto> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await employeesApi.getEmployees(params)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch employees'))
    } finally {
      setLoading(false)
    }
  }, [params?.page, params?.size, params?.sortBy, params?.sortDir, params?.search, params?.department, params?.status])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useEmployee Hook ====================
export function useEmployee(id: number | null) {
  const [data, setData] = useState<EmployeeDto | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    if (id === null) return
    try {
      setLoading(true)
      setError(null)
      const result = await employeesApi.getEmployeeById(id)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch employee'))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useEmployeesByDepartment Hook ====================
export function useEmployeesByDepartment(department: Department | null) {
  const [data, setData] = useState<EmployeeDto[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    if (department === null) return
    try {
      setLoading(true)
      setError(null)
      const result = await employeesApi.getEmployeesByDepartment(department)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch employees'))
    } finally {
      setLoading(false)
    }
  }, [department])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useEmployeeStatistics Hook ====================
export function useEmployeeStatistics() {
  const [data, setData] = useState<EmployeeStatisticsDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await employeesApi.getEmployeeStatistics()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch employee statistics'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useFlorists Hook ====================
export function useFlorists() {
  const [data, setData] = useState<EmployeeDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await employeesApi.getFlorists()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch florists'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useCouriers Hook ====================
export function useCouriers() {
  const [data, setData] = useState<EmployeeDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await employeesApi.getCouriers()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch couriers'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useDepartments Hook ====================
export function useDepartments() {
  const [data, setData] = useState<{ department: Department; displayName: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await employeesApi.getDepartments()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch departments'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== Employee Mutations ====================
export function useEmployeeMutations() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const createEmployee = async (data: CreateEmployeeRequest): Promise<EmployeeDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await employeesApi.createEmployee(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to create employee'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const updateEmployee = async (id: number, data: UpdateEmployeeRequest): Promise<EmployeeDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await employeesApi.updateEmployee(id, data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update employee'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (id: number, status: EmployeeStatus): Promise<EmployeeDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await employeesApi.updateEmployeeStatus(id, status)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update employee status'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const deleteEmployee = async (id: number): Promise<boolean> => {
    try {
      setLoading(true)
      setError(null)
      await employeesApi.deleteEmployee(id)
      return true
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to delete employee'))
      return false
    } finally {
      setLoading(false)
    }
  }

  const terminateEmployee = async (id: number, terminationDate?: string): Promise<EmployeeDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await employeesApi.terminateEmployee(id, terminationDate)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to terminate employee'))
      return null
    } finally {
      setLoading(false)
    }
  }

  return {
    loading,
    error,
    createEmployee,
    updateEmployee,
    updateStatus,
    deleteEmployee,
    terminateEmployee,
  }
}
