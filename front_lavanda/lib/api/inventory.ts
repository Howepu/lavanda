// Inventory Service API Client

import { API_CONFIG, ENDPOINTS, buildApiUrl, apiFetch } from './config'
import { 
  ProductDto,
  CategoryDto,
  BouquetDto,
  FloristicProductDto,
  FreshnessCalendarDto,
  FefoAllocationPlanDto,
  FefoConsumeRequestDto,
  InventorySummary,
  InventoryValue,
  Page,
  ProductStatus,
  Season
} from './types'

const BASE_URL = API_CONFIG.INVENTORY_SERVICE

// ==================== Products ====================

export async function getProducts(): Promise<ProductDto[]> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.PRODUCTS)
  return apiFetch<ProductDto[]>(url)
}

export async function getProductsPaged(params?: {
  page?: number
  size?: number
  sort?: string
}): Promise<Page<ProductDto>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PRODUCTS}/paged`, params)
  return apiFetch<Page<ProductDto>>(url)
}

export async function getProductById(id: number): Promise<ProductDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PRODUCTS}/${id}`)
  return apiFetch<ProductDto>(url)
}

export async function getProductByArticle(articleNumber: string): Promise<ProductDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PRODUCTS}/article/${articleNumber}`)
  return apiFetch<ProductDto>(url)
}

export async function getProductsByCategory(categoryId: number): Promise<ProductDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PRODUCTS}/category/${categoryId}`)
  return apiFetch<ProductDto[]>(url)
}

export async function getProductsByCategoryPaged(categoryId: number, params?: {
  page?: number
  size?: number
  sort?: string
}): Promise<Page<ProductDto>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PRODUCTS}/category/${categoryId}/paged`, params)
  return apiFetch<Page<ProductDto>>(url)
}

export async function getProductsByStatus(status: ProductStatus): Promise<ProductDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PRODUCTS}/status/${status}`)
  return apiFetch<ProductDto[]>(url)
}

export async function filterProducts(params: {
  categoryId: number
  minPrice?: number
  maxPrice?: number
  page?: number
  size?: number
}): Promise<Page<ProductDto>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PRODUCTS}/filter`, params)
  return apiFetch<Page<ProductDto>>(url)
}

export async function createProduct(data: Omit<ProductDto, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProductDto> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.PRODUCTS)
  return apiFetch<ProductDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateProduct(id: number, data: Partial<ProductDto>): Promise<ProductDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PRODUCTS}/${id}`)
  return apiFetch<ProductDto>(url, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function updateProductQuantity(id: number, quantity: number): Promise<ProductDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PRODUCTS}/${id}/quantity`, { quantity })
  return apiFetch<ProductDto>(url, {
    method: 'PATCH',
  })
}

export async function setProductDiscount(id: number, discountPercent: number): Promise<FloristicProductDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.FLORISTIC_PRODUCTS}/${id}/discount`, { discountPercent })
  return apiFetch<FloristicProductDto>(url, { method: 'PATCH' })
}

export async function deleteProduct(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.PRODUCTS}/${id}`)
  await apiFetch<void>(url, {
    method: 'DELETE',
  })
}

// ==================== Categories ====================

export async function getCategories(): Promise<CategoryDto[]> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.CATEGORIES)
  return apiFetch<CategoryDto[]>(url)
}

export async function getCategoryById(id: number): Promise<CategoryDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.CATEGORIES}/${id}`)
  return apiFetch<CategoryDto>(url)
}

export async function getFloristicCategories(): Promise<CategoryDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.CATEGORIES}/floristic`)
  return apiFetch<CategoryDto[]>(url)
}

export async function createCategory(data: Omit<CategoryDto, 'id' | 'createdAt' | 'updatedAt'>): Promise<CategoryDto> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.CATEGORIES)
  return apiFetch<CategoryDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateCategory(id: number, data: Partial<CategoryDto>): Promise<CategoryDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.CATEGORIES}/${id}`)
  return apiFetch<CategoryDto>(url, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteCategory(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.CATEGORIES}/${id}`)
  await apiFetch<void>(url, {
    method: 'DELETE',
  })
}

// ==================== Floristic Products ====================

export async function getFloristicProducts(): Promise<FloristicProductDto[]> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.FLORISTIC_PRODUCTS)
  return apiFetch<FloristicProductDto[]>(url)
}

export async function getFloristicProductsPaged(params?: {
  page?: number
  size?: number
  sort?: string
}): Promise<Page<FloristicProductDto>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.FLORISTIC_PRODUCTS}/paged`, params)
  return apiFetch<Page<FloristicProductDto>>(url)
}

export async function getFloristicProductById(id: number): Promise<FloristicProductDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.FLORISTIC_PRODUCTS}/${id}`)
  return apiFetch<FloristicProductDto>(url)
}

export async function getFefoPlan(productId: number, quantity: number): Promise<FefoAllocationPlanDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.FLORISTIC_PRODUCTS}/${productId}/fefo-plan`, { quantity })
  return apiFetch<FefoAllocationPlanDto>(url)
}

