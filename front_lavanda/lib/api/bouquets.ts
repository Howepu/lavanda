// Bouquet Service API Client

import { API_CONFIG, ENDPOINTS, buildApiUrl, apiFetch } from './config'

const BASE_URL = API_CONFIG.BOUQUET_SERVICE

// ==================== Types ====================

export interface BouquetCategoryDto {
  id: number
  name: string
  description?: string
  sortOrder: number
  isActive: boolean
  templatesCount: number
}

export interface CreateBouquetCategoryRequest {
  name: string
  description?: string
  sortOrder?: number
}

export type IngredientType = 'FLOWER' | 'GREENERY' | 'PACKAGING' | 'RIBBON' | 'ACCESSORY' | 'OTHER'
export type Season = 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER' | 'ALL_YEAR'
export type BouquetStatus = 'PENDING' | 'IN_PROGRESS' | 'ASSEMBLED' | 'QUALITY_CHECK' | 'READY' | 'DELIVERED' | 'CANCELLED'

export interface BouquetIngredientDto {
  id: number
  materialId: number
  materialName: string
  materialArticle?: string
  ingredientType: IngredientType
  quantity: number
  measurementUnit?: string
  unitPrice: number
  totalPrice: number
  isSubstitutable: boolean
  notes?: string
}

export interface BouquetTemplateDto {
  id: number
  name: string
  articleNumber?: string
  description?: string
  categoryId?: number
  categoryName?: string
  basePrice: number
  costPrice?: number
  markupPercent: number
  recommendedPrice?: number
  rating: number
  salesCount: number
  assemblyTimeMinutes?: number
  complexityLevel: number
  imageUrl?: string
  isActive: boolean
  isSeasonal: boolean
  season?: Season
  createdAt: string
  updatedAt: string
  ingredients: BouquetIngredientDto[]
}

export interface CreateBouquetIngredientRequest {
  materialId: number
  materialName?: string
  materialArticle?: string
  ingredientType: IngredientType
  quantity: number
  measurementUnit?: string
  unitPrice?: number
  isSubstitutable?: boolean
  notes?: string
}

export interface CreateBouquetTemplateRequest {
  name: string
  articleNumber?: string
  description?: string
  categoryId?: number
  basePrice: number
  markupPercent?: number
  assemblyTimeMinutes?: number
  complexityLevel?: number
  imageUrl?: string
  isSeasonal?: boolean
  season?: Season
  ingredients?: CreateBouquetIngredientRequest[]
}

export interface BouquetItemDto {
  id: number
  materialId: number
  materialName: string
  ingredientType: IngredientType
  quantity: number
  unitPrice: number
  totalPrice: number
}

export interface BouquetDto {
  id: number
  name: string
  description?: string
  templateId?: number
  templateName?: string
  isCustom: boolean
  totalPrice: number
  costPrice?: number
  orderId?: number
  floristId?: number
  status: BouquetStatus
  createdAt: string
  assembledAt?: string
  items: BouquetItemDto[]
}

export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
  first: boolean
  last: boolean
}

// ==================== Bouquet Categories API ====================

export async function getBouquetCategories(): Promise<BouquetCategoryDto[]> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.BOUQUET_CATEGORIES)
  return apiFetch<BouquetCategoryDto[]>(url)
}

export async function getActiveBouquetCategories(): Promise<BouquetCategoryDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_CATEGORIES}/active`)
  return apiFetch<BouquetCategoryDto[]>(url)
}

export async function getBouquetCategoryById(id: number): Promise<BouquetCategoryDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_CATEGORIES}/${id}`)
  return apiFetch<BouquetCategoryDto>(url)
}

export async function createBouquetCategory(data: CreateBouquetCategoryRequest): Promise<BouquetCategoryDto> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.BOUQUET_CATEGORIES)
  return apiFetch<BouquetCategoryDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateBouquetCategory(id: number, data: CreateBouquetCategoryRequest): Promise<BouquetCategoryDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_CATEGORIES}/${id}`)
  return apiFetch<BouquetCategoryDto>(url, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteBouquetCategory(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_CATEGORIES}/${id}`)
  await apiFetch<void>(url, { method: 'DELETE' })
}

// ==================== Bouquet Templates API ====================

export async function getBouquetTemplates(params?: {
  page?: number
  size?: number
  sortBy?: string
  sortDir?: 'asc' | 'desc'
}): Promise<Page<BouquetTemplateDto>> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.BOUQUET_TEMPLATES, params)
  return apiFetch<Page<BouquetTemplateDto>>(url)
}

export async function getActiveBouquetTemplates(params?: {
  page?: number
  size?: number
}): Promise<Page<BouquetTemplateDto>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_TEMPLATES}/active`, params)
  return apiFetch<Page<BouquetTemplateDto>>(url)
}

export async function getBouquetTemplatesByCategory(categoryId: number, params?: {
  page?: number
  size?: number
}): Promise<Page<BouquetTemplateDto>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_TEMPLATES}/category/${categoryId}`, params)
  return apiFetch<Page<BouquetTemplateDto>>(url)
}

