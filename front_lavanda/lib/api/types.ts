// Common types for API responses

// Pagination wrapper from Spring Boot
export interface Page<T> {
  content: T[]
  pageable: {
    pageNumber: number
    pageSize: number
    sort: {
      sorted: boolean
      unsorted: boolean
      empty: boolean
    }
    offset: number
    paged: boolean
    unpaged: boolean
  }
  totalElements: number
  totalPages: number
  last: boolean
  first: boolean
  size: number
  number: number
  sort: {
    sorted: boolean
    unsorted: boolean
    empty: boolean
  }
  numberOfElements: number
  empty: boolean
}

// ==================== Order Service Types ====================

export type OrderStatus = 
  | 'NEW' 
  | 'CONFIRMED' 
  | 'IN_PROGRESS' 
  | 'READY' 
  | 'OUT_FOR_DELIVERY' 
  | 'DELIVERED' 
  | 'CANCELLED'
  | 'RETURNED'

export interface OrderItemDto {
  id?: number
  productId: number
  productName: string
  productSku?: string
  quantity: number
  unitPrice: number
  totalPrice: number
}

export interface OrderDto {
  id: number
  orderNumber: string
  customerName: string
  customerPhone: string
  customerEmail?: string
  deliveryAddress?: string
  deliveryDate?: string
  deliveryTime?: string
  status: OrderStatus
  items: OrderItemDto[]
  totalAmount: number
  discountAmount?: number
  finalAmount: number
  notes?: string
  assignedFloristId?: number
  assignedFloristName?: string
  createdAt: string
  updatedAt: string
}

export interface CreateOrderItemRequest {
  productId: number
  productName: string
  productSku?: string
  quantity: number
  unit: string
  unitPrice: number
  discountAmount?: number
  notes?: string
}

export interface CreateOrderRequest {
  customerName: string
  customerPhone?: string
  customerEmail?: string
  deliveryAddress?: string
  deliveryDate?: string
  items: CreateOrderItemRequest[]
  notes?: string
  discountAmount?: number
  paymentMethod?: string
  assignedFloristId?: number
}

export interface UpdateOrderStatusRequest {
  newStatus: OrderStatus
  assignedFloristId?: number
}

export interface OrderStatisticsDto {
  totalOrders: number
  completedOrders: number
  cancelledOrders: number
  totalRevenue: number
  averageOrderValue: number
  ordersToday: number
  ordersByStatus: Record<OrderStatus, number>
}

// ==================== Inventory Service Types ====================

export type ProductStatus = 'AVAILABLE' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'CRITICAL'

export type Season = 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER' | 'ALL_SEASON'

export interface CategoryDto {
  id: number
  name: string
  description?: string
  parentCategoryId?: number
  parentCategoryName?: string
  isFloristicCategory: boolean
  createdAt: string
  updatedAt: string
}

export interface ProductDto {
  id: number
  name: string
  articleNumber: string
  description?: string
  categoryId: number
  categoryName: string
  price: number
  costPrice?: number
  quantity: number
  minQuantity?: number
  unit: string
  status: ProductStatus
  discountPercent?: number
  imageUrl?: string
  createdAt: string
  updatedAt: string
}

export interface FloristicProductDto {
  id: number
  name: string
  articleNumber: string
  description?: string
  categoryId: number
  categoryName: string
  price: number
  costPrice?: number
  quantity: number
  minQuantity?: number
  unit: string
  status: ProductStatus
  discountPercent?: number
  season: Season
  color?: string
  stemLength?: number
  shelfLifeDays?: number
  careInstructions?: string
  imageUrl?: string
  createdAt: string
  updatedAt: string
}

