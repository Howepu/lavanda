"use client"

import { useState, useEffect, useCallback } from 'react'
import {
  bouquetsApi,
  BouquetCategoryDto,
  BouquetTemplateDto,
  BouquetDto,
  CreateBouquetCategoryRequest,
  CreateBouquetTemplateRequest,
  Page,
  BouquetStatus,
} from '@/lib/api/bouquets'

// ==================== useBouquetCategories Hook ====================
export function useBouquetCategories() {
  const [data, setData] = useState<BouquetCategoryDto[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await bouquetsApi.getBouquetCategories()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch bouquet categories'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useBouquetTemplates Hook ====================
export function useBouquetTemplates(params?: {
  page?: number
  size?: number
  sortBy?: string
  sortDir?: 'asc' | 'desc'
}) {
  const [data, setData] = useState<Page<BouquetTemplateDto> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await bouquetsApi.getBouquetTemplates(params)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch bouquet templates'))
    } finally {
      setLoading(false)
    }
  }, [params?.page, params?.size, params?.sortBy, params?.sortDir])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useBouquetTemplatesByCategory Hook ====================
export function useBouquetTemplatesByCategory(categoryId: number | null, params?: {
  page?: number
  size?: number
}) {
  const [data, setData] = useState<Page<BouquetTemplateDto> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    if (!categoryId) {
      setData(null)
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)
      const result = await bouquetsApi.getBouquetTemplatesByCategory(categoryId, params)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch templates by category'))
    } finally {
      setLoading(false)
    }
  }, [categoryId, params?.page, params?.size])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useBouquetTemplate Hook ====================
export function useBouquetTemplate(id: number | null) {
  const [data, setData] = useState<BouquetTemplateDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    if (!id) {
      setData(null)
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)
      const result = await bouquetsApi.getBouquetTemplateById(id)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch bouquet template'))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useTopSellingBouquets Hook ====================
export function useTopSellingBouquets(limit: number = 10) {
  const [data, setData] = useState<BouquetTemplateDto[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await bouquetsApi.getTopSellingBouquets(limit)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch top selling bouquets'))
    } finally {
      setLoading(false)
    }
  }, [limit])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useBouquetSearch Hook ====================
export function useBouquetSearch(query: string, params?: {
  page?: number
  size?: number
}) {
  const [data, setData] = useState<Page<BouquetTemplateDto> | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    if (!query || query.length < 2) {
      setData(null)
      return
    }

    try {
      setLoading(true)
      setError(null)
      const result = await bouquetsApi.searchBouquetTemplates(query, params)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to search bouquets'))
    } finally {
      setLoading(false)
    }
  }, [query, params?.page, params?.size])

  useEffect(() => {
    const timer = setTimeout(fetchData, 300) // Debounce
    return () => clearTimeout(timer)
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useBouquetTemplateMutations Hook ====================
export function useBouquetTemplateMutations() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const createTemplate = useCallback(async (data: CreateBouquetTemplateRequest) => {
    try {
      setLoading(true)
      setError(null)
      const result = await bouquetsApi.createBouquetTemplate(data)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to create template'))
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const updateTemplate = useCallback(async (id: number, data: CreateBouquetTemplateRequest) => {
    try {
      setLoading(true)
      setError(null)
      const result = await bouquetsApi.updateBouquetTemplate(id, data)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update template'))
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const deleteTemplate = useCallback(async (id: number) => {
    try {
      setLoading(true)
      setError(null)
      await bouquetsApi.deleteBouquetTemplate(id)
      return true
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to delete template'))
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  const toggleActive = useCallback(async (id: number) => {
    try {
      setLoading(true)
      setError(null)
      const result = await bouquetsApi.toggleBouquetTemplateActive(id)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to toggle active status'))
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const recalculateCost = useCallback(async (id: number): Promise<bouquetsApi.RecalculatedPriceDto | null> => {
    try {
      setLoading(true)
      setError(null)
      const result = await bouquetsApi.recalculateBouquetCost(id)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to recalculate cost'))
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  return { createTemplate, updateTemplate, deleteTemplate, toggleActive, recalculateCost, loading, error }
}

// ==================== useBouquetCategoryMutations Hook ====================
export function useBouquetCategoryMutations() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const createCategory = useCallback(async (data: CreateBouquetCategoryRequest) => {
    try {
      setLoading(true)
      setError(null)
      const result = await bouquetsApi.createBouquetCategory(data)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to create category'))
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const updateCategory = useCallback(async (id: number, data: CreateBouquetCategoryRequest) => {
    try {
      setLoading(true)
      setError(null)
      const result = await bouquetsApi.updateBouquetCategory(id, data)
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update category'))
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const deleteCategory = useCallback(async (id: number) => {
    try {
      setLoading(true)
      setError(null)
      await bouquetsApi.deleteBouquetCategory(id)
      return true
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to delete category'))
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  return { createCategory, updateCategory, deleteCategory, loading, error }
}

// ==================== useBouquetStatistics Hook ====================
export function useBouquetStatistics() {
  const [data, setData] = useState<{
    pending: number
    inProgress: number
    assembled: number
    ready: number
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await bouquetsApi.getBouquetStatistics()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch statistics'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

