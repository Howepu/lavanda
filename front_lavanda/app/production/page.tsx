"use client"

import { useEffect, useMemo, useState } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, RefreshCw, ClipboardCheck, Package, Sparkles, Clock, AlertTriangle, UserRound, Truck, CheckCircle, ArrowRight } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useProductionTasks } from "@/hooks/use-production-tasks"
import { useFlorists } from "@/hooks/use-employees"
import { useFloristicProducts } from "@/hooks/use-inventory"
import { useFreshnessStats } from "@/hooks/use-freshness"
import { assignFloristToOrder, updateOrderStatus } from "@/lib/api/orders"
import { consumeFloristicByFefo, getFefoPlan, releaseFloristicReservation, reserveFloristicByFefo } from "@/lib/api/inventory"
import { FefoAllocationPlanDto, FloristicProductDto, OrderStatus, ProductionTaskDto, ProductionTaskStatus } from "@/lib/api/types"

const ACTIVE_TASK_STATUSES: ProductionTaskStatus[] = ["PENDING", "ASSIGNED", "IN_PROGRESS"]

const TASK_STATUS_LABELS: Record<ProductionTaskStatus, string> = {
  PENDING: "Ожидает назначения",
  ASSIGNED: "Назначено",
  IN_PROGRESS: "В работе",
  READY: "Готово",
  COMPLETED: "Завершено",
  CANCELLED: "Отменено",
}

const TASK_STATUS_BADGES: Record<ProductionTaskStatus, string> = {
  PENDING: "bg-slate-100 text-slate-800 border-slate-200",
  ASSIGNED: "bg-sky-100 text-sky-800 border-sky-200",
  IN_PROGRESS: "bg-amber-100 text-amber-800 border-amber-200",
  READY: "bg-emerald-100 text-emerald-800 border-emerald-200",
  COMPLETED: "bg-green-100 text-green-800 border-green-200",
  CANCELLED: "bg-red-100 text-red-800 border-red-200",
}

const MOCK_TASKS: ProductionTaskDto[] = [
  {
    id: 12001,
    orderId: 12001,
    orderNumber: "ORD-12001",
    orderStatus: "CONFIRMED",
    taskStatus: "ASSIGNED",
    customerName: "Анна Петрова",
    customerPhone: "+7 (999) 123-45-67",
    taskDescription: "Собрать: 12x Роза красная Эквадор, 4x Эвкалипт цинерия",
    items: [
      { id: 1, productId: 1, productName: "Роза красная Эквадор", quantity: 12, unitPrice: 120, totalPrice: 1440 },
      { id: 2, productId: 3, productName: "Эвкалипт цинерия", quantity: 4, unitPrice: 95, totalPrice: 380 },
    ],
    totalAmount: 1820,
    finalAmount: 1820,
    createdAt: "2026-04-15T09:10:00",
    updatedAt: "2026-04-15T09:10:00",
    deliveryDate: "2026-04-15T17:00:00",
  },
  {
    id: 12002,
    orderId: 12002,
    orderNumber: "ORD-12002",
    orderStatus: "IN_PROGRESS",
    taskStatus: "IN_PROGRESS",
    customerName: "Елена Козлова",
    customerPhone: "+7 (999) 234-56-78",
    assignedFloristId: 3,
    taskDescription: "Собрать: 8x Эустома белая",
    items: [
      { id: 3, productId: 2, productName: "Эустома белая", quantity: 8, unitPrice: 180, totalPrice: 1440 },
    ],
    totalAmount: 1440,
    finalAmount: 1440,
    createdAt: "2026-04-15T08:25:00",
    updatedAt: "2026-04-15T08:35:00",
    deliveryDate: "2026-04-15T15:30:00",
  },
  {
    id: 12003,
    orderId: 12003,
    orderNumber: "ORD-12003",
    orderStatus: "NEW",
    taskStatus: "PENDING",
    customerName: "Михаил Сидоров",
    customerPhone: "+7 (999) 345-67-89",
    taskDescription: "Собрать: 5x Упаковка крафт",
    items: [
      { id: 4, productId: 4, productName: "Упаковка крафт", quantity: 5, unitPrice: 85, totalPrice: 425 },
    ],
    totalAmount: 425,
    finalAmount: 425,
    createdAt: "2026-04-15T10:00:00",
    updatedAt: "2026-04-15T10:00:00",
    deliveryDate: "2026-04-15T18:30:00",
  },
]

