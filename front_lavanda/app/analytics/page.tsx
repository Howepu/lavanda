"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts"
import {
  TrendingUp,
  DollarSign,
  ShoppingCart,
  Package,
  Download,
  Loader2,
  RefreshCw,
  FileText,
} from "lucide-react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { useOrders, useOrderStatistics } from "@/hooks/use-orders"
import { useToast } from "@/hooks/use-toast"
import { getAuthHeaders } from "@/lib/api/config"
import { OrderDto, OrderStatus } from "@/lib/api/types"
import * as ordersApi from "@/lib/api/orders"

const STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: "Новый",
  CONFIRMED: "Подтвержден",
  IN_PROGRESS: "В работе",
  READY: "Готов",
  OUT_FOR_DELIVERY: "В доставке",
  DELIVERED: "Доставлен",
  CANCELLED: "Отменен",
  RETURNED: "Возвращен",
}

const STATUS_COLORS: Record<string, string> = {
  NEW: "#3B82F6",
  CONFIRMED: "#6366F1",
  IN_PROGRESS: "#EAB308",
  READY: "#22C55E",
  OUT_FOR_DELIVERY: "#F97316",
  DELIVERED: "#10B981",
  CANCELLED: "#EF4444",
  RETURNED: "#A855F7",
}

const PIE_COLORS = ["#9b8ce8", "#a78bfa", "#c4b5fd", "#ddd6fe", "#ede9fe", "#818cf8", "#6366f1", "#4f46e5"]