export async function getBouquetTemplateById(id: number): Promise<BouquetTemplateDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_TEMPLATES}/${id}`)
  return apiFetch<BouquetTemplateDto>(url)
}

export async function searchBouquetTemplates(query: string, params?: {
  page?: number
  size?: number
}): Promise<Page<BouquetTemplateDto>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_TEMPLATES}/search`, { query, ...params })
  return apiFetch<Page<BouquetTemplateDto>>(url)
}

export async function getTopSellingBouquets(limit: number = 10): Promise<BouquetTemplateDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_TEMPLATES}/top-selling`, { limit })
  return apiFetch<BouquetTemplateDto[]>(url)
}

export async function getTopRatedBouquets(limit: number = 10): Promise<BouquetTemplateDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_TEMPLATES}/top-rated`, { limit })
  return apiFetch<BouquetTemplateDto[]>(url)
}

export async function createBouquetTemplate(data: CreateBouquetTemplateRequest): Promise<BouquetTemplateDto> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.BOUQUET_TEMPLATES)
  return apiFetch<BouquetTemplateDto>(url, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateBouquetTemplate(id: number, data: CreateBouquetTemplateRequest): Promise<BouquetTemplateDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_TEMPLATES}/${id}`)
  return apiFetch<BouquetTemplateDto>(url, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteBouquetTemplate(id: number): Promise<void> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_TEMPLATES}/${id}`)
  await apiFetch<void>(url, { method: 'DELETE' })
}

export async function toggleBouquetTemplateActive(id: number): Promise<BouquetTemplateDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_TEMPLATES}/${id}/toggle-active`)
  return apiFetch<BouquetTemplateDto>(url, { method: 'PATCH' })
}

export interface RecalculatedPriceDto {
  templateId: number
  templateName: string
  originalCostPrice: number
  newCostPrice: number
  originalBasePrice: number
  newBasePrice: number
  markupPercent: number
  discountedIngredientsCount: number
  ingredientChanges: IngredientPriceChange[]
}

export interface IngredientPriceChange {
  materialId: number
  materialName: string
  ingredientType: string
  originalUnitPrice: number
  effectiveUnitPrice: number
  discountPercentage: number
  quantity: number
  originalTotal: number
  newTotal: number
}

export async function recalculateBouquetCost(id: number): Promise<RecalculatedPriceDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_TEMPLATES}/${id}/recalculate-cost`)
  return apiFetch<RecalculatedPriceDto>(url, { method: 'POST' })
}

export async function recalculateByMaterial(materialId: number): Promise<RecalculatedPriceDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUET_TEMPLATES}/recalculate-by-material/${materialId}`)
  return apiFetch<RecalculatedPriceDto[]>(url, { method: 'POST' })
}

// ==================== Assembled Bouquets API ====================

export async function getBouquets(params?: {
  page?: number
  size?: number
}): Promise<Page<BouquetDto>> {
  const url = buildApiUrl(BASE_URL, ENDPOINTS.BOUQUETS, params)
  return apiFetch<Page<BouquetDto>>(url)
}

export async function getBouquetsByStatus(status: BouquetStatus, params?: {
  page?: number
  size?: number
}): Promise<Page<BouquetDto>> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUETS}/status/${status}`, params)
  return apiFetch<Page<BouquetDto>>(url)
}

export async function getBouquetById(id: number): Promise<BouquetDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUETS}/${id}`)
  return apiFetch<BouquetDto>(url)
}

export async function getBouquetsByOrderId(orderId: number): Promise<BouquetDto[]> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUETS}/order/${orderId}`)
  return apiFetch<BouquetDto[]>(url)
}

export async function createBouquetFromTemplate(templateId: number, orderId?: number, floristId?: number): Promise<BouquetDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUETS}/from-template`, { templateId, orderId, floristId })
  return apiFetch<BouquetDto>(url, { method: 'POST' })
}

export async function updateBouquetStatus(id: number, status: BouquetStatus): Promise<BouquetDto> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUETS}/${id}/status`, { status })
  return apiFetch<BouquetDto>(url, { method: 'PATCH' })
}

export async function getBouquetStatistics(): Promise<{
  pending: number
  inProgress: number
  assembled: number
  ready: number
}> {
  const url = buildApiUrl(BASE_URL, `${ENDPOINTS.BOUQUETS}/statistics`)
  return apiFetch(url)
}

// Export all functions as bouquetsApi
export const bouquetsApi = {
  // Categories
  getBouquetCategories,
  getActiveBouquetCategories,
  getBouquetCategoryById,
  createBouquetCategory,
  updateBouquetCategory,
  deleteBouquetCategory,

  // Templates
  getBouquetTemplates,
  getActiveBouquetTemplates,
  getBouquetTemplatesByCategory,
  getBouquetTemplateById,
  searchBouquetTemplates,
  getTopSellingBouquets,
  getTopRatedBouquets,
  createBouquetTemplate,
  updateBouquetTemplate,
  deleteBouquetTemplate,
  toggleBouquetTemplateActive,

  // Assembled Bouquets
  getBouquets,
  getBouquetsByStatus,
  getBouquetById,
  getBouquetsByOrderId,
  createBouquetFromTemplate,
  updateBouquetStatus,
  getBouquetStatistics,
}

