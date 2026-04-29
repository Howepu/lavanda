"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { AlertCircle, ArrowRight, CheckCircle, Clock, Download, Eye, Filter, Loader2, Package, Plus, RefreshCw, RotateCcw, Search, ShoppingCart, Truck, Wrench, XCircle } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useOrders, useOrderStatistics, useOrderMutations } from "@/hooks/use-orders"
import { useBouquetTemplates } from "@/hooks/use-bouquets"
import { useWebSocket } from "@/hooks/use-websocket"
import { getEmployees } from "@/lib/api/employees"
import { OrderDto, OrderStatus, CreateOrderRequest, CreateOrderItemRequest, EmployeeDto } from "@/lib/api/types"
import { useToast } from "@/hooks/use-toast"
import { ApiError, getAuthHeaders } from "@/lib/api/config"
import * as auditApi from "@/lib/api/audit"
import type { AuditLogDto } from "@/lib/api/audit"

// Маппинг статусов для отображения
const STATUS_LABELS: Record<OrderStatus, string> = {
  'NEW': 'Новый',
  'CONFIRMED': 'Подтвержден',
  'IN_PROGRESS': 'В работе',
  'READY': 'Готов',
  'OUT_FOR_DELIVERY': 'В доставке',
  'DELIVERED': 'Доставлен',
  'CANCELLED': 'Отменен',
  'RETURNED': 'Возвращен',
}

// Допустимые переходы статусов (из backend OrderServiceImpl)
const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  'NEW': ['CONFIRMED', 'CANCELLED'],
  'CONFIRMED': ['IN_PROGRESS', 'CANCELLED'],
  'IN_PROGRESS': ['READY', 'CANCELLED'],
  'READY': ['OUT_FOR_DELIVERY', 'DELIVERED', 'RETURNED'],
  'OUT_FOR_DELIVERY': ['DELIVERED', 'RETURNED'],
  'DELIVERED': [],
  'CANCELLED': [],
  'RETURNED': ['CANCELLED'],
}

const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'NEW',
  'CONFIRMED',
  'IN_PROGRESS',
  'READY',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
]

const NEEDS_ACTION_STATUSES: OrderStatus[] = ['NEW', 'CONFIRMED', 'IN_PROGRESS']
const DELIVERY_STATUSES: OrderStatus[] = ['READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'RETURNED']

const FILTERS_STORAGE_KEY = 'orders_page_filters_v1'

type QuickFilterKey = 'ALL' | 'NEEDS_ACTION' | 'DELIVERY' | 'TODAY'

const QUICK_FILTER_LABELS: Record<QuickFilterKey, string> = {
  ALL: 'Все',
  NEEDS_ACTION: 'Требуют обработки',
  DELIVERY: 'По доставке',
  TODAY: 'Сегодня',
}

const ORDERS_FALLBACK_POLL_MS = 25_000
const ORDERS_REALTIME_MIN_REFRESH_INTERVAL_MS = 3_000
const ORDERS_VIRTUALIZATION_THRESHOLD = 40
const ORDER_ROW_ESTIMATED_HEIGHT_PX = 76
const ORDER_TABLE_VIEWPORT_HEIGHT_PX = 560
const ORDER_TABLE_VIRTUAL_OVERSCAN = 6

function normalizeDate(dateValue: string) {
  return new Date(dateValue).toISOString().split('T')[0]
}

function getApiErrorMessage(error: Error | null | undefined) {
  if (!error) {
    return null
  }

  const fallback = 'Не удалось выполнить запрос к серверу.'
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Сессия истекла. Требуется повторный вход.'
    }
    if (error.status >= 500) {
      return 'Сервис временно недоступен. Попробуйте повторить позже.'
    }
  }

  const rawMessage = error.message?.trim()
  if (!rawMessage) {
    return fallback
  }

  if (rawMessage.startsWith('{') || rawMessage.startsWith('[')) {
    try {
      const parsed = JSON.parse(rawMessage)
      if (typeof parsed?.message === 'string') {
        return parsed.message
      }
      if (typeof parsed?.error === 'string') {
        return parsed.error
      }
    } catch {
      return fallback
    }
  }

  return rawMessage
}

// Fallback mock data when API is not available
const MOCK_ORDERS: OrderDto[] = [
  {
    id: 1,
    orderNumber: "ORD-001",
    customerName: "Анна Петрова",
    customerPhone: "+7 (999) 123-45-67",
    items: [{ id: 1, productId: 1, productName: "Букет роз 'Классик', Упаковка премиум", quantity: 1, unitPrice: 2950, totalPrice: 2950 }],
    totalAmount: 2950,
    finalAmount: 2950,
    status: "NEW",
    createdAt: "2024-01-15T14:30:00",
    updatedAt: "2024-01-15T14:30:00",
    deliveryDate: "2024-01-16T16:00:00",
  },
  {
    id: 2,
    orderNumber: "ORD-002",
    customerName: "Михаил Сидоров",
    customerPhone: "+7 (999) 234-56-78",
    items: [{ id: 2, productId: 2, productName: "Композиция 'Весенняя'", quantity: 1, unitPrice: 3200, totalPrice: 3200 }],
    totalAmount: 3200,
    finalAmount: 3200,
    status: "IN_PROGRESS",
    createdAt: "2024-01-15T12:15:00",
    updatedAt: "2024-01-15T12:15:00",
    deliveryDate: "2024-01-15T18:00:00",
  },
  {
    id: 3,
    orderNumber: "ORD-003",
    customerName: "Елена Козлова",
    customerPhone: "+7 (999) 345-67-89",
    items: [{ id: 3, productId: 3, productName: "Букет роз красных (25 шт), Лента атласная", quantity: 1, unitPrice: 3085, totalPrice: 3085 }],
    totalAmount: 3085,
    finalAmount: 3085,
    status: "READY",
    createdAt: "2024-01-15T10:45:00",
    updatedAt: "2024-01-15T10:45:00",
    deliveryDate: "2024-01-15T15:30:00",
  },
  {
    id: 4,
    orderNumber: "ORD-004",
    customerName: "Дмитрий Волков",
    customerPhone: "+7 (999) 456-78-90",
    items: [{ id: 4, productId: 4, productName: "Композиция 'Романтик'", quantity: 1, unitPrice: 4500, totalPrice: 4500 }],
    totalAmount: 4500,
    finalAmount: 4500,
    status: "DELIVERED",
    createdAt: "2024-01-14T16:20:00",
    updatedAt: "2024-01-14T16:20:00",
    deliveryDate: "2024-01-15T12:00:00",
  },
  {
    id: 5,
    orderNumber: "ORD-005",
    customerName: "Ольга Морозова",
    customerPhone: "+7 (999) 567-89-01",
    items: [{ id: 5, productId: 5, productName: "Букет тюльпанов", quantity: 1, unitPrice: 1800, totalPrice: 1800 }],
    totalAmount: 1800,
    finalAmount: 1800,
    status: "CANCELLED",
    createdAt: "2024-01-14T09:30:00",
    updatedAt: "2024-01-14T09:30:00",
    deliveryDate: "2024-01-15T14:00:00",
  },
]

