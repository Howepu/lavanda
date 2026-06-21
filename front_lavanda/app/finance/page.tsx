"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts"
import { TrendingUp, DollarSign, CreditCard, Wallet, FileText, Download, Loader2, RefreshCw, ShoppingCart, ArrowUpRight, ArrowDownRight, PieChart as PieChartIcon, Receipt, Calculator } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useOrders, useOrderStatistics } from "@/hooks/use-orders"
import { useToast } from "@/hooks/use-toast"
import { getAuthHeaders } from "@/lib/api/config"
import { OrderDto, OrderStatus, TransactionDto, DashboardStatsDto, PnLReportDto, CategoryDto } from "@/lib/api/types"
import * as ordersApi from "@/lib/api/orders"
import * as financeApi from "@/lib/api/finance"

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
  const [isTransactionOpen, setIsTransactionOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [selectedPeriod, setSelectedPeriod] = useState("month")
  const [activeTab, setActiveTab] = useState("overview")
  const { toast } = useToast()

  const [reportStartDate, setReportStartDate] = useState(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 1)
    return d.toISOString().split("T")[0]
  })
  const [reportEndDate, setReportEndDate] = useState(() => new Date().toISOString().split("T")[0])

  // Finance Service data
  const [financeStats, setFinanceStats] = useState<DashboardStatsDto | null>(null)
  const [transactions, setTransactions] = useState<TransactionDto[]>([])
  const [pnlReport, setPnlReport] = useState<PnLReportDto | null>(null)
  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [financeLoading, setFinanceLoading] = useState(true)
  const [financeError, setFinanceError] = useState<string | null>(null)

  // Real data hooks (fallback)
  const { data: ordersPage, loading: ordersLoading, refetch: refetchOrders } = useOrders({ page: 0, size: 1000 })
  const { data: stats, loading: statsLoading } = useOrderStatistics()
  const [dateRangeOrders, setDateRangeOrders] = useState<OrderDto[]>([])
  const [rangeLoading, setRangeLoading] = useState(false)

  // New transaction form state
  const [newTransaction, setNewTransaction] = useState({
    transactionType: "INCOME" as "INCOME" | "EXPENSE",
    amount: "",
    categoryId: "",
    description: "",
    transactionDate: new Date().toISOString().split("T")[0],
    paymentMethod: "CASH",
  })

  // Load finance data from finance-service
  useEffect(() => {
    const loadFinanceData = async () => {
      setFinanceLoading(true)
      try {
        const [statsData, pnlData, categoriesData] = await Promise.all([
          financeApi.getDashboardStats().catch(() => null),
          financeApi.getPnLReport(reportStartDate, reportEndDate).catch(() => null),
          financeApi.getCategories().catch(() => []),
        ])
        setFinanceStats(statsData)
        setPnlReport(pnlData)
        setCategories(categoriesData)

        // Load transactions for the selected period
        const txData = await financeApi.getTransactions({
          startDate: reportStartDate,
          endDate: reportEndDate,
          page: 0,
          size: 100,
        }).catch(() => ({ content: [] }))
        setTransactions(txData.content || [])
        setFinanceError(null)
      } catch (err) {
        setFinanceError("Finance service unavailable")
        console.error("Finance service error:", err)
      } finally {
        setFinanceLoading(false)
      }
    }
    loadFinanceData()
  }, [reportStartDate, reportEndDate])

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
    const EXCLUDED = new Set(["CANCELLED", "RETURNED"])
    const completed = allOrders.filter(o => o.status === "DELIVERED")
    const cancelled = allOrders.filter(o => o.status === "CANCELLED")
    const revenueOrders = allOrders.filter(o => !EXCLUDED.has(o.status))
    const totalRevenue = revenueOrders.reduce((sum, o) => sum + o.finalAmount, 0)
    const totalOrders = allOrders.length
    const avgCheck = revenueOrders.length > 0 ? Math.round(totalRevenue / revenueOrders.length) : 0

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

  const handleCreateTransaction = async () => {
    if (!newTransaction.amount || !newTransaction.categoryId) {
      toast({ title: "Ошибка", description: "Заполните сумму и категорию", variant: "destructive" })
      return
    }
    try {
      await financeApi.createTransaction({
        transactionType: newTransaction.transactionType,
        amount: parseFloat(newTransaction.amount),
        categoryId: parseInt(newTransaction.categoryId),
        description: newTransaction.description,
        transactionDate: newTransaction.transactionDate,
        paymentMethod: newTransaction.paymentMethod,
      })
      toast({ title: "Транзакция создана" })
      setIsTransactionOpen(false)
      // Reload data
      const txData = await financeApi.getTransactions({
        startDate: reportStartDate,
        endDate: reportEndDate,
        page: 0,
        size: 100,
      })
      setTransactions(txData.content || [])
    } catch {
      toast({ title: "Ошибка при создании транзакции", variant: "destructive" })
    }
  }

  const incomeCategories = categories.filter(c => c.categoryType === "INCOME")
  const expenseCategories = categories.filter(c => c.categoryType === "EXPENSE")

  const pnlData = useMemo(() => {
    const rev = pnlReport?.revenue ?? finance.totalRevenue
    const cogs = pnlReport
      ? Math.max(0, pnlReport.revenue - pnlReport.operatingProfit)
      : Math.round(finance.totalRevenue * 0.58)
    const grossProfit = rev - cogs
    const opEx = pnlReport
      ? Math.max(0, pnlReport.operatingProfit - pnlReport.netProfit)
      : Math.round(finance.totalRevenue * 0.15)
    const netProfit = pnlReport?.netProfit ?? (grossProfit - opEx)
    const netMargin = rev > 0 ? Math.round((netProfit / rev) * 100) : 0
    const grossMargin = rev > 0 ? Math.round((grossProfit / rev) * 100) : 0
    return { rev, cogs, grossProfit, opEx, netProfit, netMargin, grossMargin, isFallback: !pnlReport }
  }, [pnlReport, finance.totalRevenue])

  const taxCalc = useMemo(() => {
    const rev = pnlData.rev
    const usn6 = (financeStats?.pendingTaxes && financeStats.pendingTaxes > 0)
      ? financeStats.pendingTaxes
      : Math.round(rev * 0.06)
    const usn15 = Math.round(Math.max(0, pnlData.netProfit) * 0.15)
    return {
      rev, usn6, usn15,
      paidTaxes: financeStats?.paidTaxes || 0,
      isFallback: !financeStats || (financeStats.paidTaxes === 0 && financeStats.pendingTaxes === 0),
    }
  }, [pnlData, financeStats])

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
                <p className="text-muted-foreground">
                  {financeError ? "Используются данные из заказов (finance-service недоступен)" : "Полноценный финансовый учёт"}
                </p>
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
                <Button variant="outline" onClick={() => setIsTransactionOpen(true)}>
                  <ArrowUpRight className="w-4 h-4 mr-2" />
                  Добавить операцию
                </Button>
                <Button variant="outline" onClick={() => setIsExportOpen(true)}>
                  <Download className="w-4 h-4 mr-2" />
                  Экспорт
                </Button>
                <Button className="bg-primary hover:bg-primary/90" onClick={() => setIsReportOpen(true)}>
                  <FileText className="w-4 h-4 mr-2" />
                  P&L Отчёт
                </Button>
                <Button variant="outline" size="sm" onClick={() => refetchOrders()}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Tabs Navigation */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-4 lg:w-[500px]">
                <TabsTrigger value="overview">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Обзор
                </TabsTrigger>
                <TabsTrigger value="transactions">
                  <Receipt className="w-4 h-4 mr-2" />
                  Операции
                </TabsTrigger>
                <TabsTrigger value="pnl">
                  <PieChartIcon className="w-4 h-4 mr-2" />
                  P&L
                </TabsTrigger>
                <TabsTrigger value="taxes">
                  <Calculator className="w-4 h-4 mr-2" />
                  Налоги
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="mt-6 space-y-6">
                {/* Финансовая статистика из finance-service */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Доходы (месяц)</CardTitle>
                      <ArrowUpRight className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                      {financeLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                        <>
                          <div className="text-2xl font-bold text-green-600">
                            {formatCurrency(financeStats?.monthIncome || stats?.totalRevenue || 0)}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Сегодня: {formatCurrency(financeStats?.todayIncome || 0)}
                          </p>
                        </>
                      )}
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Расходы (месяц)</CardTitle>
                      <ArrowDownRight className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                      {financeLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                        <>
                          <div className="text-2xl font-bold text-red-600">
                            {formatCurrency(financeStats?.monthExpense || 0)}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Чистая прибыль: {formatCurrency(financeStats?.monthProfit || (stats?.totalRevenue || 0))}
                          </p>
                        </>
                      )}
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Заказов (месяц)</CardTitle>
                      <ShoppingCart className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                      {financeLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                        <>
                          <div className="text-2xl font-bold text-blue-600">
                            {financeStats?.monthOrders || stats?.totalOrders || 0}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Средний чек: {formatCurrency(financeStats?.averageOrderValue || stats?.averageOrderValue || 0)}
                          </p>
                        </>
                      )}
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Налоги к уплате</CardTitle>
                      <Calculator className="h-4 w-4 text-yellow-500" />
                    </CardHeader>
                    <CardContent>
                      {financeLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                        <>
                          <div className="text-2xl font-bold text-yellow-600">
                            {formatCurrency(financeStats?.pendingTaxes || 0)}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Оплачено: {formatCurrency(financeStats?.paidTaxes || 0)}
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
                      <table className="w-full min-w-[480px]">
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
              </TabsContent>

              <TabsContent value="transactions" className="mt-6 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Финансовые операции</CardTitle>
                    <CardDescription>Все доходы и расходы за период</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {financeLoading ? (
                      <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin" /></div>
                    ) : transactions.length > 0 ? (
                      <Table className="min-w-[480px]">
                        <TableHeader>
                          <TableRow>
                            <TableHead>Тип</TableHead>
                            <TableHead>Категория</TableHead>
                            <TableHead>Описание</TableHead>
                            <TableHead>Сумма</TableHead>
                            <TableHead>Дата</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {transactions.map((tx) => (
                            <TableRow key={tx.id}>
                              <TableCell>
                                <Badge className={tx.transactionType === "INCOME" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                                  {tx.transactionType === "INCOME" ? "Доход" : "Расход"}
                                </Badge>
                              </TableCell>
                              <TableCell>{tx.categoryName || "-"}</TableCell>
                              <TableCell className="max-w-xs truncate">{tx.description || "-"}</TableCell>
                              <TableCell className={tx.transactionType === "INCOME" ? "text-green-600" : "text-red-600"}>
                                {tx.transactionType === "INCOME" ? "+" : "-"}{formatCurrency(tx.amount)}
                              </TableCell>
                              <TableCell>{new Date(tx.transactionDate).toLocaleDateString("ru-RU")}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    ) : finance.recentTx.length > 0 ? (
                      <>
                        <p className="text-xs text-muted-foreground mb-3 flex items-center gap-1.5">
                          <span className="inline-block h-2 w-2 rounded-full bg-yellow-400" />
                          Источник: заказы (finance-service недоступен)
                        </p>
                        <Table className="min-w-[480px]">
                          <TableHeader>
                            <TableRow>
                              <TableHead>Тип</TableHead>
                              <TableHead>Описание</TableHead>
                              <TableHead>Статус</TableHead>
                              <TableHead>Сумма</TableHead>
                              <TableHead>Дата</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {finance.recentTx.map((tx) => (
                              <TableRow key={tx.id}>
                                <TableCell>
                                  <Badge className={tx.amount >= 0 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                                    {tx.type}
                                  </Badge>
                                </TableCell>
                                <TableCell className="max-w-xs truncate">{tx.description}</TableCell>
                                <TableCell><Badge variant="outline" className="text-xs">{tx.status}</Badge></TableCell>
                                <TableCell className={tx.amount >= 0 ? "font-medium text-green-600" : "font-medium text-red-600"}>
                                  {tx.amount >= 0 ? "+" : ""}{formatCurrency(tx.amount)}
                                </TableCell>
                                <TableCell className="text-muted-foreground text-sm">{tx.date}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </>
                    ) : (
                      <p className="text-muted-foreground text-center py-8">Нет операций за выбранный период</p>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="pnl" className="mt-6 space-y-6">
                {pnlData.isFallback && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <span className="inline-block h-2 w-2 rounded-full bg-yellow-400" />
                    Расчёт на основе заказов — расходы оценочные (finance-service недоступен)
                  </p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Выручка</CardTitle></CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-green-600">{formatCurrency(pnlData.rev)}</div>
                      <p className="text-xs text-muted-foreground">{finance.completedCount} выполненных заказов</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Валовая прибыль</CardTitle></CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-blue-600">{formatCurrency(pnlData.grossProfit)}</div>
                      <p className="text-xs text-muted-foreground">Маржа: {pnlData.grossMargin}%</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Чистая прибыль</CardTitle></CardHeader>
                    <CardContent>
                      <div className={`text-2xl font-bold ${pnlData.netProfit >= 0 ? "text-primary" : "text-red-600"}`}>{formatCurrency(pnlData.netProfit)}</div>
                      <p className="text-xs text-muted-foreground">Маржа: {pnlData.netMargin}%</p>
                    </CardContent>
                  </Card>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader><CardTitle className="text-base">Отчёт о прибылях и убытках</CardTitle></CardHeader>
                    <CardContent>
                      {([
                        { label: "Выручка от продаж", value: pnlData.rev, color: "text-green-600", bold: false },
                        { label: "Себестоимость (COGS)", value: -pnlData.cogs, color: "text-red-600", bold: false },
                        { label: "Валовая прибыль", value: pnlData.grossProfit, color: "text-blue-600", bold: true },
                        { label: "Операционные расходы", value: -pnlData.opEx, color: "text-red-600", bold: false },
                        { label: "Чистая прибыль", value: pnlData.netProfit, color: pnlData.netProfit >= 0 ? "text-primary" : "text-red-600", bold: true },
                      ] as { label: string; value: number; color: string; bold: boolean }[]).map(({ label, value, color, bold }) => (
                        <div key={label} className={`flex justify-between items-center py-2.5 border-b last:border-0 ${bold ? "font-semibold" : ""}`}>
                          <span className={bold ? "" : "text-muted-foreground text-sm"}>{label}</span>
                          <span className={color}>{value >= 0 ? "+" : ""}{formatCurrency(value)}</span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader><CardTitle className="text-base">Структура выручки по товарам</CardTitle></CardHeader>
                    <CardContent>
                      {finance.revenueByProduct.length > 0 ? (
                        <div className="space-y-3">
                          {finance.revenueByProduct.map(({ name, value }) => (
                            <div key={name} className="space-y-1">
                              <div className="flex justify-between text-sm">
                                <span className="truncate max-w-[180px]">{name}</span>
                                <span className="font-medium">{formatCurrency(value)}</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                                <div className="h-full rounded-full bg-primary" style={{ width: `${pnlData.rev > 0 ? Math.round(value / pnlData.rev * 100) : 0}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-muted-foreground text-sm py-4 text-center">Нет данных о товарах</p>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="taxes" className="mt-6 space-y-6">
                {taxCalc.isFallback && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <span className="inline-block h-2 w-2 rounded-full bg-yellow-400" />
                    Расчётные данные на основе выручки (finance-service недоступен)
                  </p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="border-green-200 bg-green-50/50">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-green-800">Оплачено налогов</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-green-600">{formatCurrency(taxCalc.paidTaxes)}</div>
                      <p className="text-xs text-green-700 mt-1">{taxCalc.paidTaxes > 0 ? "из finance-service" : "нет данных"}</p>
                    </CardContent>
                  </Card>
                  <Card className="border-red-200 bg-red-50/50">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-red-800">УСН «Доходы» 6%</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-red-600">{formatCurrency(taxCalc.usn6)}</div>
                      <p className="text-xs text-red-700 mt-1">6% от выручки {formatCurrency(taxCalc.rev)}</p>
                    </CardContent>
                  </Card>
                  <Card className="border-orange-200 bg-orange-50/50">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-orange-800">УСН «Доходы−Расходы» 15%</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-orange-600">{formatCurrency(taxCalc.usn15)}</div>
                      <p className="text-xs text-orange-700 mt-1">15% от прибыли {formatCurrency(pnlData.netProfit)}</p>
                    </CardContent>
                  </Card>
                </div>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Налоговая нагрузка за период</CardTitle>
                    <CardDescription>Расчёт по упрощённой системе налогообложения (УСН)</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {([
                      { label: "Выручка за период", note: "база для расчёта", value: taxCalc.rev },
                      { label: "УСН «Доходы» (6%)", note: "стандартный режим для малого бизнеса", value: -taxCalc.usn6 },
                      { label: "УСН «Доходы−Расходы» (15%)", note: "выгоден при расходах >60% выручки", value: -taxCalc.usn15 },
                      { label: "Страховые взносы ИП (фикс. 2024)", note: "не зависит от выручки", value: -49500 },
                    ] as { label: string; note: string; value: number }[]).map(({ label, note, value }) => (
                      <div key={label} className="flex justify-between items-start py-2.5 border-b last:border-0 gap-4">
                        <div className="min-w-0">
                          <p className="text-sm">{label}</p>
                          <p className="text-xs text-muted-foreground">{note}</p>
                        </div>
                        <span className={`font-medium shrink-0 ${value < 0 ? "text-red-600" : "text-green-600"}`}>
                          {value >= 0 ? "+" : ""}{formatCurrency(value)}
                        </span>
                      </div>
                    ))}
                    <p className="text-xs text-muted-foreground mt-4 pt-3 border-t">
                      * Расчёт носит ознакомительный характер. Точные суммы определяются на основании реальных транзакций через finance-service.
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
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

      {/* Add Transaction Dialog */}
      <Dialog open={isTransactionOpen} onOpenChange={setIsTransactionOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Новая финансовая операция</DialogTitle>
            <DialogDescription>Добавьте доход или расход</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Тип операции</Label>
              <Select value={newTransaction.transactionType} onValueChange={(v) => setNewTransaction(prev => ({ ...prev, transactionType: v as "INCOME" | "EXPENSE", categoryId: "" }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INCOME">Доход</SelectItem>
                  <SelectItem value="EXPENSE">Расход</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Сумма (₽)</Label>
              <Input type="number" placeholder="10000" value={newTransaction.amount} onChange={(e) => setNewTransaction(prev => ({ ...prev, amount: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Категория</Label>
              <Select value={newTransaction.categoryId} onValueChange={(v) => setNewTransaction(prev => ({ ...prev, categoryId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите категорию" />
                </SelectTrigger>
                <SelectContent>
                  {(newTransaction.transactionType === "INCOME" ? incomeCategories : expenseCategories).map(cat => (
                    <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Дата</Label>
              <Input type="date" value={newTransaction.transactionDate} onChange={(e) => setNewTransaction(prev => ({ ...prev, transactionDate: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Описание</Label>
              <Input placeholder="Описание операции" value={newTransaction.description} onChange={(e) => setNewTransaction(prev => ({ ...prev, description: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setIsTransactionOpen(false)}>Отмена</Button>
            <Button className="flex-1" onClick={handleCreateTransaction}>Сохранить</Button>
          </div>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  )
}
