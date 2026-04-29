"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts"
import { TrendingUp, DollarSign, CreditCard, Wallet, FileText, Download, Loader2, RefreshCw, ShoppingCart } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useOrders, useOrderStatistics } from "@/hooks/use-orders"
import { useToast } from "@/hooks/use-toast"
import { getAuthHeaders } from "@/lib/api/config"
import { OrderDto, OrderStatus } from "@/lib/api/types"
import * as ordersApi from "@/lib/api/orders"

const STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: "Новый",
  CONFIRMED: "Подтверждён",
  IN_PROGRESS: "В работе",
  READY: "Готов",
  OUT_FOR_DELIVERY: "В доставке",
  DELIVERED: "Доставлен",
  CANCELLED: "Отменён",
  RETURNED: "Возвращён",
}

export default function FinancePage() {
  const [isExportOpen, setIsExportOpen] = useState(false)
  const [isReportOpen, setIsReportOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [selectedPeriod, setSelectedPeriod] = useState("month")
  const { toast } = useToast()

  const [reportStartDate, setReportStartDate] = useState(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 1)
    return d.toISOString().split("T")[0]
  })
  const [reportEndDate, setReportEndDate] = useState(() => new Date().toISOString().split("T")[0])

  // Real data hooks
  const { data: ordersPage, loading: ordersLoading, refetch: refetchOrders } = useOrders({ page: 0, size: 1000 })
  const { data: stats, loading: statsLoading } = useOrderStatistics()
  const [dateRangeOrders, setDateRangeOrders] = useState<OrderDto[]>([])
  const [rangeLoading, setRangeLoading] = useState(false)

  // Get date range for selected period
  const getDateRange = useCallback(() => {
    const now = new Date()
    let start: Date
    switch (selectedPeriod) {
      case "week":
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7)
        break
      case "quarter":
        start = new Date(now.getFullYear(), now.getMonth() - 3, 1)
        break
      case "year":
        start = new Date(now.getFullYear(), 0, 1)
        break
      default:
        start = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())
        break
    }
    return {
      startDate: start.toISOString().split("T")[0],
      endDate: now.toISOString().split("T")[0],
    }
  }, [selectedPeriod])

  useEffect(() => {
    const fetch = async () => {
      setRangeLoading(true)
      try {
        const { startDate, endDate } = getDateRange()
        const data = await ordersApi.getOrdersByDateRange(startDate, endDate)
        setDateRangeOrders(data)
      } catch {
        setDateRangeOrders(ordersPage?.content || [])
      } finally {
        setRangeLoading(false)
      }
    }
    fetch()
  }, [selectedPeriod, getDateRange, ordersPage])

  const allOrders = dateRangeOrders.length > 0 ? dateRangeOrders : (ordersPage?.content || [])
  const isLoading = ordersLoading || statsLoading || rangeLoading

  // Compute financial metrics from real data
  const finance = useMemo(() => {
    const completed = allOrders.filter(o => o.status === "DELIVERED")
    const cancelled = allOrders.filter(o => o.status === "CANCELLED")
    const totalRevenue = completed.reduce((sum, o) => sum + o.finalAmount, 0)
    const totalOrders = allOrders.length
    const avgCheck = completed.length > 0 ? Math.round(totalRevenue / completed.length) : 0

    // Group by month for chart
    const monthNames = ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"]
    const monthlyMap = new Map<string, { revenue: number; orders: number }>()

    allOrders.forEach((order) => {
      const d = new Date(order.createdAt)
      const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`
      if (!monthlyMap.has(key)) monthlyMap.set(key, { revenue: 0, orders: 0 })
      const entry = monthlyMap.get(key)!
      if (order.status === "DELIVERED") entry.revenue += order.finalAmount
      entry.orders += 1
    })

    const monthlyData = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, data]) => ({
        month: monthNames[parseInt(key.split("-")[1])],
        revenue: data.revenue,
        orders: data.orders,
      }))

    // Product/category breakdown as "expense categories proxy"
    const productRevenue = new Map<string, number>()
    allOrders.forEach((order) => {
      order.items?.forEach((item) => {
        const name = item.productName
        productRevenue.set(name, (productRevenue.get(name) || 0) + item.totalPrice)
      })
    })

    const PIE_COLORS = ["#9b8ce8", "#a78bfa", "#c4b5fd", "#ddd6fe", "#ede9fe"]
    const revenueByProduct = Array.from(productRevenue.entries())
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([name, value], idx) => ({
        name,
        value,
        color: PIE_COLORS[idx % PIE_COLORS.length],
      }))

    // Recent transactions = recent orders as financial operations
    const recentTx = [...allOrders]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10)
      .map((o) => ({
        id: o.id,
        type: o.status === "CANCELLED" || o.status === "RETURNED" ? "Возврат" : "Доход",
        description: `Заказ #${o.orderNumber} — ${o.customerName}`,
        amount: o.status === "CANCELLED" || o.status === "RETURNED" ? -o.finalAmount : o.finalAmount,
        date: new Date(o.createdAt).toLocaleString("ru-RU"),
        status: STATUS_LABELS[o.status] || o.status,
        orderStatus: o.status,
      }))

    return { totalRevenue, totalOrders, avgCheck, completedCount: completed.length, cancelledCount: cancelled.length, monthlyData, revenueByProduct, recentTx }
  }, [allOrders])

  const formatCurrency = (n: number) =>
    new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", minimumFractionDigits: 0 }).format(n)

  const downloadReport = async (type: "pdf" | "excel") => {
    setIsExporting(true)
    try {
      const url = type === "pdf"
        ? `/api/reports/financial/pdf?startDate=${reportStartDate}&endDate=${reportEndDate}`
        : `/api/reports/orders/excel?startDate=${reportStartDate}&endDate=${reportEndDate}`
      const response = await fetch(url, { headers: getAuthHeaders() })
      if (!response.ok) throw new Error("Ошибка генерации отчёта")
      const blob = await response.blob()
      const a = document.createElement("a")
      a.href = URL.createObjectURL(blob)
      a.download = type === "pdf"
        ? `financial_report_${reportStartDate}_${reportEndDate}.pdf`
        : `orders_${reportStartDate}_${reportEndDate}.xlsx`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(a.href)
      setIsExportOpen(false)
      toast({ title: "Отчёт скачан" })
    } catch {
      toast({ title: "Ошибка при генерации отчёта", variant: "destructive" })
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <ProtectedRoute allowedRoles={["ADMIN"]}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 overflow-x-hidden px-4 py-4 space-y-4 sm:px-6 sm:py-6 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-balance">Финансы и отчеты</h1>
                <p className="text-muted-foreground">Данные загружены из базы заказов</p>
              </div>
              <div className="flex gap-2">
                <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="week">За неделю</SelectItem>
                    <SelectItem value="month">За месяц</SelectItem>
                    <SelectItem value="quarter">За квартал</SelectItem>
                    <SelectItem value="year">За год</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" onClick={() => setIsExportOpen(true)}>
                  <Download className="w-4 h-4 mr-2" />
                  Экспорт
                </Button>
                <Button className="bg-primary hover:bg-primary/90" onClick={() => setIsReportOpen(true)}>
                  <FileText className="w-4 h-4 mr-2" />
                  Создать отчет
                </Button>
                <Button variant="outline" size="sm" onClick={() => refetchOrders()}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Финансовая статистика */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Общая выручка</CardTitle>
                  <DollarSign className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                    <>
                      <div className="text-2xl font-bold text-green-600">
                        {formatCurrency(stats?.totalRevenue || finance.totalRevenue)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {finance.completedCount} выполненных заказов
                      </p>
                    </>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Всего заказов</CardTitle>
                  <ShoppingCart className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                    <>
                      <div className="text-2xl font-bold text-blue-600">
                        {stats?.totalOrders || finance.totalOrders}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Сегодня: {stats?.ordersToday || 0}
                      </p>
                    </>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Средний чек</CardTitle>
                  <Wallet className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                    <>
                      <div className="text-2xl font-bold text-primary">
                        {formatCurrency(stats?.averageOrderValue || finance.avgCheck)}
                      </div>
                      <p className="text-xs text-muted-foreground">Данные из API</p>
                    </>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Отменённые</CardTitle>
                  <CreditCard className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                  {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                    <>
                      <div className="text-2xl font-bold text-red-600">
                        {stats?.cancelledOrders || finance.cancelledCount}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Выполнено: {stats?.completedOrders || finance.completedCount}
                      </p>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Графики */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Выручка по месяцам</CardTitle>
                  <CardDescription>Сумма выполненных заказов</CardDescription>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="flex justify-center h-[300px] items-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
                  ) : finance.monthlyData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={finance.monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis tickFormatter={(v) => `₽${(v / 1000).toFixed(0)}k`} />
                        <Tooltip formatter={(value: number) => [formatCurrency(value), "Выручка"]} />
                        <Area type="monotone" dataKey="revenue" stroke="#9b8ce8" fill="#9b8ce8" fillOpacity={0.3} />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-muted-foreground text-center py-12">Нет данных за выбранный период</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Структура выручки по товарам</CardTitle>
                  <CardDescription>Топ-5 товаров по выручке</CardDescription>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="flex justify-center h-[300px] items-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
                  ) : finance.revenueByProduct.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={finance.revenueByProduct}
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {finance.revenueByProduct.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => [formatCurrency(value), "Выручка"]} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-muted-foreground text-center py-12">Нет данных</p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Последние операции */}
            <Card>
              <CardHeader>
                <CardTitle>Последние операции</CardTitle>
                <CardDescription>Финансовые операции на основе заказов</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin" /></div>
                ) : (
                  <div className="rounded-md border">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b bg-muted/50">
                            <th className="h-12 px-4 text-left align-middle font-medium">Тип</th>
                            <th className="h-12 px-4 text-left align-middle font-medium">Описание</th>
                            <th className="h-12 px-4 text-left align-middle font-medium">Сумма</th>
                            <th className="h-12 px-4 text-left align-middle font-medium">Дата</th>
                            <th className="h-12 px-4 text-left align-middle font-medium">Статус</th>
                          </tr>
                        </thead>
                        <tbody>
                          {finance.recentTx.map((tx) => (
                            <tr key={tx.id} className="border-b hover:bg-muted/50">
                              <td className="p-4">
                                <Badge className={tx.type === "Доход" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                                  {tx.type}
                                </Badge>
                              </td>
                              <td className="p-4">{tx.description}</td>
                              <td className={`p-4 font-medium ${tx.amount >= 0 ? "text-green-600" : "text-red-600"}`}>
                                {tx.amount >= 0 ? "+" : ""}
                                {formatCurrency(Math.abs(tx.amount))}
                              </td>
                              <td className="p-4 text-muted-foreground">{tx.date}</td>
                              <td className="p-4">
                                <Badge variant="secondary">{tx.status}</Badge>
                              </td>
                            </tr>
                          ))}
                          {finance.recentTx.length === 0 && (
                            <tr>
                              <td colSpan={5} className="p-4 text-center text-muted-foreground">
                                Нет операций за выбранный период
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </main>
        </div>
      </div>

      {/* Export Dialog */}
      <Dialog open={isExportOpen} onOpenChange={setIsExportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Экспорт финансовых данных</DialogTitle>
            <DialogDescription>Выберите период и формат для экспорта</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Дата начала</Label>
                <Input type="date" value={reportStartDate} onChange={(e) => setReportStartDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Дата окончания</Label>
                <Input type="date" value={reportEndDate} onChange={(e) => setReportEndDate(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">Скачать отчёт:</h4>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => downloadReport("pdf")} disabled={isExporting} className="flex-1">
                  {isExporting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileText className="w-4 h-4 mr-2" />}
                  Финансовый (PDF)
                </Button>
                <Button variant="outline" onClick={() => downloadReport("excel")} disabled={isExporting} className="flex-1">
                  {isExporting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                  Заказы (Excel)
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Report Dialog */}
      <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Создать финансовый отчёт</DialogTitle>
            <DialogDescription>Выберите период для генерации отчёта в PDF</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Дата начала</Label>
                <Input type="date" value={reportStartDate} onChange={(e) => setReportStartDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Дата окончания</Label>
                <Input type="date" value={reportEndDate} onChange={(e) => setReportEndDate(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">Быстрый выбор периода:</h4>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => {
                  const now = new Date()
                  setReportStartDate(new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0])
                  setReportEndDate(now.toISOString().split("T")[0])
                }}>Текущий месяц</Button>
                <Button variant="outline" size="sm" onClick={() => {
                  const now = new Date()
                  const q = Math.floor(now.getMonth() / 3) * 3
                  setReportStartDate(new Date(now.getFullYear(), q, 1).toISOString().split("T")[0])
                  setReportEndDate(now.toISOString().split("T")[0])
                }}>Квартал</Button>
                <Button variant="outline" size="sm" onClick={() => {
                  const now = new Date()
                  setReportStartDate(new Date(now.getFullYear(), 0, 1).toISOString().split("T")[0])
                  setReportEndDate(now.toISOString().split("T")[0])
                }}>Год</Button>
              </div>
            </div>
            <Button
              className="w-full bg-primary hover:bg-primary/90"
              onClick={() => { downloadReport("pdf"); setIsReportOpen(false) }}
              disabled={isExporting}
            >
              {isExporting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileText className="w-4 h-4 mr-2" />}
              Сформировать PDF-отчёт
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  )
}