export default function AnalyticsPage() {
  const [selectedPeriod, setSelectedPeriod] = useState("month")
  const { toast } = useToast()

  // Fetch real data
  const { data: ordersPage, loading: ordersLoading, refetch: refetchOrders } = useOrders({ page: 0, size: 1000 })
  const { data: stats, loading: statsLoading } = useOrderStatistics()
  const [dateRangeOrders, setDateRangeOrders] = useState<OrderDto[]>([])
  const [rangeLoading, setRangeLoading] = useState(false)

  // Get date range based on selected period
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
      default: // month
        start = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())
        break
    }
    return {
      startDate: start.toISOString().split("T")[0],
      endDate: now.toISOString().split("T")[0],
    }
  }, [selectedPeriod])

  // Fetch orders for period
  useEffect(() => {
    const fetchRange = async () => {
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
    fetchRange()
  }, [selectedPeriod, getDateRange, ordersPage])

  const allOrders = dateRangeOrders.length > 0 ? dateRangeOrders : (ordersPage?.content || [])
  const isLoading = ordersLoading || statsLoading || rangeLoading

  // Compute analytics from real data
  const analytics = useMemo(() => {
    const completedOrders = allOrders.filter(o => o.status === "DELIVERED")
    const totalRevenue = completedOrders.reduce((sum, o) => sum + o.finalAmount, 0)
    const totalOrders = allOrders.length
    const avgCheck = totalOrders > 0 ? Math.round(totalRevenue / completedOrders.length || 0) : 0

    // Group by month for charts
    const monthlyData = new Map<string, { sales: number; orders: number }>()
    const monthNames = ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"]

    allOrders.forEach((order) => {
      const d = new Date(order.createdAt)
      const key = `${d.getFullYear()}-${d.getMonth()}`
      const label = monthNames[d.getMonth()]
      if (!monthlyData.has(key)) {
        monthlyData.set(key, { sales: 0, orders: 0 })
      }
      const entry = monthlyData.get(key)!
      if (order.status === "DELIVERED") {
        entry.sales += order.finalAmount
      }
      entry.orders += 1
    })

    const salesChartData = Array.from(monthlyData.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, data]) => ({
        month: monthNames[parseInt(key.split("-")[1])],
        sales: data.sales,
        orders: data.orders,
      }))

    // Product popularity from order items
    const productSales = new Map<string, { count: number; revenue: number }>()
    allOrders.forEach((order) => {
      order.items?.forEach((item) => {
        const existing = productSales.get(item.productName) || { count: 0, revenue: 0 }
        existing.count += item.quantity
        existing.revenue += item.totalPrice
        productSales.set(item.productName, existing)
      })
    })

    const topProducts = Array.from(productSales.entries())
      .sort(([, a], [, b]) => b.revenue - a.revenue)
      .slice(0, 5)
      .map(([name, data]) => ({ name, sales: data.count, revenue: data.revenue }))

    // Category distribution (approximate from product names)
    const categoryMap = new Map<string, number>()
    allOrders.forEach((order) => {
      order.items?.forEach((item) => {
        const cat = item.productName.split(" ")[0] || "Другое"
        categoryMap.set(cat, (categoryMap.get(cat) || 0) + item.quantity)
      })
    })
    const productCategories = Array.from(categoryMap.entries())
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([name, value], idx) => ({
        name,
        value,
        color: PIE_COLORS[idx % PIE_COLORS.length],
      }))

    // Status distribution for pie chart
    const statusDist = Object.entries(stats?.ordersByStatus || {})
      .filter(([, count]) => count > 0)
      .map(([status, count], idx) => ({
        name: STATUS_LABELS[status as OrderStatus] || status,
        value: count,
        color: STATUS_COLORS[status] || PIE_COLORS[idx % PIE_COLORS.length],
      }))

    // Recent orders
    const recentOrders = [...allOrders]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10)

    return {
      totalRevenue,
      totalOrders,
      avgCheck,
      completedCount: completedOrders.length,
      salesChartData,
      topProducts,
      productCategories,
      statusDist,
      recentOrders,
    }
  }, [allOrders, stats])

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", minimumFractionDigits: 0 }).format(amount)

  const handleExportPdf = async () => {
    try {
      const { startDate, endDate } = getDateRange()
      const response = await fetch(`/api/reports/financial/pdf?startDate=${startDate}&endDate=${endDate}`, { headers: getAuthHeaders() })
      if (!response.ok) throw new Error("Ошибка")
      const blob = await response.blob()
      const a = document.createElement("a")
      a.href = URL.createObjectURL(blob)
      a.download = `analytics_${startDate}_${endDate}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(a.href)
      toast({ title: "Отчёт скачан" })
    } catch {
      toast({ title: "Ошибка экспорта", variant: "destructive" })
    }
  }

  const handleExportExcel = async () => {
    try {
      const { startDate, endDate } = getDateRange()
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
      toast({ title: "Отчёт скачан" })
    } catch {
      toast({ title: "Ошибка экспорта", variant: "destructive" })
    }
  }

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 overflow-x-hidden px-4 py-4 space-y-4 sm:px-6 sm:py-6 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-foreground">Аналитика и отчеты</h1>
                <p className="text-muted-foreground">Подробная статистика и анализ вашего бизнеса</p>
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
                <Button variant="outline" className="gap-2" onClick={handleExportPdf}>
                  <Download className="h-4 w-4" />
                  Экспорт PDF
                </Button>
                <Button variant="outline" size="sm" onClick={() => { refetchOrders() }}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Общая выручка</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <>
                      <div className="text-2xl font-bold">{formatCurrency(analytics.totalRevenue)}</div>
                      <p className="text-xs text-muted-foreground">
                        {analytics.completedCount} выполненных заказов
                      </p>
                    </>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Всего заказов</CardTitle>
                  <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <>
                      <div className="text-2xl font-bold">{stats?.totalOrders || analytics.totalOrders}</div>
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
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <>
                      <div className="text-2xl font-bold">
                        {formatCurrency(stats?.averageOrderValue || analytics.avgCheck)}
                      </div>
                      <p className="text-xs text-muted-foreground">На основе данных API</p>
                    </>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Выполнено</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <>
                      <div className="text-2xl font-bold">{stats?.completedOrders || analytics.completedCount}</div>
                      <p className="text-xs text-muted-foreground">
                        Отменено: {stats?.cancelledOrders || 0}
                      </p>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            <Tabs defaultValue="sales" className="space-y-4">
              <TabsList>
                <TabsTrigger value="sales">Продажи</TabsTrigger>
                <TabsTrigger value="products">Товары</TabsTrigger>
                <TabsTrigger value="statuses">Статусы</TabsTrigger>
                <TabsTrigger value="reports">Отчеты</TabsTrigger>
              </TabsList>

              {/* Sales Tab */}
              <TabsContent value="sales" className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Динамика продаж</CardTitle>
                      <CardDescription>Выручка по месяцам (выполненные заказы)</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {isLoading ? (
                        <div className="flex items-center justify-center h-[300px]">
                          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                      ) : analytics.salesChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                          <AreaChart data={analytics.salesChartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="month" />
                            <YAxis tickFormatter={(v) => `₽${(v / 1000).toFixed(0)}k`} />
                            <Tooltip formatter={(value: number) => [formatCurrency(value), "Выручка"]} />
                            <Area type="monotone" dataKey="sales" stroke="#9b8ce8" fill="#9b8ce8" fillOpacity={0.3} />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <p className="text-muted-foreground text-center py-12">Нет данных за выбранный период</p>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Количество заказов</CardTitle>
                      <CardDescription>Динамика заказов по месяцам</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {isLoading ? (
                        <div className="flex items-center justify-center h-[300px]">
                          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                      ) : analytics.salesChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                          <LineChart data={analytics.salesChartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="month" />
                            <YAxis />
                            <Tooltip />
                            <Line type="monotone" dataKey="orders" stroke="#9b8ce8" strokeWidth={2} name="Заказы" />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <p className="text-muted-foreground text-center py-12">Нет данных за выбранный период</p>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Recent Orders */}
                <Card>
                  <CardHeader>
                    <CardTitle>Последние заказы</CardTitle>
                    <CardDescription>Актуальная информация из базы данных</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoading ? (
                      <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin" /></div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Номер</TableHead>
                            <TableHead>Клиент</TableHead>
                            <TableHead>Сумма</TableHead>
                            <TableHead>Статус</TableHead>
                            <TableHead>Дата</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {analytics.recentOrders.map((order) => (
                            <TableRow key={order.id}>
                              <TableCell className="font-medium">#{order.orderNumber}</TableCell>
                              <TableCell>{order.customerName}</TableCell>
                              <TableCell>{formatCurrency(order.finalAmount)}</TableCell>
                              <TableCell>
                                <Badge variant="secondary">
                                  {STATUS_LABELS[order.status] || order.status}
                                </Badge>
                              </TableCell>
                              <TableCell>{new Date(order.createdAt).toLocaleDateString("ru-RU")}</TableCell>
                            </TableRow>
                          ))}
                          {analytics.recentOrders.length === 0 && (
                            <TableRow>
                              <TableCell colSpan={5} className="text-center text-muted-foreground">
                                Нет заказов за выбранный период
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Products Tab */}
              <TabsContent value="products" className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Популярность товаров</CardTitle>
                      <CardDescription>Распределение по категориям (из заказов)</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {analytics.productCategories.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                          <PieChart>
                            <Pie
                              data={analytics.productCategories}
                              cx="50%"
                              cy="50%"
                              outerRadius={80}
                              fill="#8884d8"
                              dataKey="value"
                              label={({ name, value }) => `${name}: ${value}`}
                            >
                              {analytics.productCategories.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <p className="text-muted-foreground text-center py-12">Нет данных</p>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Топ товаров</CardTitle>
                      <CardDescription>Самые продаваемые товары за период</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {analytics.topProducts.length > 0 ? (
                        <div className="space-y-4">
                          {analytics.topProducts.map((product, index) => (
                            <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                                  <span className="text-sm font-medium">{index + 1}</span>
                                </div>
                                <div>
                                  <div className="font-medium">{product.name}</div>
                                  <div className="text-sm text-muted-foreground">{product.sales} шт.</div>
                                </div>
                              </div>
                              <div className="font-medium">{formatCurrency(product.revenue)}</div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-muted-foreground text-center py-12">Нет данных</p>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Statuses Tab */}
              <TabsContent value="statuses" className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Распределение по статусам</CardTitle>
                      <CardDescription>Текущее состояние всех заказов</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {analytics.statusDist.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                          <PieChart>
                            <Pie
                              data={analytics.statusDist}
                              cx="50%"
                              cy="50%"
                              outerRadius={100}
                              fill="#8884d8"
                              dataKey="value"
                              label={({ name, value }) => `${name}: ${value}`}
                            >
                              {analytics.statusDist.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <p className="text-muted-foreground text-center py-12">Нет данных</p>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Статусы заказов</CardTitle>
                      <CardDescription>Количество заказов в каждом статусе</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {stats?.ordersByStatus ? (
                        <ResponsiveContainer width="100%" height={300}>
                          <BarChart
                            data={Object.entries(stats.ordersByStatus)
                              .filter(([, v]) => v > 0)
                              .map(([status, count]) => ({
                                status: STATUS_LABELS[status as OrderStatus] || status,
                                count,
                                fill: STATUS_COLORS[status] || "#9b8ce8",
                              }))}
                          >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="status" fontSize={11} />
                            <YAxis />
                            <Tooltip />
                            <Bar dataKey="count" name="Заказов">
                              {Object.entries(stats.ordersByStatus)
                                .filter(([, v]) => v > 0)
                                .map(([status], idx) => (
                                  <Cell key={idx} fill={STATUS_COLORS[status] || "#9b8ce8"} />
                                ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Reports Tab */}
              <TabsContent value="reports" className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Скачать отчёты</CardTitle>
                      <CardDescription>Экспорт данных за выбранный период</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Button variant="outline" className="w-full justify-between" onClick={handleExportPdf}>
                        <span className="flex items-center gap-2"><FileText className="h-4 w-4" /> Финансовый отчёт (PDF)</span>
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" className="w-full justify-between" onClick={handleExportExcel}>
                        <span className="flex items-center gap-2"><FileText className="h-4 w-4" /> Заказы (Excel)</span>
                        <Download className="h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Сводка за период</CardTitle>
                      <CardDescription>
                        {getDateRange().startDate} — {getDateRange().endDate}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {isLoading ? (
                        <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin" /></div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex justify-between p-2 bg-muted/50 rounded">
                            <span className="text-sm">Всего заказов</span>
                            <span className="font-medium">{analytics.totalOrders}</span>
                          </div>
                          <div className="flex justify-between p-2 bg-muted/50 rounded">
                            <span className="text-sm">Выполнено</span>
                            <span className="font-medium">{analytics.completedCount}</span>
                          </div>
                          <div className="flex justify-between p-2 bg-muted/50 rounded">
                            <span className="text-sm">Выручка</span>
                            <span className="font-medium">{formatCurrency(analytics.totalRevenue)}</span>
                          </div>
                          <div className="flex justify-between p-2 bg-muted/50 rounded">
                            <span className="text-sm">Средний чек</span>
                            <span className="font-medium">{formatCurrency(analytics.avgCheck)}</span>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