export default function OrdersPage() {
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<OrderDto | null>(null)
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [searchInput, setSearchInput] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [quickFilter, setQuickFilter] = useState<QuickFilterKey>('ALL')
  const [filterStatus, setFilterStatus] = useState<OrderStatus | "all">("all")
  const [filterDateFrom, setFilterDateFrom] = useState("")
  const [filterDateTo, setFilterDateTo] = useState("")
  const [orderAuditLogs, setOrderAuditLogs] = useState<AuditLogDto[]>([])
  const [orderAuditLoading, setOrderAuditLoading] = useState(false)
  const [orderAuditError, setOrderAuditError] = useState<string | null>(null)
  
  // Form state for new order
  const [newOrderData, setNewOrderData] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    deliveryAddress: "",
    deliveryDate: "",
    notes: "",
  })

  // Order items state
  const [orderItems, setOrderItems] = useState<CreateOrderItemRequest[]>([])

  const { toast } = useToast()
  const {
    data: ordersData,
    loading: ordersLoading,
    error: ordersError,
    refetch: refetchOrders,
    prefetch,
  } = useOrders({ page, size: pageSize })
  const {
    data: stats,
    loading: statsLoading,
    error: statsError,
    refetch: refetchStats,
  } = useOrderStatistics()
  const {
    createOrder,
    updateOrderStatus,
    cancelOrder,
    assignFlorist,
    loading: mutationLoading,
    error: mutationError,
  } = useOrderMutations()
  const { data: availableProductsData } = useBouquetTemplates({ size: 100 })
  const {
    connected: ordersRealtimeConnected,
    notifications: orderRealtimeNotifications,
  } = useWebSocket({ topics: ['/topic/orders'], maxNotifications: 10 })
  const availableProducts = availableProductsData?.content || []
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [statusChanging, setStatusChanging] = useState(false)
  const [desktopTableScrollTop, setDesktopTableScrollTop] = useState(0)
  const [florists, setFlorists] = useState<EmployeeDto[]>([])
  const [loadingFlorists, setLoadingFlorists] = useState(false)
  const [selectedFloristId, setSelectedFloristId] = useState<string>("")
  const lastRealtimeNotificationIdRef = useRef<string | null>(null)
  const lastRealtimeSyncAtRef = useRef(0)

  // Use API data if available, otherwise fallback to mock data
  const useMockData = !!ordersError
  const orders = useMockData ? MOCK_ORDERS : (ordersData?.content || [])

  const refetchOrdersAndStats = useCallback(() => {
    void refetchOrders()
    void refetchStats()
  }, [refetchOrders, refetchStats])

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case "NEW":
        return "bg-blue-100 text-blue-800"
      case "CONFIRMED":
        return "bg-indigo-100 text-indigo-800"
      case "IN_PROGRESS":
        return "bg-yellow-100 text-yellow-800"
      case "READY":
        return "bg-green-100 text-green-800"
      case "OUT_FOR_DELIVERY":
        return "bg-orange-100 text-orange-800"
      case "DELIVERED":
        return "bg-emerald-100 text-emerald-800"
      case "CANCELLED":
        return "bg-red-100 text-red-800"
      case "RETURNED":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusIcon = (status: OrderStatus) => {
    switch (status) {
      case "NEW":
        return <ShoppingCart className="w-4 h-4" />
      case "CONFIRMED":
        return <CheckCircle className="w-4 h-4" />
      case "IN_PROGRESS":
        return <Clock className="w-4 h-4" />
      case "READY":
        return <Package className="w-4 h-4" />
      case "OUT_FOR_DELIVERY":
        return <Truck className="w-4 h-4" />
      case "DELIVERED":
        return <CheckCircle className="w-4 h-4" />
      case "CANCELLED":
        return <XCircle className="w-4 h-4" />
      case "RETURNED":
        return <RotateCcw className="w-4 h-4" />
      default:
        return <ShoppingCart className="w-4 h-4" />
    }
  }

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    try {
      const raw = window.localStorage.getItem(FILTERS_STORAGE_KEY)
      if (!raw) {
        return
      }

      const parsed = JSON.parse(raw) as {
        searchQuery?: string
        filterStatus?: OrderStatus | 'all'
        filterDateFrom?: string
        filterDateTo?: string
        quickFilter?: QuickFilterKey
        pageSize?: number
      }

      setSearchInput(parsed.searchQuery ?? '')
      setSearchQuery(parsed.searchQuery ?? '')
      setFilterStatus(parsed.filterStatus ?? 'all')
      setFilterDateFrom(parsed.filterDateFrom ?? '')
      setFilterDateTo(parsed.filterDateTo ?? '')
      setQuickFilter(parsed.quickFilter ?? 'ALL')
      if (parsed.pageSize && [20, 50, 100].includes(parsed.pageSize)) {
        setPageSize(parsed.pageSize)
      }
    } catch {
      window.localStorage.removeItem(FILTERS_STORAGE_KEY)
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    window.localStorage.setItem(
      FILTERS_STORAGE_KEY,
      JSON.stringify({
        searchQuery,
        filterStatus,
        filterDateFrom,
        filterDateTo,
        quickFilter,
        pageSize,
      }),
    )
  }, [searchQuery, filterStatus, filterDateFrom, filterDateTo, quickFilter, pageSize])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim())
      setPage(0)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    if (useMockData || !ordersData) {
      return
    }

    if (!ordersData.last) {
      prefetch({ page: page + 1, size: pageSize })
    }

    if (!ordersData.first && page > 0) {
      prefetch({ page: page - 1, size: pageSize })
    }
  }, [ordersData, page, pageSize, prefetch, useMockData])

  useEffect(() => {
    const latestNotification = orderRealtimeNotifications[0]
    if (!ordersRealtimeConnected || !latestNotification || useMockData) {
      return
    }

    if (latestNotification.entityType && latestNotification.entityType !== 'ORDER') {
      return
    }

    if (lastRealtimeNotificationIdRef.current === latestNotification.id) {
      return
    }

    const now = Date.now()
    if (now - lastRealtimeSyncAtRef.current < ORDERS_REALTIME_MIN_REFRESH_INTERVAL_MS) {
      lastRealtimeNotificationIdRef.current = latestNotification.id
      return
    }

    lastRealtimeNotificationIdRef.current = latestNotification.id
    lastRealtimeSyncAtRef.current = now
    refetchOrdersAndStats()
  }, [orderRealtimeNotifications, ordersRealtimeConnected, refetchOrdersAndStats, useMockData])

  useEffect(() => {
    if (ordersRealtimeConnected || useMockData) {
      return
    }

    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return
      }
      refetchOrdersAndStats()
    }, ORDERS_FALLBACK_POLL_MS)

    return () => {
      window.clearInterval(timer)
    }
  }, [ordersRealtimeConnected, refetchOrdersAndStats, useMockData])

  useEffect(() => {
    if (!isDetailOpen || !selectedOrder) {
      setOrderAuditLogs([])
      setOrderAuditError(null)
      setOrderAuditLoading(false)
      return
    }

    let active = true
    const loadAudit = async () => {
      try {
        setOrderAuditLoading(true)
        setOrderAuditError(null)
        const auditPage = await auditApi.getAuditLogs({ entityType: 'ORDER', page: 0, size: 100 })
        if (!active) {
          return
        }

        const candidates = [String(selectedOrder.id), selectedOrder.orderNumber]
        const logs = auditPage.content
          .filter((log) => candidates.some((candidate) => log.entityId === candidate))
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

        setOrderAuditLogs(logs)
      } catch (error) {
        if (!active) {
          return
        }
        setOrderAuditError(getApiErrorMessage(error as Error) ?? 'Не удалось загрузить историю изменений.')
      } finally {
        if (active) {
          setOrderAuditLoading(false)
        }
      }
    }

    loadAudit()
    return () => {
      active = false
    }
  }, [isDetailOpen, selectedOrder])

  const resetFilters = () => {
    setSearchInput('')
    setSearchQuery('')
    setQuickFilter('ALL')
    setFilterStatus('all')
    setFilterDateFrom('')
    setFilterDateTo('')
    setPage(0)
  }

  const applyQuickFilter = (filter: QuickFilterKey) => {
    setQuickFilter(filter)
    setPage(0)

    if (filter === 'TODAY') {
      const today = new Date().toISOString().split('T')[0]
      setFilterDateFrom(today)
      setFilterDateTo(today)
      return
    }

    setFilterDateFrom('')
    setFilterDateTo('')
  }

  const handleNewOrder = () => {
    setOrderItems([])
    setNewOrderData({
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      deliveryAddress: "",
      deliveryDate: "",
      notes: "",
    })
    setIsNewOrderOpen(true)
  }

  const handleFilter = () => {
    setIsFilterOpen(true)
  }

  const loadFlorists = async () => {
    try {
      setLoadingFlorists(true)
      const response = await getEmployees({ status: 'ACTIVE' })
      const floristList = response.content?.filter((e: EmployeeDto) =>
        e.position?.toLowerCase().includes('флорист') ||
        e.position?.toLowerCase().includes('florist') ||
        e.department === 'PRODUCTION'
      ) || []
      setFlorists(floristList)
    } catch {
      setFlorists([])
    } finally {
      setLoadingFlorists(false)
    }
  }

  const handleViewOrder = (order: OrderDto) => {
    setSelectedOrder(order)
    setSelectedFloristId(order.assignedFloristId ? String(order.assignedFloristId) : "")
    setIsDetailOpen(true)
    loadFlorists()
  }

  const handleStatusChange = async (orderId: number, newStatus: OrderStatus) => {
    setStatusChanging(true)
    try {
      const result = await updateOrderStatus(orderId, { newStatus })
      if (result) {
        toast({
          title: "Статус обновлён",
          description: `Заказ переведён в статус "${STATUS_LABELS[newStatus]}"`,
        })
        // Update selectedOrder in place to reflect change immediately
        setSelectedOrder(prev => prev ? { ...prev, status: newStatus } : null)
        refetchOrdersAndStats()
      } else {
        toast({
          title: "Ошибка",
          description: "Не удалось обновить статус заказа",
          variant: "destructive",
        })
      }
    } catch {
      toast({
        title: "Ошибка",
        description: "Не удалось обновить статус заказа",
        variant: "destructive",
      })
    } finally {
      setStatusChanging(false)
    }
  }

  const handleCancelOrder = async (orderId: number) => {
    setStatusChanging(true)
    try {
      const result = await cancelOrder(orderId, "Отменено оператором")
      if (result) {
        toast({ title: "Заказ отменён" })
        setSelectedOrder(prev => prev ? { ...prev, status: 'CANCELLED' as OrderStatus } : null)
        refetchOrdersAndStats()
      } else {
        toast({ title: "Ошибка", description: "Не удалось отменить заказ", variant: "destructive" })
      }
    } catch {
      toast({ title: "Ошибка", description: "Не удалось отменить заказ", variant: "destructive" })
    } finally {
      setStatusChanging(false)
    }
  }

  const handleAssignFlorist = async () => {
    if (!selectedOrder || !selectedFloristId) return
    try {
      const result = await assignFlorist(selectedOrder.id, parseInt(selectedFloristId))
      if (result) {
        toast({ title: "Флорист назначен", description: `Заказ назначен на флориста` })
        setSelectedOrder(prev => prev ? { ...prev, assignedFloristId: parseInt(selectedFloristId), assignedFloristName: result.assignedFloristName } : null)
        refetchOrdersAndStats()
      } else {
        toast({ title: "Ошибка", description: "Не удалось назначить флориста", variant: "destructive" })
      }
    } catch {
      toast({ title: "Ошибка", description: "Не удалось назначить флориста", variant: "destructive" })
    }
  }

  const handleExport = async () => {
    try {
      const now = new Date()
      const startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split("T")[0]
      const endDate = now.toISOString().split("T")[0]

      const response = await fetch(`/api/reports/orders/excel?startDate=${startDate}&endDate=${endDate}`, { headers: getAuthHeaders() })
      if (!response.ok) throw new Error("Ошибка")

      const blob = await response.blob()
      const a = document.createElement("a")
      a.href = URL.createObjectURL(blob)
      a.download = `orders_${startDate}_${endDate}.xlsx`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(a.href)

      toast({ title: "Экспорт завершён", description: "Файл Excel загружен" })
    } catch (e) {
      toast({ title: "Ошибка экспорта", description: "Не удалось сгенерировать Excel", variant: "destructive" })
    }
  }

  const handleCreateOrder = async () => {
    if (orderItems.length === 0) {
      toast({ title: "Ошибка", description: "Добавьте хотя бы один товар в заказ", variant: "destructive" })
      return
    }

    // Fix deliveryDate: append :00 seconds if needed for LocalDateTime format
    let deliveryDate = newOrderData.deliveryDate || undefined
    if (deliveryDate && deliveryDate.length === 16) {
      deliveryDate = deliveryDate + ":00"
    }

    // Sanitize phone: remove spaces, parentheses, dashes — backend expects +79991234567 format
    const sanitizedPhone = newOrderData.customerPhone.replace(/[\s\-\(\)]/g, "")

    const orderRequest: CreateOrderRequest = {
      customerName: newOrderData.customerName,
      customerPhone: sanitizedPhone,
      customerEmail: newOrderData.customerEmail || undefined,
      deliveryAddress: newOrderData.deliveryAddress || undefined,
      deliveryDate,
      notes: newOrderData.notes || undefined,
      items: orderItems,
    }

    const result = await createOrder(orderRequest)
    if (result) {
      toast({
        title: "Заказ создан",
        description: `Заказ #${result.orderNumber} успешно создан`,
      })
      setIsNewOrderOpen(false)
      setNewOrderData({
        customerName: "",
        customerPhone: "",
        customerEmail: "",
        deliveryAddress: "",
        deliveryDate: "",
        notes: "",
      })
      setOrderItems([])
      refetchOrdersAndStats()
    } else {
      toast({
        title: "Ошибка",
        description: "Не удалось создать заказ. Проверьте подключение к серверу.",
        variant: "destructive",
      })
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: 0,
    }).format(amount)
  }

  const mockStats = {
    byStatus: ORDER_STATUS_SEQUENCE.reduce<Record<OrderStatus, number>>((acc, status) => {
      acc[status] = MOCK_ORDERS.filter((order) => order.status === status).length
      return acc
    }, {} as Record<OrderStatus, number>),
    totalRevenue: MOCK_ORDERS.reduce((sum, order) => sum + order.finalAmount, 0),
  }

  const getStatusCount = (statuses: OrderStatus[]) => {
    if (!useMockData && stats?.ordersByStatus) {
      return statuses.reduce((sum, status) => sum + (stats.ordersByStatus[status] ?? 0), 0)
    }

    return statuses.reduce((sum, status) => sum + (mockStats.byStatus[status] ?? 0), 0)
  }

  const statusCenterCounts = useMemo(() => {
    return ORDER_STATUS_SEQUENCE.reduce<Record<OrderStatus, number>>((acc, status) => {
      acc[status] = orders.filter((order) => order.status === status).length
      return acc
    }, {} as Record<OrderStatus, number>)
  }, [orders])

  const filteredOrders = useMemo(() => {
    const normalizedQuery = searchQuery.toLowerCase()
    const today = new Date().toISOString().split('T')[0]

    return orders.filter((order) => {
      if (
        normalizedQuery &&
        !order.orderNumber.toLowerCase().includes(normalizedQuery) &&
        !order.customerName.toLowerCase().includes(normalizedQuery)
      ) {
        return false
      }

      if (quickFilter === 'NEEDS_ACTION' && !NEEDS_ACTION_STATUSES.includes(order.status)) {
        return false
      }
      if (quickFilter === 'DELIVERY' && !DELIVERY_STATUSES.includes(order.status)) {
        return false
      }
      if (quickFilter === 'TODAY' && normalizeDate(order.createdAt) !== today) {
        return false
      }

      if (filterStatus !== 'all' && order.status !== filterStatus) {
        return false
      }

      const orderDate = normalizeDate(order.createdAt)
      if (filterDateFrom && orderDate < filterDateFrom) {
        return false
      }
      if (filterDateTo && orderDate > filterDateTo) {
        return false
      }

      return true
    })
  }, [orders, searchQuery, quickFilter, filterStatus, filterDateFrom, filterDateTo])

  useEffect(() => {
    setDesktopTableScrollTop(0)
  }, [page, pageSize, searchQuery, quickFilter, filterStatus, filterDateFrom, filterDateTo])

  const isDesktopVirtualized = filteredOrders.length >= ORDERS_VIRTUALIZATION_THRESHOLD
  const desktopVirtualRange = useMemo(() => {
    if (!isDesktopVirtualized) {
      return { start: 0, end: filteredOrders.length }
    }

    const start = Math.max(
      0,
      Math.floor(desktopTableScrollTop / ORDER_ROW_ESTIMATED_HEIGHT_PX) - ORDER_TABLE_VIRTUAL_OVERSCAN,
    )
    const viewportItems = Math.ceil(ORDER_TABLE_VIEWPORT_HEIGHT_PX / ORDER_ROW_ESTIMATED_HEIGHT_PX)
    const end = Math.min(
      filteredOrders.length,
      start + viewportItems + ORDER_TABLE_VIRTUAL_OVERSCAN * 2,
    )

    return { start, end }
  }, [desktopTableScrollTop, filteredOrders.length, isDesktopVirtualized])

  const desktopVisibleOrders = useMemo(() => {
    if (!isDesktopVirtualized) {
      return filteredOrders
    }
    return filteredOrders.slice(desktopVirtualRange.start, desktopVirtualRange.end)
  }, [desktopVirtualRange.end, desktopVirtualRange.start, filteredOrders, isDesktopVirtualized])

  const desktopVirtualTopSpacerHeight = isDesktopVirtualized
    ? desktopVirtualRange.start * ORDER_ROW_ESTIMATED_HEIGHT_PX
    : 0
  const desktopVirtualBottomSpacerHeight = isDesktopVirtualized
    ? Math.max(0, (filteredOrders.length - desktopVirtualRange.end) * ORDER_ROW_ESTIMATED_HEIGHT_PX)
    : 0

  const hasAnyFilters = Boolean(
    searchQuery || quickFilter !== 'ALL' || filterStatus !== 'all' || filterDateFrom || filterDateTo,
  )
  const activeApiError = mutationError ?? ordersError ?? statsError
  const apiErrorMessage = getApiErrorMessage(activeApiError)
  const shouldSuggestReLogin = activeApiError instanceof ApiError && activeApiError.status === 401

  const newOrdersCount = getStatusCount(NEEDS_ACTION_STATUSES)
  const inProgressCount = getStatusCount(['IN_PROGRESS'])
  const readyForDeliveryCount = getStatusCount(['READY'])
  const totalRevenue = useMockData ? mockStats.totalRevenue : (stats?.totalRevenue ?? 0)
  const totalOrders = useMockData ? orders.length : (stats?.totalOrders ?? orders.length)

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER", "CASHIER", "FLORIST"]}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 overflow-x-hidden px-4 py-4 space-y-4 sm:px-6 sm:py-6 sm:space-y-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="text-2xl font-bold text-balance sm:text-3xl">Управление заказами</h1>
                <p className="text-sm text-muted-foreground sm:text-base">
                  Обработка заказов от получения до доставки
                  {useMockData && <span className="text-yellow-600 ml-2">(демо-данные)</span>}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <div className="flex items-center justify-center gap-2 rounded-md border px-2.5 py-2 text-xs text-muted-foreground">
                  <span className={`h-2 w-2 rounded-full ${ordersRealtimeConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  {ordersRealtimeConnected ? 'Live updates' : 'Polling 25s'}
                </div>
                <Button variant="outline" onClick={refetchOrdersAndStats} className="w-full sm:w-auto">
                  <RefreshCw className={`w-4 h-4 mr-2 ${ordersLoading ? 'animate-spin' : ''}`} />
                  Обновить
                </Button>
                <Button variant="outline" onClick={handleExport} className="w-full sm:w-auto">
                  <Download className="w-4 h-4 mr-2" />
                  Экспорт Excel
                </Button>
                <Button className="bg-primary hover:bg-primary/90 w-full sm:w-auto" onClick={handleNewOrder}>
                  <Plus className="w-4 h-4 mr-2" />
                  Новый заказ
                </Button>
              </div>
            </div>

            {apiErrorMessage && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Проблема с API</AlertTitle>
                <AlertDescription>
                  <p>{apiErrorMessage}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={refetchOrdersAndStats}>
                      <RefreshCw className="mr-2 h-3.5 w-3.5" />
                      Повторить
                    </Button>
                    <Button variant="outline" size="sm" onClick={resetFilters}>
                      Сбросить фильтры
                    </Button>
                    {shouldSuggestReLogin && (
                      <Button size="sm" onClick={() => { window.location.href = '/login' }}>
                        Войти заново
                      </Button>
                    )}
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Статистика заказов */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Новые заказы</CardTitle>
                  <ShoppingCart className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  {statsLoading && !useMockData ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                    <>
                      <div className="text-2xl font-bold text-blue-600">{newOrdersCount}</div>
                      <p className="text-xs text-muted-foreground">Требуют обработки</p>
                    </>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">В работе</CardTitle>
                  <Clock className="h-4 w-4 text-yellow-500" />
                </CardHeader>
                <CardContent>
                  {statsLoading && !useMockData ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                    <>
                      <div className="text-2xl font-bold text-yellow-600">{inProgressCount}</div>
                      <p className="text-xs text-muted-foreground">В процессе выполнения</p>
                    </>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Готовы к доставке</CardTitle>
                  <CheckCircle className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  {statsLoading && !useMockData ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                    <>
                      <div className="text-2xl font-bold text-green-600">{readyForDeliveryCount}</div>
                      <p className="text-xs text-muted-foreground">Ожидают курьера</p>
                    </>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Общая выручка</CardTitle>
                  <CheckCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {statsLoading && !useMockData ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                    <>
                      <div className="text-2xl font-bold">{formatCurrency(totalRevenue)}</div>
                      <p className="text-xs text-muted-foreground">Всего заказов: {totalOrders}</p>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-4 w-4" />
                  Центр статусов заказа и доставки
                </CardTitle>
                <CardDescription>
                  Единая лента статусов для быстрого контроля и фильтрации текущего списка.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {ORDER_STATUS_SEQUENCE.map((status) => (
                    <Button
                      key={status}
                      type="button"
                      size="sm"
                      variant={filterStatus === status ? 'default' : 'outline'}
                      className="gap-2"
                      onClick={() => {
                        setFilterStatus((prev) => prev === status ? 'all' : status)
                        setPage(0)
                      }}
                    >
                      {getStatusIcon(status)}
                      {STATUS_LABELS[status]}
                      <Badge variant="secondary" className="ml-1">{statusCenterCounts[status] ?? 0}</Badge>
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Последовательность: Новый → Подтвержден → В работе → Готов → В доставке → Доставлен.
                </p>
              </CardContent>
            </Card>

            {/* Список заказов */}
            <Card>
              <CardHeader>
                <CardTitle>Список заказов</CardTitle>
                <CardDescription>Управление заказами, фильтрами и статусами</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-4 flex flex-wrap gap-2">
                  {(Object.keys(QUICK_FILTER_LABELS) as QuickFilterKey[]).map((filter) => (
                    <Button
                      key={filter}
                      variant={quickFilter === filter ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => applyQuickFilter(filter)}
                    >
                      {QUICK_FILTER_LABELS[filter]}
                    </Button>
                  ))}
                </div>

                <div className="mb-6 flex flex-col gap-3 lg:flex-row">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Поиск по номеру заказа или клиенту..."
                      className="pl-10"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Select
                      value={String(pageSize)}
                      onValueChange={(value) => {
                        setPageSize(Number(value))
                        setPage(0)
                      }}
                    >
                      <SelectTrigger className="w-full sm:w-[130px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="20">20 / стр.</SelectItem>
                        <SelectItem value="50">50 / стр.</SelectItem>
                        <SelectItem value="100">100 / стр.</SelectItem>
                      </SelectContent>
                    </Select>

                    <Button variant="outline" onClick={handleFilter} className="w-full lg:w-auto">
                      <Filter className="mr-2 h-4 w-4" />
                      Фильтры
                    </Button>
                    <Button variant="ghost" onClick={resetFilters} className="w-full lg:w-auto">
                      Сброс
                    </Button>
                  </div>
                </div>

                {/* Loading State */}
                {ordersLoading && !useMockData && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <span className="ml-2">Загрузка заказов...</span>
                  </div>
                )}

                {/* Empty State */}
                {!ordersLoading && filteredOrders.length === 0 && (
                  <div className="rounded-md border border-dashed py-10 text-center">
                    <Wrench className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                    <p className="font-medium">Заказы не найдены</p>
                    <p className="text-sm text-muted-foreground">
                      {hasAnyFilters
                        ? 'Сбросьте часть фильтров или измените поисковый запрос.'
                        : 'Пока нет заказов для отображения на этой странице.'}
                    </p>
                    {hasAnyFilters && (
                      <Button className="mt-3" variant="outline" onClick={resetFilters}>
                        Очистить фильтры
                      </Button>
                    )}
                  </div>
                )}

                {/* Orders Table */}
                {(!ordersLoading || useMockData) && filteredOrders.length > 0 && (
                  <>
                    <div className="space-y-3 md:hidden">
                      {filteredOrders.map((order) => (
                        <Card key={order.id} className="overflow-hidden">
                          <CardContent className="space-y-3 p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="font-semibold">#{order.orderNumber}</div>
                                <div className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</div>
                              </div>
                              <Badge className={`${getStatusColor(order.status)} flex w-fit items-center gap-1 text-xs`}>
                                {getStatusIcon(order.status)}
                                {STATUS_LABELS[order.status]}
                              </Badge>
                            </div>

                            <div className="grid gap-2 text-sm">
                              <div className="flex items-start justify-between gap-3">
                                <span className="text-muted-foreground">Клиент</span>
                                <span className="text-right font-medium">{order.customerName}</span>
                              </div>
                              <div className="flex items-start justify-between gap-3">
                                <span className="text-muted-foreground">Телефон</span>
                                <span className="text-right">{order.customerPhone}</span>
                              </div>
                              <div className="flex items-start justify-between gap-3">
                                <span className="text-muted-foreground">Товары</span>
                                <span className="max-w-[60%] line-clamp-2 text-right text-sm">
                                  {order.items?.map((item) => item.productName).join(', ') || 'Нет товаров'}
                                </span>
                              </div>
                              <div className="flex items-start justify-between gap-3">
                                <span className="text-muted-foreground">Сумма</span>
                                <span className="font-medium">{formatCurrency(order.finalAmount)}</span>
                              </div>
                              <div className="flex items-start justify-between gap-3">
                                <span className="text-muted-foreground">Доставка</span>
                                <span className="text-right">{order.deliveryDate ? formatDate(order.deliveryDate) : 'Не указано'}</span>
                              </div>
                            </div>

                            <Button variant="outline" size="sm" className="w-full" onClick={() => handleViewOrder(order)}>
                              <Eye className="mr-2 h-4 w-4" />
                              Просмотр
                            </Button>
                          </CardContent>
                        </Card>
                      ))}
                    </div>

                    {isDesktopVirtualized && (
                      <p className="hidden text-xs text-muted-foreground md:block">
                        Виртуализированный режим активен для больших списков ({filteredOrders.length} заказов).
                      </p>
                    )}

                    <div className="hidden rounded-md border md:block">
                      <div
                        className={`overflow-x-auto ${isDesktopVirtualized ? 'max-h-[560px] overflow-y-auto' : ''}`}
                        onScroll={
                          isDesktopVirtualized
                            ? (event) => setDesktopTableScrollTop(event.currentTarget.scrollTop)
                            : undefined
                        }
                      >
                        <table className="w-full">
                          <thead>
                            <tr className="border-b bg-muted/50">
                              <th className="h-12 px-4 text-left align-middle font-medium">Заказ</th>
                              <th className="h-12 px-4 text-left align-middle font-medium">Клиент</th>
                              <th className="h-12 px-4 text-left align-middle font-medium">Товары</th>
                              <th className="h-12 px-4 text-left align-middle font-medium">Сумма</th>
                              <th className="h-12 px-4 text-left align-middle font-medium">Статус</th>
                              <th className="h-12 px-4 text-left align-middle font-medium">Доставка</th>
                              <th className="h-12 px-4 text-left align-middle font-medium">Действия</th>
                            </tr>
                          </thead>
                          <tbody>
                            {desktopVirtualTopSpacerHeight > 0 && (
                              <tr aria-hidden>
                                <td colSpan={7} className="p-0" style={{ height: `${desktopVirtualTopSpacerHeight}px` }} />
                              </tr>
                            )}
                            {desktopVisibleOrders.map((order) => (
                              <tr key={order.id} className="border-b hover:bg-muted/50">
                                <td className="p-4">
                                  <div>
                                    <div className="font-medium">#{order.orderNumber}</div>
                                    <div className="text-sm text-muted-foreground">{formatDate(order.createdAt)}</div>
                                  </div>
                                </td>
                                <td className="p-4">
                                  <div>
                                    <div className="font-medium">{order.customerName}</div>
                                    <div className="text-sm text-muted-foreground">{order.customerPhone}</div>
                                  </div>
                                </td>
                                <td className="max-w-xs p-4">
                                  <div className="truncate text-sm">
                                    {order.items?.map((item) => item.productName).join(', ') || 'Нет товаров'}
                                  </div>
                                </td>
                                <td className="p-4 font-medium">{formatCurrency(order.finalAmount)}</td>
                                <td className="p-4">
                                  <Badge className={`${getStatusColor(order.status)} flex w-fit items-center gap-1`}>
                                    {getStatusIcon(order.status)}
                                    {STATUS_LABELS[order.status]}
                                  </Badge>
                                </td>
                                <td className="p-4 text-sm text-muted-foreground">
                                  {order.deliveryDate ? formatDate(order.deliveryDate) : 'Не указано'}
                                </td>
                                <td className="p-4">
                                  <div className="flex gap-2">
                                    <Button variant="ghost" size="sm" onClick={() => handleViewOrder(order)}>
                                      <Eye className="mr-1 h-4 w-4" />
                                      Просмотр
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                            {desktopVirtualBottomSpacerHeight > 0 && (
                              <tr aria-hidden>
                                <td colSpan={7} className="p-0" style={{ height: `${desktopVirtualBottomSpacerHeight}px` }} />
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Pagination */}
                    {ordersData && ordersData.totalPages > 1 && (
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={ordersData.first}
                          onClick={() => setPage((p) => Math.max(0, p - 1))}
                        >
                          Назад
                        </Button>
                        <span className="text-sm text-muted-foreground">
                          Страница {ordersData.number + 1} из {ordersData.totalPages} · {ordersData.totalElements} заказов
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={ordersData.last}
                          onClick={() => setPage((p) => p + 1)}
                        >
                          Далее
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </main>
        </div>
      </div>

      {/* Modal: Create Order */}
      <Dialog open={isNewOrderOpen} onOpenChange={setIsNewOrderOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Создать новый заказ</DialogTitle>
            <DialogDescription>Заполните информацию о новом заказе</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="customer">Имя клиента *</Label>
                <Input 
                  id="customer" 
                  placeholder="Введите имя"
                  value={newOrderData.customerName}
                  onChange={(e) => setNewOrderData(prev => ({ ...prev, customerName: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Телефон *</Label>
                <Input 
                  id="phone" 
                  placeholder="+7 (999) 123-45-67"
                  value={newOrderData.customerPhone}
                  onChange={(e) => setNewOrderData(prev => ({ ...prev, customerPhone: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input 
                  id="email" 
                  type="email"
                  placeholder="email@example.com"
                  value={newOrderData.customerEmail}
                  onChange={(e) => setNewOrderData(prev => ({ ...prev, customerEmail: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="delivery">Дата и время доставки</Label>
                <Input 
                  id="delivery" 
                  type="datetime-local"
                  value={newOrderData.deliveryDate}
                  onChange={(e) => setNewOrderData(prev => ({ ...prev, deliveryDate: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Адрес доставки</Label>
              <Textarea 
                id="address" 
                placeholder="Введите адрес доставки..."
                value={newOrderData.deliveryAddress}
                onChange={(e) => setNewOrderData(prev => ({ ...prev, deliveryAddress: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Примечания</Label>
              <Textarea 
                id="notes" 
                placeholder="Дополнительная информация о заказе..."
                value={newOrderData.notes}
                onChange={(e) => setNewOrderData(prev => ({ ...prev, notes: e.target.value }))}
              />
            </div>

            {/* Order Items Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Товары в заказе *</Label>
              </div>
              
              {/* Add product selector */}
              <div className="flex flex-col gap-2 sm:flex-row">
                <Select onValueChange={(value) => {
                  const product = availableProducts.find(p => p.id === Number(value))
                  if (product) {
                    const existingIdx = orderItems.findIndex(item => item.productId === product.id)
                    if (existingIdx >= 0) {
                      // Increase quantity if already in list
                      setOrderItems(prev => prev.map((item, idx) => 
                        idx === existingIdx ? { ...item, quantity: item.quantity + 1 } : item
                      ))
                    } else {
                      setOrderItems(prev => [...prev, {
                        productId: product.id,
                        productName: product.name,
                        productSku: product.articleNumber,
                        quantity: 1,
                        unit: "шт",
                        unitPrice: product.basePrice,
                      }])
                    }
                  }
                }}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Выберите товар для добавления..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableProducts.map(product => (
                      <SelectItem key={product.id} value={String(product.id)}>
                        {product.name} — {formatCurrency(product.basePrice)}
                      </SelectItem>
                    ))}
                    {availableProducts.length === 0 && (
                      <SelectItem value="none" disabled>Нет доступных товаров</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Items list */}
              {orderItems.length === 0 && (
                <div className="text-center py-4 text-muted-foreground border rounded-md border-dashed">
                  Добавьте товары из списка выше
                </div>
              )}
              {orderItems.length > 0 && (
                <div className="border rounded-md divide-y">
                  {orderItems.map((item, idx) => (
                    <div key={idx} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex-1">
                        <div className="font-medium text-sm">{item.productName}</div>
                        <div className="text-xs text-muted-foreground">{formatCurrency(item.unitPrice)} за шт.</div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                        <Button variant="outline" size="sm" className="h-7 w-7 p-0" onClick={() => {
                          setOrderItems(prev => prev.map((it, i) => i === idx ? { ...it, quantity: Math.max(1, it.quantity - 1) } : it))
                        }}>-</Button>
                        <span className="w-8 text-center text-sm">{item.quantity}</span>
                        <Button variant="outline" size="sm" className="h-7 w-7 p-0" onClick={() => {
                          setOrderItems(prev => prev.map((it, i) => i === idx ? { ...it, quantity: it.quantity + 1 } : it))
                        }}>+</Button>
                        <span className="text-sm font-medium w-20 text-right">{formatCurrency(item.unitPrice * item.quantity)}</span>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-red-500 hover:text-red-700" onClick={() => {
                          setOrderItems(prev => prev.filter((_, i) => i !== idx))
                        }}>✕</Button>
                      </div>
                    </div>
                  ))}
                  <div className="flex justify-between p-3 bg-muted/50 font-semibold text-sm">
                    <span>Итого:</span>
                    <span>{formatCurrency(orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0))}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsNewOrderOpen(false)}>
              Отмена
            </Button>
            <Button 
              onClick={handleCreateOrder}
              disabled={mutationLoading || !newOrderData.customerName || !newOrderData.customerPhone || orderItems.length === 0}
            >
              {mutationLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Создать заказ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Order Detail */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedOrder && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  Заказ #{selectedOrder.orderNumber}
                  <Badge className={`${getStatusColor(selectedOrder.status)} ml-2`}>
                    {getStatusIcon(selectedOrder.status)}
                    <span className="ml-1">{STATUS_LABELS[selectedOrder.status]}</span>
                  </Badge>
                </DialogTitle>
                <DialogDescription>
                  Создан: {formatDate(selectedOrder.createdAt)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                {/* Информация о клиенте */}
                <div>
                  <h4 className="text-sm font-semibold mb-2">Информация о клиенте</h4>
                  <div className="grid gap-3 text-sm md:grid-cols-2">
                    <div>
                      <span className="text-muted-foreground">Имя:</span>
                      <span className="ml-2 font-medium">{selectedOrder.customerName}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Телефон:</span>
                      <span className="ml-2 font-medium">{selectedOrder.customerPhone}</span>
                    </div>
                    {selectedOrder.customerEmail && (
                      <div>
                        <span className="text-muted-foreground">Email:</span>
                        <span className="ml-2">{selectedOrder.customerEmail}</span>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Доставка */}
                <div>
                  <h4 className="text-sm font-semibold mb-2">Доставка</h4>
                  <div className="grid gap-3 text-sm md:grid-cols-2">
                    <div>
                      <span className="text-muted-foreground">Дата доставки:</span>
                      <span className="ml-2">{selectedOrder.deliveryDate ? formatDate(selectedOrder.deliveryDate) : 'Не указано'}</span>
                    </div>
                    {selectedOrder.deliveryAddress && (
                      <div className="col-span-2">
                        <span className="text-muted-foreground">Адрес:</span>
                        <span className="ml-2">{selectedOrder.deliveryAddress}</span>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Назначение флориста */}
                <div>
                  <h4 className="text-sm font-semibold mb-2">Назначение флориста</h4>
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <Select
                        value={selectedFloristId}
                        onValueChange={setSelectedFloristId}
                        disabled={loadingFlorists || selectedOrder.status === 'COMPLETED' || selectedOrder.status === 'CANCELLED'}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={loadingFlorists ? "Загрузка..." : "Выберите флориста"} />
                        </SelectTrigger>
                        <SelectContent>
                          {florists.length === 0 && !loadingFlorists && (
                            <SelectItem value="none" disabled>Нет доступных флористов</SelectItem>
                          )}
                          {florists.map((florist) => (
                            <SelectItem key={florist.id} value={String(florist.id)}>
                              {florist.fullName} ({florist.position})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      size="sm"
                      onClick={handleAssignFlorist}
                      disabled={!selectedFloristId || loadingFlorists || selectedOrder.status === 'COMPLETED' || selectedOrder.status === 'CANCELLED'}
                    >
                      Назначить
                    </Button>
                  </div>
                  {selectedOrder.assignedFloristName && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Текущий флорист: {selectedOrder.assignedFloristName}
                    </p>
                  )}
                </div>

                <Separator />

                {/* Товары в заказе */}
                <div>
                  <h4 className="text-sm font-semibold mb-2">Товары в заказе</h4>
                  {selectedOrder.items && selectedOrder.items.length > 0 ? (
                    <div className="border rounded-md divide-y">
                      {selectedOrder.items.map((item, idx) => (
                        <div key={idx} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex-1">
                            <div className="font-medium text-sm">{item.productName}</div>
                            {item.productSku && (
                              <div className="text-xs text-muted-foreground">Арт. {item.productSku}</div>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-sm sm:justify-end sm:gap-4">
                            <span className="text-muted-foreground">{item.quantity} шт. × {formatCurrency(item.unitPrice)}</span>
                            <span className="font-medium w-24 text-right">{formatCurrency(item.totalPrice)}</span>
                          </div>
                        </div>
                      ))}
                      <div className="p-3 bg-muted/50 space-y-1">
                        <div className="flex justify-between text-sm">
                          <span>Сумма:</span>
                          <span>{formatCurrency(selectedOrder.totalAmount)}</span>
                        </div>
                        {selectedOrder.discountAmount != null && selectedOrder.discountAmount > 0 && (
                          <div className="flex justify-between text-sm text-green-600">
                            <span>Скидка:</span>
                            <span>-{formatCurrency(selectedOrder.discountAmount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-semibold text-sm">
                          <span>Итого:</span>
                          <span>{formatCurrency(selectedOrder.finalAmount)}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground">Нет товаров</div>
                  )}
                </div>

                {/* Примечания */}
                {selectedOrder.notes && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="text-sm font-semibold mb-1">Примечания</h4>
                      <p className="text-sm text-muted-foreground">{selectedOrder.notes}</p>
                    </div>
                  </>
                )}

                <Separator />

                <div>
                  <h4 className="mb-2 text-sm font-semibold">История изменений</h4>
                  {orderAuditLoading ? (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Загрузка аудита...
                    </div>
                  ) : orderAuditError ? (
                    <Alert variant="destructive" className="py-2">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{orderAuditError}</AlertDescription>
                    </Alert>
                  ) : orderAuditLogs.length > 0 ? (
                    <div className="max-h-44 space-y-2 overflow-y-auto rounded-md border p-2">
                      {orderAuditLogs.slice(0, 20).map((log) => (
                        <div key={log.id} className="rounded border bg-muted/30 p-2 text-xs">
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-medium">{log.action}</span>
                            <span className="text-muted-foreground">{formatDate(log.timestamp)}</span>
                          </div>
                          <div className="mt-1 text-muted-foreground">
                            Пользователь: {log.username || 'system'}
                          </div>
                          {log.description && <div className="mt-1">{log.description}</div>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">По заказу пока нет записей в аудит-логе.</p>
                  )}
                </div>

                <Separator />

                {/* Изменение статуса */}
                <div>
                  <h4 className="text-sm font-semibold mb-3">Изменить статус</h4>
                  {STATUS_TRANSITIONS[selectedOrder.status].length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {STATUS_TRANSITIONS[selectedOrder.status]
                        .filter(s => s !== 'CANCELLED')
                        .map((nextStatus) => (
                        <Button
                          key={nextStatus}
                          size="sm"
                          variant="outline"
                          disabled={statusChanging}
                          className="gap-1"
                          onClick={() => handleStatusChange(selectedOrder.id, nextStatus)}
                        >
                          {statusChanging ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <ArrowRight className="w-3 h-3" />
                          )}
                          {STATUS_LABELS[nextStatus]}
                        </Button>
                      ))}
                      {STATUS_TRANSITIONS[selectedOrder.status].includes('CANCELLED') && (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={statusChanging}
                          className="gap-1"
                          onClick={() => handleCancelOrder(selectedOrder.id)}
                        >
                          {statusChanging ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <XCircle className="w-3 h-3" />
                          )}
                          Отменить заказ
                        </Button>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Статус «{STATUS_LABELS[selectedOrder.status]}» — финальный, изменение невозможно.
                    </p>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsDetailOpen(false)}>
                  Закрыть
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal: Filters */}
      <Dialog open={isFilterOpen} onOpenChange={setIsFilterOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Фильтры заказов</DialogTitle>
            <DialogDescription>Настройте фильтры для поиска заказов</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Статус заказа</Label>
              <Select
                value={filterStatus}
                onValueChange={(value) => {
                  setFilterStatus(value as OrderStatus | 'all')
                  setPage(0)
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Все статусы" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все статусы</SelectItem>
                  <SelectItem value="NEW">Новый</SelectItem>
                  <SelectItem value="CONFIRMED">Подтвержден</SelectItem>
                  <SelectItem value="IN_PROGRESS">В работе</SelectItem>
                  <SelectItem value="READY">Готов</SelectItem>
                  <SelectItem value="OUT_FOR_DELIVERY">В доставке</SelectItem>
                  <SelectItem value="DELIVERED">Доставлен</SelectItem>
                  <SelectItem value="CANCELLED">Отменен</SelectItem>
                  <SelectItem value="RETURNED">Возвращен</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Дата от</Label>
                <Input type="date" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Дата до</Label>
                <Input type="date" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { resetFilters(); setIsFilterOpen(false) }}>
              Сбросить
            </Button>
            <Button onClick={() => { setPage(0); setIsFilterOpen(false) }}>
              Применить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  )
}

