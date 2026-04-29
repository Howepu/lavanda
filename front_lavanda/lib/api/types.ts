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

export type ProductionTaskStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'READY'
  | 'COMPLETED'
  | 'CANCELLED'

export interface ProductionTaskDto {
  id: number
  orderId: number
  orderNumber: string
  orderStatus: OrderStatus
  taskStatus: ProductionTaskStatus
  customerName: string
  customerPhone?: string
  deliveryDate?: string
  totalAmount: number
  finalAmount: number
  notes?: string
  taskDescription?: string
  assignedFloristId?: number
  items: OrderItemDto[]
  reservedAt?: string
  startedAt?: string
  completedAt?: string
  createdAt: string
  updatedAt: string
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
  minStock?: number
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

export type BatchLifecycleStatus =
  | 'RECEIVED'
  | 'PARTIALLY_CONSUMED'
  | 'PARTIALLY_WRITTEN_OFF'
  | 'CONSUMED'
  | 'WRITTEN_OFF'
  | 'EXPIRED'

export interface FefoBatchAllocationDto {
  sequence: number
  freshnessId: number
  flowerId: number
  flowerName: string
  batchNumber: string
  availableQuantity: number
  allocatedQuantity: number
  remainingQuantityAfterAllocation: number
  deliveryDate: string
  expiryDate: string
  freshnessStatus: FreshnessStatus
  discountPercentage: number
}

export interface FefoAllocationPlanDto {
  productId: number
  productName: string
  requestedQuantity: number
  availableQuantity: number
  fulfilledQuantity: number
  shortageQuantity: number
  fullyAllocated: boolean
  operationType?: 'PLAN' | 'RESERVE' | 'CONSUME' | 'WRITE_OFF' | 'RELEASE'
  referenceType?: string
  referenceId?: number
  appliedAt?: string
  selectionPolicy: string
  batchAllocations: FefoBatchAllocationDto[]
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

export interface FefoConsumeRequestDto {
  quantity: number
  reason?: string
  referenceType?: string
  referenceId?: number
}

export type ProcurementOrderStatus = 'PLACED' | 'RECEIVED' | 'CANCELLED'

export type RestockPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM'

export type ProcurementItemType = 'FLORISTIC' | 'REGULAR'

export interface SupplierDto {
  id: number
  name: string
  contactPerson?: string
  phone?: string
  email?: string
  city?: string
  rating?: number
  notes?: string
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface ProcurementOrderItemDto {
  id: number
  productId: number
  productName: string
  articleNumber?: string
  quantityOrdered: number
  quantityReceived?: number
  unitPrice: number
  lineTotal: number
  batchNumber?: string
  deliveryDate?: string
  expiryDate?: string
  notes?: string
  productType?: ProcurementItemType
}

export interface ProcurementOrderDto {
  id: number
  orderNumber: string
  supplierId: number
  supplierName: string
  status: ProcurementOrderStatus
  orderDate: string
  expectedDeliveryDate?: string
  receivedAt?: string
  totalAmount: number
  notes?: string
  items: ProcurementOrderItemDto[]
  createdAt: string
  updatedAt: string
}

export interface ProcurementRestockPlanItemDto {
  productId: number
  productName: string
  articleNumber: string
  categoryName?: string
  currentQuantity: number
  minStock: number
  suggestedQuantity: number
  safetyBuffer: number
  estimatedCost: number
  priority: RestockPriority
  freshnessDays?: number
  productType?: ProcurementItemType
}

export interface ProcurementRestockPlanDto {
  items: ProcurementRestockPlanItemDto[]
  totalSuggestedQuantity: number
  estimatedBudget: number
  criticalCount: number
  totalItems: number
  generatedAt: string
}

export interface CreateProcurementOrderRequest {
  supplierId: number
  expectedDeliveryDate?: string
  notes?: string
  selectedProductIds?: number[]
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
  reservedQuantity?: number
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

export interface FreshnessTraceDto {
  id: number
  flowerId: number
  flowerName?: string
  batchNumber: string
  sourceReference?: string
  quantity: number
  receivedQuantity: number
  consumedQuantity: number
  writtenOffQuantity: number
  reservedQuantity: number
  availableQuantity: number
  freshnessStatus: FreshnessStatus
  lifecycleStatus: BatchLifecycleStatus
  deliveryDate?: string
  expiryDate?: string
  soldDate?: string
  closedAt?: string
  closureReason?: string
  qrCodeValue?: string
  barcodeValue?: string
  events: string[]
}

export interface FreshnessStatsDto {
  totalItems: number
  freshItems: number
  goodItems: number
  warningItems: number
  criticalItems: number
  receivedQuantity?: number
  consumedQuantity?: number
  writtenOffQuantity?: number
  expiredItems: number
  potentialLoss: number
  totalInventoryValue: number
  lifecycleStatus?: BatchLifecycleStatus
  itemsExpiringSoon: number
  itemsRequiringDiscount: number
}

// ==================== POS Shift Types ====================
export interface ShiftDto {
  closedAt?: string
  closureReason?: string
  id: number
  status: 'OPEN' | 'CLOSED'
  openedAt: string
  closedAt: string | null
  cashierId: number
  cashierName: string
  availableQuantity?: number
  totalSales: number
  totalOrders: number
  cashAmount: number
  cardAmount: number
  open?: boolean
  isOpen: boolean
}