const MOCK_FLORISTS = [
  { id: 3, fullName: "Анна Смирнова", position: "Флорист", department: "PRODUCTION" as const },
  { id: 4, fullName: "Мария Крылова", position: "Старший флорист", department: "PRODUCTION" as const },
  { id: 5, fullName: "Игорь Беляев", position: "Флорист", department: "PRODUCTION" as const },
]

type ProductionTaskViewModel = ProductionTaskDto & {
  status: OrderStatus
  assignedFloristName?: string
}

function formatDate(value?: string) {
  if (!value) return "—"
  return new Date(value).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(value)
}

function getTaskDescription(task: ProductionTaskViewModel) {
  const explicitDescription = task.taskDescription?.trim()
  if (explicitDescription) {
    return explicitDescription
  }

  if (!task.items || task.items.length === 0) {
    return "Собрать заказ без позиций"
  }

  const itemPreview = task.items
    .slice(0, 3)
    .map((item) => `${item.quantity}x ${item.productName}`)
    .join(", ")

  return task.items.length > 3 ? `Собрать: ${itemPreview}, +${task.items.length - 3} поз.` : `Собрать: ${itemPreview}`
}

export default function ProductionPage() {
  const { toast } = useToast()
  const { data: tasksData, loading: tasksLoading, error: tasksError, refetch: refetchTasks } = useProductionTasks()
  const { data: floristsData, loading: floristsLoading, error: floristsError, refetch: refetchFlorists } = useFlorists()
  const { data: floristicProducts, loading: productsLoading, error: productsError, refetch: refetchProducts } = useFloristicProducts()
  const { data: freshnessStats, loading: freshnessLoading, refetch: refetchFreshnessStats } = useFreshnessStats()

  const taskSource = tasksError ? [] : tasksData
  const florists = floristsError ? [] : floristsData
  const floristicLookup = useMemo(() => {
    return floristicProducts.reduce<Record<number, FloristicProductDto>>((acc, product) => {
      acc[product.id] = product
      return acc
    }, {})
  }, [floristicProducts])

  const orders = useMemo<ProductionTaskViewModel[]>(() => {
    return taskSource.map((task) => ({
      ...task,
      status: task.orderStatus,
      assignedFloristName: task.assignedFloristId
        ? florists.find((florist) => florist.id === task.assignedFloristId)?.fullName
        : undefined,
    }))
  }, [taskSource, florists])

  const activeTasks = orders.filter((order) => ACTIVE_TASK_STATUSES.includes(order.taskStatus))
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null)
  const [selectedFloristId, setSelectedFloristId] = useState<string>("")
  const [materialPlans, setMaterialPlans] = useState<Record<number, FefoAllocationPlanDto>>({})
  const [plansLoading, setPlansLoading] = useState(false)
  const [mutationLoading, setMutationLoading] = useState(false)
  const [planRefreshToken, setPlanRefreshToken] = useState(0)

  const selectedOrder = activeTasks.find((order) => order.id === selectedOrderId) || activeTasks[0] || null
  const selectedFloristicItems = selectedOrder?.items.filter((item) => Boolean(floristicLookup[item.productId])) || []
  const hasFloristicItems = selectedFloristicItems.length > 0
  const allMaterialsReady = !hasFloristicItems || selectedFloristicItems.every((item) => materialPlans[item.productId]?.fullyAllocated)

  const refreshPlans = () => {
    setPlanRefreshToken((value) => value + 1)
  }

  const getOrderId = (task: ProductionTaskViewModel | null) => task?.orderId ?? task?.id ?? null

  const releaseReservedItems = async (task: ProductionTaskViewModel, items: ProductionTaskDto["items"]) => {
    const orderId = getOrderId(task)
    if (!orderId || items.length === 0) {
      return { releasedCount: 0, failedCount: items.length }
    }

    const results = await Promise.all(items.map(async (item) => {
      try {
        await releaseFloristicReservation(item.productId, {
          quantity: item.quantity,
          reason: `Откат резерва для задания ${task.orderNumber}`,
          referenceType: "ORDER",
          referenceId: orderId,
        })
        return true
      } catch {
        return false
      }
    }))

    const releasedCount = results.filter(Boolean).length
    return { releasedCount, failedCount: results.length - releasedCount }
  }

  const canReleaseReserve = Boolean(
    selectedOrder &&
    selectedFloristicItems.length > 0 &&
    (selectedOrder.taskStatus === "ASSIGNED" || selectedOrder.taskStatus === "IN_PROGRESS")
  )

  const handleReleaseReserve = async () => {
    if (!selectedOrder) return

    if (!canReleaseReserve) {
      toast({
        title: "Резерв нельзя вернуть",
        description: "Возврат доступен только для назначенных или находящихся в работе заданий с FEFO-материалами",
        variant: "destructive",
      })
      return
    }

    if (!window.confirm(`Вернуть резерв по заданию ${selectedOrder.orderNumber}?`)) {
      return
    }

    setMutationLoading(true)
    try {
      const result = await releaseReservedItems(selectedOrder, selectedFloristicItems)

      if (result.releasedCount === 0) {
        toast({
          title: "Резерв не найден",
          description: "По выбранному заданию нет активного резерва для возврата",
          variant: "destructive",
        })
        return
      }

      toast({
        title: result.failedCount > 0 ? "Резерв возвращён частично" : "Резерв возвращён",
        description: result.failedCount > 0
          ? `Возвращено ${result.releasedCount} позиций, ${result.failedCount} не удалось снять`
          : `Возвращены все FEFO-резервы по заданию ${selectedOrder.orderNumber}`,
      })

      await Promise.all([refetchTasks(), refetchFreshnessStats(), refetchProducts()])
      refreshPlans()
    } finally {
      setMutationLoading(false)
    }
  }

  useEffect(() => {
    if (!selectedOrder && activeTasks.length > 0) {
      setSelectedOrderId(activeTasks[0].id)
    }
  }, [activeTasks, selectedOrder])

  useEffect(() => {
    if (!selectedOrder) return
    setSelectedFloristId(String(selectedOrder.assignedFloristId ?? ""))
  }, [selectedOrder?.id, selectedOrder?.assignedFloristId])

  useEffect(() => {
    let cancelled = false

    const loadPlans = async () => {
      if (!selectedOrder) {
        setMaterialPlans({})
        return
      }

      const floristicItems = selectedOrder.items.filter((item) => Boolean(floristicLookup[item.productId]))
      if (floristicItems.length === 0) {
        setMaterialPlans({})
        return
      }

      setPlansLoading(true)
      try {
        const plans = await Promise.all(
          floristicItems.map(async (item) => {
            try {
              const plan = await getFefoPlan(item.productId, item.quantity)
              return [item.productId, plan] as const
            } catch {
              return null
            }
          })
        )

        if (cancelled) return

        const nextPlans: Record<number, FefoAllocationPlanDto> = {}
        plans.forEach((entry) => {
          if (entry) {
            nextPlans[entry[0]] = entry[1]
          }
        })
        setMaterialPlans(nextPlans)
      } finally {
        if (!cancelled) {
          setPlansLoading(false)
        }
      }
    }

    loadPlans()

    return () => {
      cancelled = true
    }
  }, [selectedOrder?.id, selectedOrder?.items, floristicLookup, planRefreshToken])

  const handleRefresh = async () => {
    await Promise.all([refetchTasks(), refetchFlorists(), refetchProducts(), refetchFreshnessStats()])
    refreshPlans()
    toast({ title: "Данные обновлены", description: "Очередь производства и FEFO-план синхронизированы" })
  }

  const handleAssignFlorist = async () => {
    if (!selectedOrder) return

    const floristId = Number(selectedFloristId || selectedOrder.assignedFloristId)
    if (!floristId) {
      toast({ title: "Флорист не выбран", description: "Назначьте флориста перед стартом работ", variant: "destructive" })
      return
    }

    const orderId = getOrderId(selectedOrder)
    if (!orderId) {
      toast({ title: "Ошибка", description: "Не удалось определить идентификатор задания", variant: "destructive" })
      return
    }

    setMutationLoading(true)
    try {
      const result = await assignFloristToOrder(orderId, floristId)
      if (!result) throw new Error("Failed to assign florist")

      const floristName = florists.find((florist) => florist.id === floristId)?.fullName || "Флорист"

      toast({
        title: "Флорист назначен",
        description: `${floristName} взял задание ${selectedOrder.orderNumber}`,
      })
      await Promise.all([refetchTasks(), refetchFlorists()])
      refreshPlans()
    } catch {
      toast({ title: "Ошибка", description: "Не удалось назначить флориста", variant: "destructive" })
    } finally {
      setMutationLoading(false)
    }
  }

  const handleStartWork = async () => {
    if (!selectedOrder) return

    const floristId = Number(selectedFloristId || selectedOrder.assignedFloristId)
    if (!floristId) {
      toast({ title: "Флорист не выбран", description: "Сначала назначьте исполнителя", variant: "destructive" })
      return
    }

    const orderId = getOrderId(selectedOrder)
    if (!orderId) {
      toast({ title: "Ошибка", description: "Не удалось определить идентификатор задания", variant: "destructive" })
      return
    }

    setMutationLoading(true)
    const reservedItems: ProductionTaskDto["items"] = []
    try {
      for (const item of selectedFloristicItems) {
        const result = await reserveFloristicByFefo(item.productId, {
          quantity: item.quantity,
          reason: `Резерв для задания ${selectedOrder.orderNumber}`,
          referenceType: "ORDER",
          referenceId: orderId,
        })

        if (!result) {
          throw new Error("Failed to reserve materials")
        }

        reservedItems.push(item)
      }

      const result = await assignFloristToOrder(orderId, floristId)
      if (!result) throw new Error("Failed to start work")

      toast({ title: "Задание в работе", description: `Материалы зарезервированы, задание ${selectedOrder.orderNumber} передано в производство` })
      await Promise.all([refetchTasks(), refetchFreshnessStats(), refetchProducts()])
      refreshPlans()
    } catch {
      if (reservedItems.length > 0) {
        await releaseReservedItems(selectedOrder, reservedItems)
      }
      toast({ title: "Ошибка", description: "Не удалось перевести задание в работу", variant: "destructive" })
    } finally {
      setMutationLoading(false)
    }
  }

  const handleCompleteTask = async () => {
    if (!selectedOrder) return

    const orderId = getOrderId(selectedOrder)
    if (!orderId) {
      toast({ title: "Ошибка", description: "Не удалось определить идентификатор задания", variant: "destructive" })
      return
    }

    if (hasFloristicItems && !allMaterialsReady) {
      toast({
        title: "Не хватает материалов",
        description: "FEFO-план показывает дефицит по одной или нескольким позициям",
        variant: "destructive",
      })
      return
    }

    setMutationLoading(true)
    try {
      for (const item of selectedFloristicItems) {
        await consumeFloristicByFefo(item.productId, {
          quantity: item.quantity,
          reason: `Сборка задания ${selectedOrder.orderNumber}`,
          referenceType: "ORDER",
          referenceId: orderId,
        })
      }

      const updated = await updateOrderStatus(orderId, { newStatus: "READY" })
      if (!updated) throw new Error("Failed to update order status")

      toast({
        title: "Задание готово",
        description: `Материалы списаны по FEFO, задание ${selectedOrder.orderNumber} переведено в READY`,
      })
      await Promise.all([refetchTasks(), refetchFreshnessStats(), refetchProducts()])
      refreshPlans()
    } catch {
      toast({
        title: "Ошибка",
        description: "Не удалось завершить производственное задание",
        variant: "destructive",
      })
    } finally {
      setMutationLoading(false)
    }
  }

  const activeCount = activeTasks.length
  const inProgressCount = activeTasks.filter((task) => task.taskStatus === "IN_PROGRESS").length
  const pendingCount = activeTasks.filter((task) => task.taskStatus === "PENDING" || task.taskStatus === "ASSIGNED").length
  const readyToHarvestCount = activeTasks.filter((task) => {
    const floristicItems = task.items.filter((item) => Boolean(floristicLookup[item.productId]))
    if (floristicItems.length === 0) return true
    return floristicItems.every((item) => materialPlans[item.productId]?.fullyAllocated)
  }).length

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 overflow-x-hidden px-4 py-4 space-y-4 sm:px-6 sm:py-6 sm:space-y-6">
            <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-800 px-5 py-6 text-white shadow-xl sm:flex-row sm:items-end sm:justify-between sm:px-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.3em] text-slate-100">
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  Производственная доска
                </div>
                <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Задания для флористов</h1>
                <p className="max-w-2xl text-sm text-slate-300 sm:text-base">
                  Назначайте исполнителей, проверяйте FEFO-план и списывайте материалы в момент сборки. Это связывает задания,
                  свежесть и склад в один операционный цикл.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={handleRefresh}
                className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                <RefreshCw className={`mr-2 h-4 w-4 ${tasksLoading || floristsLoading || productsLoading || freshnessLoading ? "animate-spin" : ""}`} />
                Обновить
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              <Card className="border-slate-200 bg-white/80 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Активные задания</CardTitle>
                  <ClipboardCheck className="h-4 w-4 text-slate-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-slate-900">{activeCount}</div>
                  <p className="text-xs text-slate-500">задания в очереди производства</p>
                </CardContent>
              </Card>

              <Card className="border-amber-200 bg-amber-50/80 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">В работе</CardTitle>
                  <Truck className="h-4 w-4 text-amber-700" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-amber-900">{inProgressCount}</div>
                  <p className="text-xs text-amber-700">флористы уже собрали задание</p>
                </CardContent>
              </Card>

              <Card className="border-emerald-200 bg-emerald-50/80 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Готово к выпуску</CardTitle>
                  <CheckCircle className="h-4 w-4 text-emerald-700" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-emerald-900">{readyToHarvestCount}</div>
                  <p className="text-xs text-emerald-700">материалы покрыты FEFO-планом</p>
                </CardContent>
              </Card>

              <Card className="border-rose-200 bg-rose-50/80 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">FEFO-риски</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-rose-700" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-rose-900">{freshnessStats?.criticalItems || 0}</div>
                  <p className="text-xs text-rose-700">критичных единиц на складе</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[0.95fr_1.05fr]">
              <Card className="border-slate-200 bg-white/90 shadow-sm">
                <CardHeader className="space-y-3 border-b border-slate-100">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <CardTitle>Очередь заданий</CardTitle>
                      <CardDescription>Новые, назначенные и уже начатые производственные задания</CardDescription>
                    </div>
                    <Badge variant="outline" className="border-slate-200 text-slate-600">
                      {pendingCount} ожидают старта
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 p-4">
                  {activeTasks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                      Нет активных заданий для флористов.
                    </div>
                  ) : (
                    activeTasks.map((order) => {
                      const isSelected = order.id === selectedOrder?.id
                      const floristicCount = order.items.filter((item) => Boolean(floristicLookup[item.productId])).length
                      const ready = floristicCount === 0 || order.items
                        .filter((item) => Boolean(floristicLookup[item.productId]))
                        .every((item) => materialPlans[item.productId]?.fullyAllocated)

                      return (
                        <button
                          key={order.id}
                          type="button"
                          onClick={() => setSelectedOrderId(order.id)}
                          className={`w-full rounded-2xl border px-4 py-4 text-left transition-all ${
                            isSelected
                              ? "border-slate-900 bg-slate-950 text-white shadow-lg"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold">{order.orderNumber}</span>
                                <Badge className={`${TASK_STATUS_BADGES[order.taskStatus]} border`}>
                                  {TASK_STATUS_LABELS[order.taskStatus]}
                                </Badge>
                                {ready && (
                                  <Badge className="border border-emerald-200 bg-emerald-100 text-emerald-800">
                                    FEFO готов
                                  </Badge>
                                )}
                              </div>
                              <div className={`text-sm ${isSelected ? "text-slate-200" : "text-slate-600"}`}>
                                {order.customerName} · {order.customerPhone}
                              </div>
                              <div className={`text-sm ${isSelected ? "text-slate-300" : "text-slate-500"}`}>
                                {getTaskDescription(order)}
                              </div>
                              <div className={`text-xs ${isSelected ? "text-slate-400" : "text-slate-500"}`}>
                                Флорист: {order.assignedFloristName || "не назначен"} · {order.items.length} позиций · {floristicCount} потребуют FEFO
                              </div>
                            </div>
                            <div className={`text-right text-sm ${isSelected ? "text-slate-300" : "text-slate-500"}`}>
                              <div>{formatDate(order.deliveryDate)}</div>
                              <div className="mt-2 font-semibold text-base text-inherit">{formatCurrency(order.finalAmount)}</div>
                            </div>
                          </div>
                        </button>
                      )
                    })
                  )}
                </CardContent>
              </Card>

              <div className="space-y-6">
                <Card className="border-slate-200 bg-white/90 shadow-sm">
                  <CardHeader className="space-y-3 border-b border-slate-100">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <CardTitle>{selectedOrder ? selectedOrder.orderNumber : "Нет выбранного задания"}</CardTitle>
                        <CardDescription>
                          {selectedOrder
                            ? `${selectedOrder.customerName} · ${selectedOrder.customerPhone} · ${selectedOrder.items.length} позиций`
                            : "Выберите задание в очереди, чтобы увидеть FEFO-план и действия."}
                        </CardDescription>
                      </div>
                      {selectedOrder && <Badge className={`${TASK_STATUS_BADGES[selectedOrder.taskStatus]} border`}>{TASK_STATUS_LABELS[selectedOrder.taskStatus]}</Badge>}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-5 p-5">
                    {!selectedOrder ? (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                        Активных заданий нет.
                      </div>
                    ) : (
                      <>
                        <div className="grid gap-4 md:grid-cols-3">
                          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Назначенный флорист</div>
                            <div className="mt-2 flex items-center gap-2 font-medium text-slate-900">
                              <UserRound className="h-4 w-4 text-slate-500" />
                              {selectedOrder.assignedFloristName || "Не назначен"}
                            </div>
                          </div>
                          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Дедлайн</div>
                            <div className="mt-2 flex items-center gap-2 font-medium text-slate-900">
                              <Clock className="h-4 w-4 text-slate-500" />
                              {formatDate(selectedOrder.deliveryDate)}
                            </div>
                          </div>
                          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <div className="text-xs uppercase tracking-[0.2em] text-slate-500">FEFO-покрытие</div>
                            <div className="mt-2 flex items-center gap-2 font-medium text-slate-900">
                              <Sparkles className="h-4 w-4 text-slate-500" />
                              {hasFloristicItems ? (allMaterialsReady ? "Полное" : "Есть дефицит") : "Не требуется"}
                            </div>
                          </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                          <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Описание задания</div>
                          <div className="mt-2 text-sm leading-6 text-slate-900">
                            {getTaskDescription(selectedOrder)}
                          </div>
                          <div className="mt-2 text-xs text-slate-500">
                            Описание синхронизируется из состава заказа и комментариев клиента.
                          </div>
                        </div>

                        <div className="grid gap-4 md:grid-cols-[1fr_220px]">
                          <div className="space-y-2">
                            <Select value={selectedFloristId} onValueChange={setSelectedFloristId}>
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Выберите флориста" />
                              </SelectTrigger>
                              <SelectContent>
                                {florists.map((florist) => (
                                  <SelectItem key={florist.id} value={String(florist.id)}>
                                    {florist.fullName} · {florist.position}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <p className="text-xs text-slate-500">
                              Сначала выберите флориста, затем нажмите "Назначить" или "В работу".
                            </p>
                          </div>
                          <div className="flex flex-col gap-2 sm:flex-row md:flex-col">
                            <Button type="button" variant="outline" onClick={handleAssignFlorist} disabled={mutationLoading} className="justify-start">
                              <UserRound className="mr-2 h-4 w-4" />
                              Назначить
                            </Button>
                            <Button type="button" variant="outline" onClick={handleStartWork} disabled={mutationLoading} className="justify-start">
                              <ArrowRight className="mr-2 h-4 w-4" />
                              В работу
                            </Button>
                            <Button type="button" variant="outline" onClick={handleReleaseReserve} disabled={mutationLoading || !canReleaseReserve} className="justify-start border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800">
                              <RefreshCw className="mr-2 h-4 w-4" />
                              Вернуть резерв
                            </Button>
                            <Button type="button" onClick={handleCompleteTask} disabled={mutationLoading || (hasFloristicItems && !allMaterialsReady)} className="justify-start bg-slate-950 text-white hover:bg-slate-800">
                              {mutationLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                              Собрать и закрыть
                            </Button>
                          </div>
                        </div>

                        {plansLoading ? (
                          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Рассчитываем FEFO-план...
                          </div>
                        ) : hasFloristicItems ? (
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Материалы по FEFO</h3>
                              <Badge className={allMaterialsReady ? "bg-emerald-100 text-emerald-800 border-emerald-200" : "bg-rose-100 text-rose-800 border-rose-200"}>
                                {allMaterialsReady ? "Покрыто" : "Дефицит"}
                              </Badge>
                            </div>

                            <div className="space-y-3">
                              {selectedFloristicItems.map((item) => {
                                const product = floristicLookup[item.productId]
                                const plan = materialPlans[item.productId]
                                return (
                                  <div key={item.id ?? item.productId} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                                    <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                                      <div>
                                        <div className="font-semibold text-slate-900">{product?.name || item.productName}</div>
                                        <div className="text-sm text-slate-500">
                                          Нужно: {item.quantity} · Артикул: {product?.articleNumber || "—"}
                                        </div>
                                      </div>
                                      <div className="text-sm">
                                        {plan ? (
                                          <Badge className={plan.fullyAllocated ? "bg-emerald-100 text-emerald-800 border-emerald-200" : "bg-rose-100 text-rose-800 border-rose-200"}>
                                            {plan.fullyAllocated ? `Полностью покрыто (${plan.fulfilledQuantity}/${plan.requestedQuantity})` : `Дефицит ${plan.shortageQuantity}`}
                                          </Badge>
                                        ) : (
                                          <Badge variant="outline">FEFO не удалось рассчитать</Badge>
                                        )}
                                      </div>
                                    </div>

                                    {plan && plan.batchAllocations.length > 0 ? (
                                      <div className="mt-4 space-y-2">
                                        {plan.batchAllocations.map((allocation) => (
                                          <div key={`${item.productId}-${allocation.sequence}`} className="flex flex-col gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm md:flex-row md:items-center md:justify-between">
                                            <div>
                                              <div className="font-medium text-slate-900">{allocation.batchNumber}</div>
                                              <div className="text-xs text-slate-500">
                                                Годен до {formatDate(allocation.expiryDate)} · Скидка {allocation.discountPercentage}%
                                              </div>
                                              <div className="text-xs text-slate-500">
                                                QR/штрихкод: FC-{allocation.batchNumber}
                                              </div>
                                            </div>
                                            <div className="text-right text-xs text-slate-600">
                                              <div>Берём: {allocation.allocatedQuantity} из {allocation.availableQuantity}</div>
                                              <div>Остаток после: {allocation.remainingQuantityAfterAllocation}</div>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-500">
                                        Нет FEFO-деталей для этой позиции.
                                      </div>
                                    )}
                                  </div>
                                )
                              })}
                            </div>

                            {!allMaterialsReady && (
                              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                                <AlertTriangle className="mr-2 inline-block h-4 w-4" />
                                FEFO-план показывает дефицит. Задание нельзя закрыть до пополнения склада.
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                            Для этого задания нет флористических позиций, которые требуют FEFO-потребления.
                          </div>
                        )}
                      </>
                    )}
                  </CardContent>
                </Card>

                <Card className="border-slate-200 bg-white/90 shadow-sm">
                  <CardHeader className="border-b border-slate-100">
                    <CardTitle className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-slate-600" />
                      Сигналы склада
                    </CardTitle>
                    <CardDescription>Текущий риск списаний и уценки по календарю свежести</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Просрочено</div>
                      <div className="mt-2 text-xl font-semibold text-slate-900">{freshnessStats?.expiredItems || 0}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Критично</div>
                      <div className="mt-2 text-xl font-semibold text-slate-900">{freshnessStats?.criticalItems || 0}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Нужна скидка</div>
                      <div className="mt-2 text-xl font-semibold text-slate-900">{freshnessStats?.itemsRequiringDiscount || 0}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">На списание</div>
                      <div className="mt-2 text-xl font-semibold text-slate-900">{freshnessStats?.itemsExpiringSoon || 0}</div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}