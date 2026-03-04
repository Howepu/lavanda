"use client"

import { useState } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Search, Plus, Filter, ShoppingCart, Clock, CheckCircle, XCircle, Loader2, RefreshCw, Download, Truck, ArrowRight, RotateCcw, Eye, Package } from "lucide-react"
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
import { useOrders, useOrderStatistics, useOrderMutations } from "@/hooks/use-orders"
import { useProducts } from "@/hooks/use-inventory"
import { OrderDto, OrderStatus, CreateOrderRequest, CreateOrderItemRequest, ProductDto } from "@/lib/api/types"
import { useToast } from "@/hooks/use-toast"
import { getAuthHeaders } from "@/lib/api/config"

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
  const [searchQuery, setSearchQuery] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterDateFrom, setFilterDateFrom] = useState("")
  const [filterDateTo, setFilterDateTo] = useState("")
  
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
  const { data: ordersData, loading: ordersLoading, error: ordersError, refetch: refetchOrders } = useOrders({ page, size: 20 })
  const { data: stats, loading: statsLoading } = useOrderStatistics()
  const { createOrder, updateOrderStatus, cancelOrder, loading: mutationLoading } = useOrderMutations()
  const { data: availableProducts } = useProducts()

  // State for order detail modal
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [statusChanging, setStatusChanging] = useState(false)

  // Use API data if available, otherwise fallback to mock data
  const orders = ordersError ? MOCK_ORDERS : (ordersData?.content || MOCK_ORDERS)
  const useMockData = !!ordersError || !ordersData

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

  const handleViewOrder = (order: OrderDto) => {
    setSelectedOrder(order)
    setIsDetailOpen(true)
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
        refetchOrders()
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
        refetchOrders()
      } else {
        toast({ title: "Ошибка", description: "Не удалось отменить заказ", variant: "destructive" })
      }
    } catch {
      toast({ title: "Ошибка", description: "Не удалось отменить заказ", variant: "destructive" })
    } finally {
      setStatusChanging(false)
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
    if (deliveryDate && !deliveryDate.match(/:\d{2}$/)) {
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
      refetchOrders()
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

  // Calculate mock statistics
  const mockStats = {
    newOrders: MOCK_ORDERS.filter(o => o.status === 'NEW').length,
    inProgress: MOCK_ORDERS.filter(o => o.status === 'IN_PROGRESS').length,
    ready: MOCK_ORDERS.filter(o => o.status === 'READY').length,
    totalRevenue: MOCK_ORDERS.reduce((sum, o) => sum + o.finalAmount, 0),
  }

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER", "CASHIER"]}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-balance">Управление заказами</h1>
                <p className="text-muted-foreground">
                  Обработка заказов от получения до доставки
                  {useMockData && <span className="text-yellow-600 ml-2">(демо-данные)</span>}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => refetchOrders()}>
                  <RefreshCw className={`w-4 h-4 mr-2 ${ordersLoading ? 'animate-spin' : ''}`} />
                  Обновить
                </Button>
                <Button variant="outline" onClick={handleExport}>
                  <Download className="w-4 h-4 mr-2" />
                  Экспорт Excel
                </Button>
                <Button className="bg-primary hover:bg-primary/90" onClick={handleNewOrder}>
                  <Plus className="w-4 h-4 mr-2" />
                  Новый заказ
                </Button>
              </div>
            </div>

            {/* Статистика заказов */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Новые заказы</CardTitle>
                  <ShoppingCart className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  {statsLoading && !useMockData ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <>
                      <div className="text-2xl font-bold text-blue-600">
                        {stats?.ordersByStatus?.NEW || mockStats.newOrders}
                      </div>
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
                  {statsLoading && !useMockData ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <>
                      <div className="text-2xl font-bold text-yellow-600">
                        {stats?.ordersByStatus?.IN_PROGRESS || mockStats.inProgress}
                      </div>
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
                  {statsLoading && !useMockData ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <>
                      <div className="text-2xl font-bold text-green-600">
                        {stats?.ordersByStatus?.READY || mockStats.ready}
                      </div>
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
                  {statsLoading && !useMockData ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <>
                      <div className="text-2xl font-bold">
                        {formatCurrency(stats?.totalRevenue || mockStats.totalRevenue)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Всего заказов: {stats?.totalOrders || MOCK_ORDERS.length}
                      </p>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Список заказов */}
            <Card>
              <CardHeader>
                <CardTitle>Список заказов</CardTitle>
                <CardDescription>Управление заказами и их статусами</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Поиск по номеру заказа или клиенту..." 
                      className="pl-10"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <Button variant="outline" onClick={handleFilter}>
                    <Filter className="w-4 h-4 mr-2" />
                    Фильтры
                  </Button>
                </div>

                {/* Loading State */}
                {ordersLoading && !useMockData && (
                  <div className="flex justify-center items-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <span className="ml-2">Загрузка заказов...</span>
                  </div>
                )}

                {/* Orders Table */}
                {(!ordersLoading || useMockData) && orders.length > 0 && (
                  <>
                    <div className="rounded-md border">
                      <div className="overflow-x-auto">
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
                            {orders
                              .filter(order => {
                                if (searchQuery && 
                                  !order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) &&
                                  !order.customerName.toLowerCase().includes(searchQuery.toLowerCase())
                                ) return false
                                if (filterStatus !== "all" && order.status !== filterStatus) return false
                                if (filterDateFrom) {
                                  const orderDate = new Date(order.createdAt).toISOString().split("T")[0]
                                  if (orderDate < filterDateFrom) return false
                                }
                                if (filterDateTo) {
                                  const orderDate = new Date(order.createdAt).toISOString().split("T")[0]
                                  if (orderDate > filterDateTo) return false
                                }
                                return true
                              })
                              .map((order) => (
                              <tr key={order.id} className="border-b hover:bg-muted/50">
                                <td className="p-4">
                                  <div>
                                    <div className="font-medium">#{order.orderNumber}</div>
                                    <div className="text-sm text-muted-foreground">
                                      {formatDate(order.createdAt)}
                                    </div>
                                  </div>
                                </td>
                                <td className="p-4">
                                  <div>
                                    <div className="font-medium">{order.customerName}</div>
                                    <div className="text-sm text-muted-foreground">{order.customerPhone}</div>
                                  </div>
                                </td>
                                <td className="p-4 max-w-xs">
                                  <div className="truncate text-sm">
                                    {order.items?.map(item => item.productName).join(', ') || 'Нет товаров'}
                                  </div>
                                </td>
                                <td className="p-4 font-medium">
                                  {formatCurrency(order.finalAmount)}
                                </td>
                                <td className="p-4">
                                  <Badge className={`${getStatusColor(order.status)} flex items-center gap-1 w-fit`}>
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
                                      <Eye className="w-4 h-4 mr-1" />
                                      Просмотр
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Pagination */}
                    {ordersData && ordersData.totalPages > 1 && (
                      <div className="flex justify-center items-center gap-2 mt-4">
                        <Button 
                          variant="outline" 
                          size="sm"
                          disabled={ordersData.first}
                          onClick={() => setPage(p => Math.max(0, p - 1))}
                        >
                          Назад
                        </Button>
                        <span className="text-sm text-muted-foreground">
                          Страница {ordersData.number + 1} из {ordersData.totalPages}
                        </span>
                        <Button 
                          variant="outline" 
                          size="sm"
                          disabled={ordersData.last}
                          onClick={() => setPage(p => p + 1)}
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
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Создать новый заказ</DialogTitle>
            <DialogDescription>Заполните информацию о новом заказе</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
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
            <div className="grid grid-cols-2 gap-4">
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
              <div className="flex gap-2">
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
                        unitPrice: product.price,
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
                        {product.name} — {formatCurrency(product.price)} (ост. {product.quantity})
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
                    <div key={idx} className="flex items-center justify-between p-3">
                      <div className="flex-1">
                        <div className="font-medium text-sm">{item.productName}</div>
                        <div className="text-xs text-muted-foreground">{formatCurrency(item.unitPrice)} за шт.</div>
                      </div>
                      <div className="flex items-center gap-2">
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
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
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
                  <div className="grid grid-cols-2 gap-3 text-sm">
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
                  <div className="grid grid-cols-2 gap-3 text-sm">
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
                    {selectedOrder.assignedFloristName && (
                      <div>
                        <span className="text-muted-foreground">Флорист:</span>
                        <span className="ml-2">{selectedOrder.assignedFloristName}</span>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Товары в заказе */}
                <div>
                  <h4 className="text-sm font-semibold mb-2">Товары в заказе</h4>
                  {selectedOrder.items && selectedOrder.items.length > 0 ? (
                    <div className="border rounded-md divide-y">
                      {selectedOrder.items.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3">
                          <div className="flex-1">
                            <div className="font-medium text-sm">{item.productName}</div>
                            {item.productSku && (
                              <div className="text-xs text-muted-foreground">Арт. {item.productSku}</div>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-sm">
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Фильтры заказов</DialogTitle>
            <DialogDescription>Настройте фильтры для поиска заказов</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Статус заказа</Label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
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
            <div className="grid grid-cols-2 gap-4">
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
            <Button variant="outline" onClick={() => { setFilterStatus("all"); setFilterDateFrom(""); setFilterDateTo(""); setIsFilterOpen(false) }}>
              Сбросить
            </Button>
            <Button onClick={() => setIsFilterOpen(false)}>
              Применить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  )
}