export async function consumeFloristicByFefo(productId: number, data: FefoConsumeRequestDto): Promise<FefoAllocationPlanDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.FLORISTIC_PRODUCTS}/${productId}/fefo-consume`)
  return apiFetch<FefoAllocationPlanDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function reserveFloristicByFefo(productId: number, data: FefoConsumeRequestDto): Promise<FefoAllocationPlanDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.FLORISTIC_PRODUCTS}/${productId}/fefo-reserve`)
  return apiFetch<FefoAllocationPlanDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function releaseFloristicReservation(productId: number, data: FefoConsumeRequestDto): Promise<FefoAllocationPlanDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.FLORISTIC_PRODUCTS}/${productId}/fefo-release`)
  return apiFetch<FefoAllocationPlanDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function writeOffFloristicByFefo(productId: number, data: FefoConsumeRequestDto): Promise<FefoAllocationPlanDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.FLORISTIC_PRODUCTS}/${productId}/fefo-write-off`)
  return apiFetch<FefoAllocationPlanDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function getFloristicProductsBySeason(season: Season): Promise<FloristicProductDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.FLORISTIC_PRODUCTS}/season/${season}`)
  return apiFetch<FloristicProductDto[]>(url)
}

export async function getFloristicProductsBySeasonPaged(season: Season, params?: {
  page?: number
  size?: number
}): Promise<Page<FloristicProductDto>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.FLORISTIC_PRODUCTS}/season/${season}/paged`, params)
  return apiFetch<Page<FloristicProductDto>>(url)
}

export async function createFloristicProduct(data: Omit<FloristicProductDto, 'id' | 'createdAt' | 'updatedAt'>): Promise<FloristicProductDto> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.FLORISTIC_PRODUCTS)
  return apiFetch<FloristicProductDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateFloristicProduct(id: number, data: Partial<FloristicProductDto>): Promise<FloristicProductDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.FLORISTIC_PRODUCTS}/${id}`)
  return apiFetch<FloristicProductDto>(url, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteFloristicProduct(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.FLORISTIC_PRODUCTS}/${id}`)
  await apiFetch<void>(url, {
    method: 'DELETE',
  })
}

// ==================== Bouquets ====================

export async function getBouquets(): Promise<BouquetDto[]> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.BOUQUETS)
  return apiFetch<BouquetDto[]>(url)
}

export async function getBouquetsPaged(params?: {
  page?: number
  size?: number
  sort?: string
}): Promise<Page<BouquetDto>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUETS}/paged`, params)
  return apiFetch<Page<BouquetDto>>(url)
}

export async function getBouquetById(id: number): Promise<BouquetDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUETS}/${id}`)
  return apiFetch<BouquetDto>(url)
}

export async function getCustomBouquets(): Promise<BouquetDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUETS}/custom`)
  return apiFetch<BouquetDto[]>(url)
}

export async function createBouquet(data: Omit<BouquetDto, 'id' | 'createdAt' | 'updatedAt'>): Promise<BouquetDto> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.BOUQUETS)
  return apiFetch<BouquetDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateBouquet(id: number, data: Partial<BouquetDto>): Promise<BouquetDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUETS}/${id}`)
  return apiFetch<BouquetDto>(url, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteBouquet(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUETS}/${id}`)
  await apiFetch<void>(url, {
    method: 'DELETE',
  })
}

// ==================== Analytics ====================

export async function getInventorySummary(): Promise<InventorySummary> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ANALYTICS}/inventory-summary`)
  return apiFetch<InventorySummary>(url)
}

export async function getFloristicAnalytics(): Promise<Record<string, unknown>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ANALYTICS}/floristic`)
  return apiFetch<Record<string, unknown>>(url)
}

export async function getInventoryValue(): Promise<InventoryValue> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ANALYTICS}/inventory-value`)
  return apiFetch<InventoryValue>(url)
}

export async function getBouquetProfitAnalytics(): Promise<Record<string, unknown>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ANALYTICS}/bouquet-profit`)
  return apiFetch<Record<string, unknown>>(url)
}

// ==================== Freshness Batches ====================

export async function getBatchesByFlower(flowerId: number): Promise<FreshnessCalendarDto[]> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/by-flower/${flowerId}`)
  return apiFetch<FreshnessCalendarDto[]>(url)
}

export async function getBatchByNumber(batchNumber: string): Promise<FreshnessCalendarDto> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/by-batch/${encodeURIComponent(batchNumber)}`)
  return apiFetch<FreshnessCalendarDto>(url)
}

/**
 * URL PNG-картинки QR-кода для партии. Используется в `<img src>` без JS-обработки.
 * Размер `size` — сторона квадрата в пикселях (default 512).
 */
export function getBatchQrUrl(batchNumber: string, size: number = 512): string {
  return `/api/freshness/by-batch/${encodeURIComponent(batchNumber)}/qr?size=${size}`
}

export async function createBatch(data: {
  flowerId: number
  batchNumber: string
  quantity: number
  deliveryDate: string
  expiryDate: string
}): Promise<FreshnessCalendarDto> {
  const url = buildApiUrl(BASE_URL, `/api/freshness`)
  return apiFetch<FreshnessCalendarDto>(url, { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json' } })
}

export async function applyBatchDiscount(batchId: number, percentage: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/${batchId}/discount`, { percentage })
  return apiFetch<void>(url, { method: 'PATCH' })
}

export async function applyBatchMlDiscount(batchId: number): Promise<Record<string, unknown>> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/${batchId}/ml-discount`)
  return apiFetch<Record<string, unknown>>(url, { method: 'PATCH' })
}

export async function writeOffBatch(batchId: number, reason: string): Promise<void> {
  const url = buildApiUrl(BASE_URL, `/api/freshness/${batchId}/write-off`)
  return apiFetch<void>(url, { method: 'POST', body: JSON.stringify({ reason }), headers: { 'Content-Type': 'application/json' } })
}

export async function calculateBouquetPrice(params: {
  productIds: number[]
  quantities: number[]
  laborCost?: number
  markupPercentage?: number
}): Promise<number> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.ANALYTICS}/calculate-bouquet-price`, {
    productIds: params.productIds.join(','),
    quantities: params.quantities.join(','),
    laborCost: params.laborCost,
    markupPercentage: params.markupPercentage,
  })
  return apiFetch<number>(url, { method: 'POST' })
}
