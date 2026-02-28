'use client'

import { useState, useEffect, useCallback } from 'react'
import * as inventoryApi from '@/lib/api/inventory'
import { 
  ProductDto, 
  CategoryDto, 
  BouquetDto, 
  FloristicProductDto,
  InventorySummary,
  InventoryValue,
  Page,
  ProductStatus 
} from '@/lib/api/types'

// ==================== useProducts Hook ====================
export function useProducts() {
  const [data, setData] = useState<ProductDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await inventoryApi.getProducts()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch products'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useProductsPaged Hook ====================
export function useProductsPaged(params?: {
  page?: number
  size?: number
  sort?: string
}) {
  const [data, setData] = useState<Page<ProductDto> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await inventoryApi.getProductsPaged(params)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch products'))
    } finally {
      setLoading(false)
    }
  }, [params?.page, params?.size, params?.sort])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useProduct Hook ====================
export function useProduct(id: number | null) {
  const [data, setData] = useState<ProductDto | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    if (id === null) return
    try {
      setLoading(true)
      setError(null)
      const result = await inventoryApi.getProductById(id)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch product'))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useCategories Hook ====================
export function useCategories() {
  const [data, setData] = useState<CategoryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await inventoryApi.getCategories()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch categories'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useFloristicProducts Hook ====================
export function useFloristicProducts() {
  const [data, setData] = useState<FloristicProductDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await inventoryApi.getFloristicProducts()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch floristic products'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useBouquets Hook ====================
export function useBouquets() {
  const [data, setData] = useState<BouquetDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await inventoryApi.getBouquets()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch bouquets'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useInventorySummary Hook ====================
export function useInventorySummary() {
  const [data, setData] = useState<InventorySummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await inventoryApi.getInventorySummary()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch inventory summary'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== useInventoryValue Hook ====================
export function useInventoryValue() {
  const [data, setData] = useState<InventoryValue | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await inventoryApi.getInventoryValue()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch inventory value'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

// ==================== Product Mutations ====================
export function useProductMutations() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const createProduct = async (data: Omit<ProductDto, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProductDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await inventoryApi.createProduct(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to create product'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const updateProduct = async (id: number, data: Partial<ProductDto>): Promise<ProductDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await inventoryApi.updateProduct(id, data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update product'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const deleteProduct = async (id: number): Promise<boolean> => {
    try {
      setLoading(true)
      setError(null)
      await inventoryApi.deleteProduct(id)
      return true
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to delete product'))
      return false
    } finally {
      setLoading(false)
    }
  }

  const updateQuantity = async (id: number, quantity: number): Promise<ProductDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await inventoryApi.updateProductQuantity(id, quantity)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update product quantity'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const setDiscount = async (id: number, discountPercent: number): Promise<ProductDto | null> => {
    try {
      setLoading(true)
      setError(null)
      const result = await inventoryApi.setProductDiscount(id, discountPercent)
      return result as unknown as ProductDto
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to set discount'))
      return null
    } finally {
      setLoading(false)
    }
  }

  return {
    loading,
    error,
    createProduct,
    updateProduct,
    deleteProduct,
    updateQuantity,
    setDiscount,
  }
}

// ==================== Category Mutations ====================
export function useCategoryMutations() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const createCategory = async (data: Omit<CategoryDto, 'id' | 'createdAt' | 'updatedAt'>): Promise<CategoryDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await inventoryApi.createCategory(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to create category'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const updateCategory = async (id: number, data: Partial<CategoryDto>): Promise<CategoryDto | null> => {
    try {
      setLoading(true)
      setError(null)
      return await inventoryApi.updateCategory(id, data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update category'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const deleteCategory = async (id: number): Promise<boolean> => {
    try {
      setLoading(true)
      setError(null)
      await inventoryApi.deleteCategory(id)
      return true
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to delete category'))
      return false
    } finally {
      setLoading(false)
    }
  }

  return {
    loading,
    error,
    createCategory,
    updateCategory,
    deleteCategory,
  }
}