export interface BouquetDto {
  id: number
  name?: string
  templateId?: number
  templateName?: string
  isCustom: boolean
  components: BouquetComponentDto[]
  totalPrice: number
  laborCost?: number
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface BouquetComponentDto {
  id: number
  floristicProductId: number
  floristicProductName: string
  quantity: number
  unitPrice: number
  totalPrice: number
}

export interface InventorySummary {
  totalProducts: number
  inStock: number
  lowStock: number
  outOfStock: number
}

export interface InventoryValue {
  totalValue: number
  floristicValue: number
  accessoriesValue: number
}

// ==================== Employee Service Types ====================

export type EmployeeStatus = 'ACTIVE' | 'ON_VACATION' | 'ON_SICK_LEAVE' | 'INACTIVE' | 'TERMINATED'

export type Department = 
  | 'MANAGEMENT' 
  | 'SALES' 
  | 'PRODUCTION' 
  | 'DELIVERY' 
  | 'FINANCE' 
  | 'HR'

export interface EmployeeDto {
  id: number
  fullName: string
  position: string
  department: Department
  email: string
  phone: string
  status: EmployeeStatus
  hireDate: string
  salary?: number
  avatarUrl?: string
  createdAt: string
  updatedAt: string
}

export interface CreateEmployeeRequest {
  fullName: string
  position: string
  department: Department
  email: string
  phone: string
  hireDate: string
  salary?: number
}

export interface UpdateEmployeeRequest {
  fullName?: string
  position?: string
  department?: Department
  email?: string
  phone?: string
  status?: EmployeeStatus
  salary?: number
}

export interface EmployeeStatisticsDto {
  totalEmployees: number
  activeEmployees: number
  onVacation: number
  onSickLeave: number
  byDepartment: Record<Department, number>
}

// ==================== Discount Service Types ====================

export type DiscountType = 'PERCENTAGE' | 'FIXED_AMOUNT'

export type DiscountStatus = 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'SCHEDULED' | 'PAUSED'

export interface DiscountDto {
  id: number
  name: string
  description?: string
  promoCode: string
  discountType: DiscountType
  discountValue: number
  minOrderAmount?: number
  maxDiscountAmount?: number
  startDate: string
  endDate: string
  status: DiscountStatus
  usageLimit?: number
  usageCount: number
  categoryId?: number
  categoryName?: string
  createdAt: string
  updatedAt: string
  createdBy?: string
}

export interface CreateDiscountRequest {
  name: string
  description?: string
  promoCode: string
  discountType: DiscountType
  discountValue: number
  minOrderAmount?: number
  maxDiscountAmount?: number
  startDate: string
  endDate: string
  usageLimit?: number
  categoryId?: number
  activateImmediately?: boolean
}

export interface UpdateDiscountRequest {
  name?: string
  description?: string
  discountType?: DiscountType
  discountValue?: number
  minOrderAmount?: number
  maxDiscountAmount?: number
  startDate?: string
  endDate?: string
  usageLimit?: number
  categoryId?: number
  categoryName?: string
}

export interface DiscountValidationResult {
  valid: boolean
  discount?: DiscountDto
  discountAmount?: number
  message?: string
}

// ==================== Freshness Calendar Types ====================

export type FreshnessStatus = 
  | 'FRESH'       // 0-2 дня (80-100% свежести)
  | 'GOOD'        // 3-4 дня (50-80% свежести)
  | 'FAIR'        // 5-6 дней (30-50% свежести)
  | 'POOR'        // 7-8 дней (10-30% свежести)
  | 'CRITICAL'    // 9+ дней (0-10% свежести)
  | 'EXPIRED'     // истек срок годности

export interface FreshnessCalendarDto {
  id?: number
  flowerId: number
  flowerName?: string
  batchNumber: string
  quantity: number
  deliveryDate: string
  expiryDate: string
  freshnessStatus: FreshnessStatus
  storageConditions?: string
  temperatureCelsius?: number
  humidityPercentage?: number
  discountPercentage?: number
  isSold?: boolean
  soldDate?: string
  notes?: string
  createdAt?: string
  updatedAt?: string
  
  // Computed fields
  freshnessPercentage?: number
  daysRemaining?: number
  daysFromDelivery?: number
  recommendedDiscount?: number
  location?: string
}

export interface FreshnessStatsDto {
  totalItems: number
  freshItems: number
  goodItems: number
  warningItems: number
  criticalItems: number
  expiredItems: number
  potentialLoss: number
  totalInventoryValue: number
  itemsExpiringSoon: number
  itemsRequiringDiscount: number
}

// ==================== POS Shift Types ====================
export interface ShiftDto {
  id: number
  status: 'OPEN' | 'CLOSED'
  openedAt: string
  closedAt: string | null
  cashierId: number
  cashierName: string
  totalSales: number
  totalOrders: number
  cashAmount: number
  cardAmount: number
  open?: boolean
  isOpen: boolean
}
