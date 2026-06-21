  "use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { AlertTriangle, TrendingDown, Trash2, Package, Clock, DollarSign, RefreshCw, Tag, Loader2, Brain, Sparkles, History, QrCode, Pencil, Check } from "lucide-react"
import { QrScannerDialog } from "@/components/qr-scanner-dialog"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { useFreshnessCalendar, useFreshnessStats, useFreshnessMutations } from "@/hooks/use-freshness"
import { FreshnessStatus, FreshnessTraceDto } from "@/lib/api/types"
import { useToast } from "@/hooks/use-toast"
import { getFreshnessById, getFreshnessTrace, applyDiscount, getPricingExplanation, type MlDiscountResult, type ShapExplainResult } from "@/lib/api/freshness"

const getStatusColor = (status: FreshnessStatus) => {
  switch (status) {
    case "FRESH":
      return "bg-green-100 text-green-800 border-green-200"
    case "GOOD":
      return "bg-blue-100 text-blue-800 border-blue-200"
    case "FAIR":
      return "bg-yellow-100 text-yellow-800 border-yellow-200"
    case "POOR":
      return "bg-orange-100 text-orange-800 border-orange-200"
    case "CRITICAL":
      return "bg-red-100 text-red-800 border-red-200"
    case "EXPIRED":
      return "bg-gray-100 text-gray-800 border-gray-200"
    default:
      return "bg-gray-100 text-gray-800 border-gray-200"
  }
}

const getStatusText = (status: FreshnessStatus) => {
  const statusMap = {
    FRESH: "Свежий",
    GOOD: "Хорошее состояние",
    FAIR: "Требует внимания",
    POOR: "Плохое состояние",
    CRITICAL: "Критическое состояние",
    EXPIRED: "Просрочен"
  }
  return statusMap[status] || status
}

const getMlExplanation = (result: MlDiscountResult) => {
  const rawPrediction = result.features_used?.raw_ml_prediction
  const policyFloor = result.features_used?.policy_floor
  const floorWeight = result.features_used?.floor_weight
  const deltaVsRules = result.optimal_discount - result.rule_based_discount
  const details: string[] = []

  if (typeof rawPrediction === "number") {
    details.push(`raw ${rawPrediction.toFixed(1)}%`)
  }

  if (typeof policyFloor === "number") {
    details.push(`floor ${policyFloor.toFixed(1)}%`)
  }

  if (typeof floorWeight === "number") {
    details.push(`w ${floorWeight.toFixed(2)}`)
  }

  details.push(`Δ vs rules ${deltaVsRules >= 0 ? "+" : ""}${deltaVsRules}%`)

  return details.join(" · ")
}

export default function FreshnessCalendar() {
  const [selectedStatus, setSelectedStatus] = useState<string>("all")
  const { toast } = useToast()

  const [mlResults, setMlResults] = useState<Record<number, MlDiscountResult>>({})
  const [shapResults, setShapResults] = useState<Record<number, ShapExplainResult>>({})
  const [manualDiscounts, setManualDiscounts] = useState<Record<number, string>>({})
  const [traceData, setTraceData] = useState<FreshnessTraceDto | null>(null)
  const [traceLoading, setTraceLoading] = useState(false)
  const [traceError, setTraceError] = useState<string | null>(null)
  const [scannerOpen, setScannerOpen] = useState(false)

  const { data: items, loading, error, refetch, updateItem } = useFreshnessCalendar()
  const { data: stats, loading: statsLoading, refetch: refetchStats } = useFreshnessStats()
  const { applyRecommendedDiscount, applyMlDiscount, writeOff, loading: mutationLoading } = useFreshnessMutations()

  const filteredItems = useMemo(() => items.filter((item) => {
    const statusMatch = selectedStatus === "all" || item.freshnessStatus === selectedStatus
    return statusMatch
  }), [items, selectedStatus])

  // Группировка партий по цветку
  const groupedByFlower = useMemo(() => filteredItems.reduce<Record<string, { flowerId: number; flowerName: string; batches: typeof filteredItems }>>((acc, item) => {
    const key = String(item.flowerId)
    if (!acc[key]) {
      acc[key] = { flowerId: item.flowerId, flowerName: item.flowerName || `Цветок #${item.flowerId}`, batches: [] }
    }
    acc[key].batches.push(item)
    return acc
  }, {}), [filteredItems])

  const flowerGroups = useMemo(() => Object.values(groupedByFlower).sort((a, b) => a.flowerName.localeCompare(b.flowerName)), [groupedByFlower])

  const statuses: FreshnessStatus[] = ["FRESH", "GOOD", "FAIR", "POOR", "CRITICAL", "EXPIRED"]

  const handleApplyDiscount = async (id: number, itemName: string) => {
    const success = await applyRecommendedDiscount(id)
    if (success) {
      toast({
        title: "Скидка применена",
        description: `Рекомендуемая скидка применена к партии: ${itemName}`,
      })
      try { const updated = await getFreshnessById(id); updateItem(updated) } catch { refetch() }
      refetchStats()
    } else {
      toast({
        title: "Ошибка",
        description: "Не удалось применить скидку",
        variant: "destructive",
      })
    }
  }

  const handleApplyMlDiscount = async (id: number, itemName: string) => {
    const result = await applyMlDiscount(id)
    if (result) {
      if (result.source === "rule-based-fallback") {
        toast({
          title: "ML-сервис недоступен",
          description: "Применены правила (fallback). Скидка установлена.",
        })
      } else {
        setMlResults(prev => ({ ...prev, [id]: result }))
        try {
          const f = result.features_used
          const explain = await getPricingExplanation(
            Number(f?.freshness_pct ?? 50),
            Number(f?.days_remaining ?? 3),
            Number(f?.stock_quantity ?? 50),
            String(f?.flower_category ?? 'ROSE')
          )
          setShapResults(prev => ({ ...prev, [id]: explain }))
        } catch { /* SHAP explain is optional */ }
        toast({
          title: `ML-скидка: ${result.optimal_discount}%`,
          description: `Правила: ${result.rule_based_discount}% | Модель: ${result.model_name}`,
        })
      }
      try { const updated = await getFreshnessById(id); updateItem(updated) } catch { refetch() }
      refetchStats()
    } else {
      toast({
        title: "Ошибка",
        description: "Не удалось получить ML-скидку",
        variant: "destructive",
      })
    }
  }

  const handleWriteOff = async (id: number, itemName: string) => {
    if (!confirm(`Списать партию "${itemName}"? Это действие нельзя отменить.`)) return
    
    const success = await writeOff(id, "Истек срок годности")
    if (success) {
      toast({
        title: "Партия списана",
        description: `Партия "${itemName}" была списана`,
      })
      refetch()
      refetchStats()
    } else {
      toast({
        title: "Ошибка",
        description: "Не удалось списать партию",
        variant: "destructive",
      })
    }
  }

  const handleApplyManualDiscount = async (id: number, pct: number, itemName: string) => {
    if (pct < 0 || pct > 60) return
    try {
      await applyDiscount(id, pct)
      toast({ title: `Скидка ${pct}% установлена`, description: `Ручная скидка применена к: ${itemName}` })
      setManualDiscounts(prev => { const n = { ...prev }; delete n[id]; return n })
      try { const updated = await getFreshnessById(id); updateItem(updated) } catch { refetch() }
      refetchStats()
    } catch {
      toast({ title: "Ошибка", description: "Не удалось установить скидку", variant: "destructive" })
    }
  }

  const handleLoadTrace = async (id: number) => {
    if (!id) return

    setTraceLoading(true)
    setTraceError(null)

    try {
      const result = await getFreshnessTrace(id)
      setTraceData(result)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Не удалось загрузить трассировку партии"
      setTraceError(message)
      toast({
        title: "Ошибка",
        description: message,
        variant: "destructive",
      })
    } finally {
      setTraceLoading(false)
    }
  }

  // Спиннер теперь гарантированно показывается ТОЛЬКО один раз при первой загрузке страницы,
  // чтобы интерфейс не пропадал и скролл не сбрасывался.
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  useEffect(() => {
    if (!loading && !statsLoading) {
      setInitialLoadDone(true);
    }
  }, [loading, statsLoading]);

  // Показывать лоадер только если первичное скачивание еще не завершено
  const showLoader = !initialLoadDone && (loading || statsLoading);

  if (showLoader) {
    return (
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Loader2 className="h-12 w-12 animate-spin text-purple-600 mx-auto mb-4" />
              <p className="text-gray-600">Загрузка календаря свежести...</p>
            </div>
          </main>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 flex items-center justify-center">
            <Card className="max-w-md">
              <CardHeader>
                <CardTitle>Ошибка загрузки</CardTitle>
                <CardDescription>Не удалось загрузить данные календаря свежести</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-red-600">{error.message}</p>
                <Button onClick={() => { refetch(); refetchStats(); }} className="w-full">
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Попробовать снова
                </Button>
              </CardContent>
            </Card>
          </main>
        </div>
      </div>
    )
  }

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
    <div className="flex min-h-screen bg-background">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col">
        <DashboardHeader />
        <main className="flex-1 overflow-x-hidden px-4 py-4 space-y-4 sm:px-6 sm:py-6 sm:space-y-6">

          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Календарь свежести товаров</h1>
              <p className="text-gray-600">Отслеживание жизненного цикла и срока годности цветов</p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setScannerOpen(true)}
                className="gap-2"
              >
                <QrCode className="h-4 w-4" />
                Сканировать QR
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.preventDefault();
                  refetch();
                  refetchStats();
                }}
                className="gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Обновить
              </Button>
            </div>
          </div>

          <QrScannerDialog open={scannerOpen} onOpenChange={setScannerOpen} />

          {/* Статистические карточки */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
            <Card className="border-purple-100">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Всего товаров</CardTitle>
                <Package className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-700">{stats?.totalItems || 0}</div>
                <p className="text-xs text-gray-600">единиц в наличии</p>
              </CardContent>
            </Card>

            <Card className="border-red-100">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Просроченные</CardTitle>
                <AlertTriangle className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-700">{stats?.expiredItems || 0}</div>
                <p className="text-xs text-gray-600">требуют утилизации</p>
              </CardContent>
            </Card>

            <Card className="border-orange-100">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Критические</CardTitle>
                <Clock className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-700">{stats?.criticalItems || 0}</div>
                <p className="text-xs text-gray-600">срочная распродажа</p>
              </CardContent>
            </Card>

            <Card className="border-yellow-100">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Потенциальные потери</CardTitle>
                <DollarSign className="h-4 w-4 text-yellow-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-700">
                  {(stats?.potentialLoss || 0).toLocaleString()} ₽
                </div>
                <p className="text-xs text-gray-600">от просроченных товаров</p>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="calendar" className="space-y-6">
            <TabsList>
              <TabsTrigger value="calendar">Календарь свежести</TabsTrigger>
              <TabsTrigger value="alerts">Уведомления</TabsTrigger>
              <TabsTrigger value="analytics">Аналитика потерь</TabsTrigger>
            </TabsList>

            <TabsContent value="calendar" className="space-y-6">
              {/* Фильтры */}
              <Card className="border-purple-100">
                <CardHeader>
                  <CardTitle>Фильтры</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4">
                    <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="Все состояния" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Все состояния</SelectItem>
                        {statuses.map((status) => (
                          <SelectItem key={status} value={status}>
                            {getStatusText(status)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200">
                <CardHeader className="flex flex-row items-start justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <History className="h-5 w-5 text-purple-600" />
                      Трассировка партии
                    </CardTitle>
                    <CardDescription>История резерва, потребления и списания по выбранной партии</CardDescription>
                  </div>
                  {traceData ? (
                    <Badge className={`${getStatusColor(traceData.freshnessStatus)} border`}>
                      {getStatusText(traceData.freshnessStatus)}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="border-dashed">Партия не выбрана</Badge>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  {traceLoading ? (
                    <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-sm text-gray-500">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Загружаем трассировку партии...
                    </div>
                  ) : traceError ? (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                      {traceError}
                    </div>
                  ) : traceData ? (
                    <div className="space-y-4">
                      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                        <div className="rounded-lg border bg-muted/20 p-3">
                          <p className="text-xs text-gray-500">Поступило</p>
                          <p className="mt-1 text-2xl font-bold">{traceData.receivedQuantity}</p>
                        </div>
                        <div className="rounded-lg border bg-muted/20 p-3">
                          <p className="text-xs text-gray-500">Зарезервировано</p>
                          <p className="mt-1 text-2xl font-bold">{traceData.reservedQuantity}</p>
                        </div>
                        <div className="rounded-lg border bg-muted/20 p-3">
                          <p className="text-xs text-gray-500">Доступно</p>
                          <p className="mt-1 text-2xl font-bold">{traceData.availableQuantity}</p>
                        </div>
                        <div className="rounded-lg border bg-muted/20 p-3">
                          <p className="text-xs text-gray-500">Списано / потреблено</p>
                          <p className="mt-1 text-2xl font-bold">
                            {(traceData.writtenOffQuantity || 0) + (traceData.consumedQuantity || 0)}
                          </p>
                        </div>
                      </div>

                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="rounded-lg border bg-muted/20 p-3 text-sm">
                          <p className="text-xs text-gray-500">Партия</p>
                          <p className="mt-1 font-semibold">{traceData.batchNumber}</p>
                          <p className="text-xs text-gray-500">Цветок: {traceData.flowerName || `#${traceData.flowerId}`}</p>
                          {traceData.sourceReference && (
                            <p className="text-xs text-gray-500">Источник: {traceData.sourceReference}</p>
                          )}
                        </div>
                        <div className="rounded-lg border bg-muted/20 p-3 text-sm">
                          <p className="text-xs text-gray-500">Жизненный цикл</p>
                          <p className="mt-1 font-semibold">{traceData.lifecycleStatus}</p>
                          <p className="text-xs text-gray-500">
                            Годен до: {traceData.expiryDate ? new Date(traceData.expiryDate).toLocaleDateString("ru-RU") : "—"}
                          </p>
                          <p className="text-xs text-gray-500">
                            Закрыта: {traceData.closedAt ? new Date(traceData.closedAt).toLocaleString("ru-RU") : "—"}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-lg border bg-muted/20 p-3">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-xs text-gray-500">События</p>
                          <span className="text-xs text-gray-500">{traceData.events.length} записей</span>
                        </div>
                        <div className="mt-3 space-y-2">
                          {traceData.events.length > 0 ? (
                            traceData.events.map((event, index) => (
                              <div key={`${traceData.id}-${index}`} className="rounded-md bg-white px-3 py-2 text-sm text-gray-700">
                                {event}
                              </div>
                            ))
                          ) : (
                            <p className="text-sm text-gray-500">События не найдены</p>
                          )}
                        </div>
                      </div>

                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="rounded-lg border bg-muted/20 p-3 text-sm font-mono">
                          <p className="text-xs font-sans text-gray-500">QR</p>
                          <p className="mt-1 break-all">{traceData.qrCodeValue || "—"}</p>
                        </div>
                        <div className="rounded-lg border bg-muted/20 p-3 text-sm font-mono">
                          <p className="text-xs font-sans text-gray-500">Штрихкод</p>
                          <p className="mt-1 break-all">{traceData.barcodeValue || "—"}</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed p-6 text-sm text-gray-500">
                      Нажмите на номер партии или выберите её из таблицы, чтобы увидеть историю резерва и списания.
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Список товаров — сгруппировано по цветкам */}
              <div className="space-y-6">
                {flowerGroups.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center text-gray-500">
                      Нет данных для отображения. Измените фильтры или добавьте новые партии товаров.
                    </CardContent>
                  </Card>
                ) : (
                  flowerGroups.map((group) => {
                    const totalQty = group.batches.reduce((s, b) => s + b.quantity, 0)
                    const avgFreshness = group.batches.length > 0
                      ? Math.round(group.batches.reduce((s, b) => s + (b.freshnessPercentage || 0), 0) / group.batches.length)
                      : 0
                    const expiredCount = group.batches.filter(b => b.freshnessStatus === 'EXPIRED').length
                    const criticalCount = group.batches.filter(b => b.freshnessStatus === 'CRITICAL').length

                    return (
                      <Card key={group.flowerId} className="border-purple-100 hover:shadow-lg transition-shadow">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <CardTitle className="text-xl">{group.flowerName}</CardTitle>
                              <CardDescription>
                                {group.batches.length} {group.batches.length === 1 ? 'партия' : group.batches.length < 5 ? 'партии' : 'партий'} • {totalQty} шт всего
                                {expiredCount > 0 && <span className="text-red-600 ml-2">• {expiredCount} проср.</span>}
                                {criticalCount > 0 && <span className="text-orange-600 ml-2">• {criticalCount} крит.</span>}
                              </CardDescription>
                            </div>
                            <div className="text-right">
                              <div className="text-sm text-gray-500">Средняя свежесть</div>
                              <div className={`text-2xl font-bold ${avgFreshness > 70 ? 'text-green-600' : avgFreshness > 40 ? 'text-yellow-600' : avgFreshness > 10 ? 'text-orange-600' : 'text-red-600'}`}>
                                {avgFreshness}%
                              </div>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {/* Таблица партий */}
                          <div className="rounded-md border">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="border-b bg-muted/30">
                                  <th className="text-left p-2 font-medium">Партия</th>
                                  <th className="text-left p-2 font-medium">Кол-во</th>
                                  <th className="text-left p-2 font-medium">Поступление</th>
                                  <th className="text-left p-2 font-medium">Годен до</th>
                                  <th className="text-left p-2 font-medium">Свежесть</th>
                                  <th className="text-left p-2 font-medium">Статус</th>
                                  <th className="text-left p-2 font-medium">Скидка</th>
                                  <th className="text-left p-2 font-medium">Действия</th>
                                </tr>
                              </thead>
                              <tbody>
                                {group.batches
                                  .sort((a, b) => (b.freshnessPercentage || 0) - (a.freshnessPercentage || 0))
                                  .map((item) => {
                                  const freshness = item.freshnessPercentage || 0
                                  const freshnessColor = freshness > 70 ? 'text-green-700' : freshness > 40 ? 'text-yellow-700' : freshness > 10 ? 'text-orange-700' : 'text-red-700'
                                  return (
                                    <tr key={item.id || item.batchNumber} className="border-b last:border-0 hover:bg-muted/20">
                                      <td className="p-2 font-mono text-xs">
                                        <Link
                                          href={`/inventory/batch/${encodeURIComponent(item.batchNumber)}`}
                                          className="text-purple-700 hover:underline"
                                        >
                                          {item.batchNumber}
                                        </Link>
                                      </td>
                                      <td className="p-2">{item.quantity} шт</td>
                                      <td className="p-2">{new Date(item.deliveryDate).toLocaleDateString("ru-RU")}</td>
                                      <td className="p-2">{new Date(item.expiryDate).toLocaleDateString("ru-RU")}</td>
                                      <td className="p-2">
                                        <div className="flex items-center gap-2">
                                          <Progress value={freshness} className="h-1.5 w-16" />
                                          <span className={`font-bold ${freshnessColor}`}>{freshness}%</span>
                                        </div>
                                      </td>
                                      <td className="p-2">
                                        <Badge className={`${getStatusColor(item.freshnessStatus)} border text-xs`}>
                                          {getStatusText(item.freshnessStatus)}
                                        </Badge>
                                      </td>
                                      <td className="p-2">
                                        {(item.discountPercentage ?? 0) > 0
                                          ? <Badge className="bg-green-100 text-green-800 text-xs">−{item.discountPercentage}%</Badge>
                                          : <span className="text-gray-400">—</span>}
                                      </td>
                                      <td className="p-2">
                                        {item.freshnessStatus === "EXPIRED" ? (
                                          <div className="flex gap-1">
                                            <Button
                                              type="button"
                                              onClick={(e) => {
                                                e.preventDefault();
                                                if (mutationLoading) return;
                                                handleWriteOff(item.id!, item.flowerName || '');
                                              }}
                                              disabled={mutationLoading}
                                              size="sm"
                                              variant="outline"
                                              className="h-7 text-xs text-red-700 border-red-300 hover:bg-red-100"
                                            >
                                              <Trash2 className="h-3 w-3 mr-1" />
                                              Списать
                                            </Button>
                                          </div>
                                        ) : (
                                          <div className="flex flex-wrap gap-1 items-center">
                                            <Button
                                              type="button"
                                              onClick={(e) => {
                                                e.preventDefault();
                                                if (mutationLoading) return;
                                                handleApplyDiscount(item.id!, item.flowerName || '');
                                              }}
                                              disabled={mutationLoading}
                                              size="sm"
                                              variant="outline"
                                              className="h-7 text-xs"
                                              title="Применить рекомендованную скидку"
                                            >
                                              <Tag className="h-3 w-3 mr-1" />
                                              {item.recommendedDiscount || 0}%
                                            </Button>
                                            <Button
                                              type="button"
                                              onClick={(e) => {
                                                e.preventDefault();
                                                if (mutationLoading) return;
                                                handleApplyMlDiscount(item.id!, item.flowerName || '');
                                              }}
                                              disabled={mutationLoading}
                                              size="sm"
                                              className={`h-7 text-xs ${mutationLoading ? 'opacity-50 cursor-not-allowed' : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white'}`}
                                              title="Применить ML-скидку"
                                            >
                                              <Sparkles className="h-3 w-3 mr-1" />
                                              ML
                                            </Button>
                                            <div className="flex items-center gap-0.5">
                                              <Input
                                                type="number"
                                                min={0}
                                                max={60}
                                                value={manualDiscounts[item.id!] ?? ''}
                                                onChange={(e) => setManualDiscounts(prev => ({ ...prev, [item.id!]: e.target.value }))}
                                                className="h-7 w-14 text-xs px-1.5"
                                                placeholder="%"
                                                title="Ввести скидку вручную"
                                              />
                                              <Button
                                                type="button"
                                                onClick={(e) => {
                                                  e.preventDefault();
                                                  const pct = parseInt(manualDiscounts[item.id!] ?? '')
                                                  if (isNaN(pct)) return
                                                  handleApplyManualDiscount(item.id!, pct, item.flowerName || '')
                                                }}
                                                disabled={mutationLoading || !manualDiscounts[item.id!]}
                                                size="sm"
                                                variant="outline"
                                                className="h-7 w-7 p-0"
                                                title="Применить скидку"
                                              >
                                                <Check className="h-3 w-3 text-green-600" />
                                              </Button>
                                            </div>
                                          </div>
                                        )}
                                      </td>
                                    </tr>
                                  )
                                })}
                              </tbody>
                            </table>
                          </div>

                          {/* ML результаты для партий этого цветка */}
                          {group.batches.some(b => mlResults[b.id!]) && (
                            <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg p-3 space-y-2">
                              <div className="flex items-center gap-2">
                                <Brain className="h-4 w-4 text-purple-600" />
                                <span className="text-sm font-medium text-purple-800">Результаты ML-модели</span>
                                <span className="text-xs text-purple-500 ml-1">— SHAP: факторы влияния на скидку</span>
                              </div>
                              {group.batches.filter(b => mlResults[b.id!]).map(b => {
                                const ml = mlResults[b.id!]
                                const shap = shapResults[b.id!]
                                return (
                                  <div key={b.id} className="bg-white/80 rounded-md p-2.5 text-xs space-y-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-mono text-gray-400 text-[11px]">{b.batchNumber}</span>
                                      <span className="font-bold text-purple-700 text-sm">ML {ml.optimal_discount}%</span>
                                      <span className="text-gray-400">vs правила {ml.rule_based_discount}%</span>
                                      <span className={`text-[11px] font-medium ${ml.optimal_discount - ml.rule_based_discount > 0 ? 'text-orange-500' : ml.optimal_discount - ml.rule_based_discount < 0 ? 'text-green-600' : 'text-gray-400'}`}>
                                        {ml.optimal_discount - ml.rule_based_discount >= 0 ? '+' : ''}{ml.optimal_discount - ml.rule_based_discount}%
                                      </span>
                                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-purple-300 text-purple-600">
                                        {ml.model_name}
                                      </Badge>
                                    </div>
                                    {shap?.top_factors?.length ? (
                                      <div className="space-y-1">
                                        <div className="text-[10px] font-medium text-purple-500 uppercase tracking-wide">Что повлияло</div>
                                        {shap.top_factors.slice(0, 3).map(f => {
                                          const width = Math.min(Math.abs(f.shap_value) * 7, 90)
                                          const pos = f.shap_value > 0
                                          return (
                                            <div key={f.feature} className="flex items-center gap-2">
                                              <span className="text-[11px] text-gray-500 w-32 truncate">{f.label}</span>
                                              <div className="flex items-center gap-1.5 flex-1">
                                                <div
                                                  className={`h-2 rounded-full ${pos ? 'bg-orange-400' : 'bg-green-400'}`}
                                                  style={{ width: `${width}px` }}
                                                />
                                                <span className={`text-[11px] font-semibold ${pos ? 'text-orange-600' : 'text-green-600'}`}>
                                                  {pos ? '+' : ''}{f.shap_value.toFixed(1)}%
                                                </span>
                                              </div>
                                            </div>
                                          )
                                        })}
                                      </div>
                                    ) : (
                                      <div className="text-[11px] text-purple-700/60 italic">
                                        {getMlExplanation(ml)}
                                      </div>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )
                  })
                )}
              </div>
            </TabsContent>

            <TabsContent value="alerts" className="space-y-6">
              <Card className="border-red-100">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                    Критические уведомления
                  </CardTitle>
                  <CardDescription>Товары, требующие немедленного внимания</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {filteredItems
                    .filter((item) => item.freshnessStatus === "EXPIRED" || item.freshnessStatus === "CRITICAL")
                    .map((item) => (
                      <div key={item.id} className="border-l-4 border-red-500 bg-red-50 p-4 rounded">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-medium text-red-900">{item.flowerName}</h4>
                            <p className="text-sm text-red-700">
                              {item.batchNumber} • {item.quantity} шт • Дней осталось: {item.daysRemaining}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={getStatusColor(item.freshnessStatus)}>
                              {getStatusText(item.freshnessStatus)}
                            </Badge>
                            <Button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                if (!item.id || traceLoading) return;
                                handleLoadTrace(item.id);
                              }}
                              data-disabled={traceLoading}
                              size="sm"
                              variant="outline"
                              className={`h-7 text-xs ${traceLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                              <History className="h-3 w-3 mr-1" />
                              Трасса
                            </Button>
                            <Button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                if (mutationLoading) return;
                                handleWriteOff(item.id!, item.flowerName || '');
                              }}
                              data-disabled={mutationLoading}
                              size="sm"
                              variant="outline"
                              className={`h-7 text-xs text-red-700 border-red-300 ${mutationLoading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-red-100'}`}
                            >
                              <Trash2 className="h-3 w-3 mr-1" />
                              Списать
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  {filteredItems.filter((item) => item.freshnessStatus === "EXPIRED" || item.freshnessStatus === "CRITICAL").length === 0 && (
                    <p className="text-gray-500 text-center py-8">Нет критических уведомлений</p>
                  )}
                </CardContent>
              </Card>

              <Card className="border-yellow-100">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-yellow-600" />
                    Требуют внимания
                  </CardTitle>
                  <CardDescription>Товары с приближающимся сроком годности</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {filteredItems
                    .filter((item) => item.freshnessStatus === "FAIR" || item.freshnessStatus === "POOR")
                    .map((item) => (
                      <div key={item.id} className="border-l-4 border-yellow-500 bg-yellow-50 p-4 rounded">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-medium text-yellow-900">{item.flowerName}</h4>
                            <p className="text-sm text-yellow-700">
                              {item.batchNumber} • {item.quantity} шт • Дней осталось: {item.daysRemaining}
                            </p>
                            {item.recommendedDiscount > 0 && (
                              <p className="text-xs text-yellow-600 mt-1">
                                Рекомендуемая скидка: {item.recommendedDiscount}%
                              </p>
                            )}
                          </div>
                          <Badge className={getStatusColor(item.freshnessStatus)}>
                            {getStatusText(item.freshnessStatus)}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  {filteredItems.filter((item) => item.freshnessStatus === "FAIR" || item.freshnessStatus === "POOR").length === 0 && (
                    <p className="text-gray-500 text-center py-8">Нет товаров, требующих внимания</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="analytics" className="space-y-6">
              <Card className="border-purple-100">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingDown className="h-5 w-5 text-purple-600" />
                    Анализ потенциальных потерь
                  </CardTitle>
                  <CardDescription>Оценка рисков и финансовых потерь от порчи товаров</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-lg border border-red-200">
                        <p className="text-sm text-red-700 mb-1">Просроченные товары</p>
                        <p className="text-2xl font-bold text-red-900">{(stats?.actualLoss || 0).toLocaleString()} ₽</p>
                        <p className="text-xs text-red-600 mt-1">Фактические потери</p>
                      </div>

                      <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200">
                        <p className="text-sm text-orange-700 mb-1">Критические товары</p>
                        <p className="text-2xl font-bold text-orange-900">{(stats?.criticalLoss || 0).toLocaleString()} ₽</p>
                        <p className="text-xs text-orange-600 mt-1">Риск потерь</p>
                      </div>

                      <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-4 rounded-lg border border-yellow-200">
                        <p className="text-sm text-yellow-700 mb-1">Товары с предупреждением</p>
                        <p className="text-2xl font-bold text-yellow-900">{(stats?.warningLoss || 0).toLocaleString()} ₽</p>
                        <p className="text-xs text-yellow-600 mt-1">Возможные потери</p>
                      </div>
                    </div>

                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                      <h4 className="font-medium text-purple-900 mb-2">Рекомендации по снижению потерь</h4>
                      <ul className="space-y-2 text-sm text-purple-800">
                        <li className="flex items-start gap-2">
                          <span className="text-purple-600">•</span>
                          <span>
                            Применить скидки к {filteredItems.filter((item) => item.recommendedDiscount > 0).length} партиям товаров для ускорения продаж
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-purple-600">•</span>
                          <span>
                            Списать {filteredItems.filter((item) => item.freshnessStatus === "EXPIRED").length} просроченных партий общей стоимостью {filteredItems
                              .filter((item) => item.freshnessStatus === "EXPIRED")
                              .reduce((sum, item) => sum + (item.potentialLoss || 0), 0)
                              .toLocaleString()}{" "}
                            ₽
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-purple-600">•</span>
                          <span>
                            Организовать специальные акции для {filteredItems.filter((item) => item.freshnessStatus === "CRITICAL").length} критических партий
                          </span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </div>
    </ProtectedRoute>
  )
}
