"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  ReferenceLine,
} from "recharts"
import {
  TrendingUp,
  Brain,
  Loader2,
  AlertCircle,
  RefreshCw,
  Calendar,
  ShoppingCart,
  DollarSign,
  Flower,
} from "lucide-react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { getAuthHeaders } from "@/lib/api/config"

interface ForecastPoint {
  date: string
  predicted: number
  lower_bound: number
  upper_bound: number
}

interface DailySales {
  date: string
  orderCount: number
  totalRevenue: number
  totalQuantity?: number
}

interface ForecastResponse {
  product_id?: number
  product_name?: string
  metric: string
  model_used: string
  mae?: number
  rmse?: number
  historical: DailySales[]
  forecast: ForecastPoint[]
}

interface Product {
  productId: number
  productName: string
  productType: string
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" })
}

function formatDateFull(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString("ru-RU", { day: "2-digit", month: "short", year: "numeric" })
}

function buildChartData(historical: DailySales[], forecast: ForecastPoint[], metricKey: "orderCount" | "totalRevenue") {
  const histPoints = historical.map((h) => ({
    date: h.date,
    label: formatDate(h.date),
    actual: metricKey === "orderCount" ? h.orderCount : Math.round(h.totalRevenue),
    predicted: null as number | null,
    lower: null as number | null,
    upper: null as number | null,
  }))

  const fcPoints = forecast.map((f) => ({
    date: f.date,
    label: formatDate(f.date),
    actual: null as number | null,
    predicted: Math.round(f.predicted),
    lower: Math.round(f.lower_bound),
    upper: Math.round(f.upper_bound),
  }))

  // Показываем последние 60 дней истории + прогноз
  const recentHist = histPoints.slice(-60)
  return [...recentHist, ...fcPoints]
}

function MetricCard({ title, value, subtitle, icon: Icon }: { title: string; value: string; subtitle: string; icon: any }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </CardContent>
    </Card>
  )
}

function ForecastChart({
  data,
  metricLabel,
  color,
}: {
  data: ReturnType<typeof buildChartData>
  metricLabel: string
  color: string
}) {
  const today = new Date().toISOString().split("T")[0]

  return (
    <ResponsiveContainer width="100%" height={400}>
      <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.3} />
            <stop offset="95%" stopColor={color} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="colorBounds" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.1} />
            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11 }}
          interval="preserveStartEnd"
          minTickGap={40}
        />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip
          labelFormatter={(_, payload) => {
            if (payload && payload[0]) {
              return formatDateFull(payload[0].payload.date)
            }
            return ""
          }}
          formatter={(value: number, name: string) => {
            const labels: Record<string, string> = {
              actual: `${metricLabel} (факт)`,
              predicted: `${metricLabel} (прогноз)`,
              upper: "Верхняя граница",
              lower: "Нижняя граница",
            }
            return [
              metricLabel.includes("Выручка") ? `₽${value.toLocaleString("ru-RU")}` : value,
              labels[name] || name,
            ]
          }}
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
          }}
        />
        <Legend
          formatter={(value) => {
            const labels: Record<string, string> = {
              actual: "Факт",
              predicted: "Прогноз (Holt-Winters)",
              upper: "Верхняя граница (90%)",
              lower: "Нижняя граница (90%)",
            }
            return labels[value] || value
          }}
        />
        <Area
          type="monotone"
          dataKey="upper"
          stroke="transparent"
          fill="url(#colorBounds)"
          connectNulls={false}
        />
        <Area
          type="monotone"
          dataKey="lower"
          stroke="transparent"
          fill="transparent"
          connectNulls={false}
        />
        <Area
          type="monotone"
          dataKey="actual"
          stroke={color}
          fill="url(#colorActual)"
          strokeWidth={2}
          connectNulls={false}
          dot={false}
        />
        <Line
          type="monotone"
          dataKey="predicted"
          stroke="#f59e0b"
          strokeWidth={2}
          strokeDasharray="6 3"
          dot={false}
          connectNulls={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export default function ForecastPage() {
  const [horizon, setHorizon] = useState("30")
  const [selectedProduct, setSelectedProduct] = useState<string>("")
  const [products, setProducts] = useState<Product[]>([])

  const [ordersForecast, setOrdersForecast] = useState<ForecastResponse | null>(null)
  const [revenueForecast, setRevenueForecast] = useState<ForecastResponse | null>(null)
  const [productForecast, setProductForecast] = useState<ForecastResponse | null>(null)

  const [loadingOrders, setLoadingOrders] = useState(false)
  const [loadingRevenue, setLoadingRevenue] = useState(false)
  const [loadingProduct, setLoadingProduct] = useState(false)

  const [errorOrders, setErrorOrders] = useState<string | null>(null)
  const [errorRevenue, setErrorRevenue] = useState<string | null>(null)
  const [errorProduct, setErrorProduct] = useState<string | null>(null)

  const fetchProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/forecast/products", { headers: getAuthHeaders() })
      if (res.ok) {
        const data = await res.json()
        setProducts(data)
      }
    } catch (e) {
      console.error("Failed to fetch products:", e)
    }
  }, [])

  const fetchOrdersForecast = useCallback(async () => {
    setLoadingOrders(true)
    setErrorOrders(null)
    try {
      const res = await fetch("/api/forecast/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ horizon_days: parseInt(horizon) }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setOrdersForecast(await res.json())
    } catch (e: any) {
      setErrorOrders(e.message || "Ошибка загрузки прогноза заказов")
    } finally {
      setLoadingOrders(false)
    }
  }, [horizon])

  const fetchRevenueForecast = useCallback(async () => {
    setLoadingRevenue(true)
    setErrorRevenue(null)
    try {
      const res = await fetch("/api/forecast/revenue", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ horizon_days: parseInt(horizon) }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setRevenueForecast(await res.json())
    } catch (e: any) {
      setErrorRevenue(e.message || "Ошибка загрузки прогноза выручки")
    } finally {
      setLoadingRevenue(false)
    }
  }, [horizon])

  const fetchProductForecast = useCallback(async () => {
    if (!selectedProduct) return
    setLoadingProduct(true)
    setErrorProduct(null)
    try {
      const res = await fetch("/api/forecast/product", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          horizon_days: parseInt(horizon),
          product_id: parseInt(selectedProduct),
        }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setProductForecast(await res.json())
    } catch (e: any) {
      setErrorProduct(e.message || "Ошибка загрузки прогноза по товару")
    } finally {
      setLoadingProduct(false)
    }
  }, [horizon, selectedProduct])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  const handleRunForecast = () => {
    fetchOrdersForecast()
    fetchRevenueForecast()
    if (selectedProduct) fetchProductForecast()
  }

  useEffect(() => {
    if (selectedProduct) fetchProductForecast()
  }, [selectedProduct, fetchProductForecast])

  const ordersChartData = ordersForecast
    ? buildChartData(ordersForecast.historical, ordersForecast.forecast, "orderCount")
    : []

  const revenueChartData = revenueForecast
    ? buildChartData(revenueForecast.historical, revenueForecast.forecast, "totalRevenue")
    : []

  const productChartData = productForecast
    ? buildChartData(productForecast.historical, productForecast.forecast, "orderCount")
    : []

  // Суммарные метрики из прогноза
  const totalForecastedOrders = ordersForecast
    ? ordersForecast.forecast.reduce((sum, f) => sum + Math.round(f.predicted), 0)
    : 0
  const totalForecastedRevenue = revenueForecast
    ? revenueForecast.forecast.reduce((sum, f) => sum + Math.round(f.predicted), 0)
    : 0
  const avgDailyOrders = ordersForecast && ordersForecast.forecast.length > 0
    ? Math.round(totalForecastedOrders / ordersForecast.forecast.length)
    : 0

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
    <div className="flex min-h-screen bg-background">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col">
        <DashboardHeader />
        <main className="flex-1 overflow-x-hidden px-4 py-4 space-y-4 sm:px-6 sm:py-6 sm:space-y-6">

          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
                <Brain className="h-8 w-8 text-primary" />
                Прогнозирование спроса
              </h1>
              <p className="text-muted-foreground mt-1">
                Прогнозирование на основе временных рядов (Holt-Winters) с учётом сезонности и праздников
              </p>
            </div>
            <div className="flex gap-3 items-center">
              <Select value={horizon} onValueChange={setHorizon}>
                <SelectTrigger className="w-44">
                  <Calendar className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">7 дней</SelectItem>
                  <SelectItem value="14">14 дней</SelectItem>
                  <SelectItem value="30">30 дней</SelectItem>
                  <SelectItem value="60">60 дней</SelectItem>
                  <SelectItem value="90">90 дней</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={handleRunForecast} className="gap-2" disabled={loadingOrders || loadingRevenue}>
                {loadingOrders || loadingRevenue ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <TrendingUp className="h-4 w-4" />
                )}
                Построить прогноз
              </Button>
            </div>
          </div>

          {/* Метрики */}
          {ordersForecast && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <MetricCard
                title="Прогноз заказов"
                value={totalForecastedOrders.toLocaleString("ru-RU")}
                subtitle={`На ${horizon} дней вперёд`}
                icon={ShoppingCart}
              />
              <MetricCard
                title="Прогноз выручки"
                value={`₽${totalForecastedRevenue.toLocaleString("ru-RU")}`}
                subtitle={`На ${horizon} дней вперёд`}
                icon={DollarSign}
              />
              <MetricCard
                title="Ср. заказов/день"
                value={avgDailyOrders.toString()}
                subtitle="Прогнозируемое среднее"
                icon={TrendingUp}
              />
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Модель</CardTitle>
                  <Brain className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg font-bold">{ordersForecast.model_used}</div>
                  <div className="flex gap-2 mt-1">
                    {ordersForecast.mae != null && (
                      <Badge variant="secondary">MAE: {ordersForecast.mae}</Badge>
                    )}
                    {ordersForecast.rmse != null && (
                      <Badge variant="outline">RMSE: {ordersForecast.rmse}</Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <Tabs defaultValue="orders" className="space-y-4">
            <TabsList>
              <TabsTrigger value="orders">Заказы</TabsTrigger>
              <TabsTrigger value="revenue">Выручка</TabsTrigger>
              <TabsTrigger value="product">По товару</TabsTrigger>
            </TabsList>

            {/* Прогноз заказов */}
            <TabsContent value="orders" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Прогноз количества заказов</CardTitle>
                  <CardDescription>
                    Исторические данные (синий) и прогноз (оранжевый пунктир) с 90% доверительным интервалом
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingOrders ? (
                    <div className="flex items-center justify-center h-[400px]">
                      <div className="text-center space-y-3">
                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                        <p className="text-muted-foreground">Обучение модели Prophet...</p>
                      </div>
                    </div>
                  ) : errorOrders ? (
                    <div className="flex items-center justify-center h-[400px]">
                      <div className="text-center space-y-3">
                        <AlertCircle className="h-8 w-8 mx-auto text-destructive" />
                        <p className="text-destructive">{errorOrders}</p>
                        <Button variant="outline" onClick={fetchOrdersForecast} className="gap-2">
                          <RefreshCw className="h-4 w-4" /> Повторить
                        </Button>
                      </div>
                    </div>
                  ) : ordersChartData.length > 0 ? (
                    <ForecastChart data={ordersChartData} metricLabel="Заказы" color="#9b8ce8" />
                  ) : (
                    <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                      Нажмите «Построить прогноз» для начала анализа
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Прогноз выручки */}
            <TabsContent value="revenue" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Прогноз выручки</CardTitle>
                  <CardDescription>
                    Дневная выручка (факт) и прогноз с доверительным интервалом
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingRevenue ? (
                    <div className="flex items-center justify-center h-[400px]">
                      <div className="text-center space-y-3">
                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                        <p className="text-muted-foreground">Обучение модели Prophet...</p>
                      </div>
                    </div>
                  ) : errorRevenue ? (
                    <div className="flex items-center justify-center h-[400px]">
                      <div className="text-center space-y-3">
                        <AlertCircle className="h-8 w-8 mx-auto text-destructive" />
                        <p className="text-destructive">{errorRevenue}</p>
                        <Button variant="outline" onClick={fetchRevenueForecast} className="gap-2">
                          <RefreshCw className="h-4 w-4" /> Повторить
                        </Button>
                      </div>
                    </div>
                  ) : revenueChartData.length > 0 ? (
                    <ForecastChart data={revenueChartData} metricLabel="Выручка" color="#10b981" />
                  ) : (
                    <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                      Нажмите «Построить прогноз» для начала анализа
                    </div>
                  )}
                </CardContent>
              </Card>

              {revenueForecast && (
                <Card>
                  <CardHeader>
                    <CardTitle>Качество модели (выручка)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center p-4 border rounded-lg">
                        <div className="text-sm text-muted-foreground">Модель</div>
                        <div className="text-lg font-bold mt-1">{revenueForecast.model_used}</div>
                      </div>
                      <div className="text-center p-4 border rounded-lg">
                        <div className="text-sm text-muted-foreground">MAE (средняя ошибка)</div>
                        <div className="text-lg font-bold mt-1">
                          {revenueForecast.mae != null ? `₽${revenueForecast.mae.toLocaleString("ru-RU")}` : "—"}
                        </div>
                      </div>
                      <div className="text-center p-4 border rounded-lg">
                        <div className="text-sm text-muted-foreground">RMSE</div>
                        <div className="text-lg font-bold mt-1">
                          {revenueForecast.rmse != null ? `₽${revenueForecast.rmse.toLocaleString("ru-RU")}` : "—"}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Прогноз по товару */}
            <TabsContent value="product" className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Прогноз спроса по товару</CardTitle>
                      <CardDescription>
                        Выберите цветок для индивидуального прогноза количества продаж
                      </CardDescription>
                    </div>
                    <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                      <SelectTrigger className="w-72">
                        <Flower className="h-4 w-4 mr-2" />
                        <SelectValue placeholder="Выберите товар" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((p) => (
                          <SelectItem key={p.productId} value={p.productId.toString()}>
                            {p.productName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardHeader>
                <CardContent>
                  {!selectedProduct ? (
                    <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                      Выберите товар из списка для построения прогноза
                    </div>
                  ) : loadingProduct ? (
                    <div className="flex items-center justify-center h-[400px]">
                      <div className="text-center space-y-3">
                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                        <p className="text-muted-foreground">
                          Обучение модели для «{products.find(p => p.productId.toString() === selectedProduct)?.productName}»...
                        </p>
                      </div>
                    </div>
                  ) : errorProduct ? (
                    <div className="flex items-center justify-center h-[400px]">
                      <div className="text-center space-y-3">
                        <AlertCircle className="h-8 w-8 mx-auto text-destructive" />
                        <p className="text-destructive">{errorProduct}</p>
                        <Button variant="outline" onClick={fetchProductForecast} className="gap-2">
                          <RefreshCw className="h-4 w-4" /> Повторить
                        </Button>
                      </div>
                    </div>
                  ) : productChartData.length > 0 ? (
                    <>
                      <ForecastChart data={productChartData} metricLabel="Количество" color="#8b5cf6" />
                      {productForecast && (
                        <div className="mt-4 flex gap-4 justify-center">
                          <Badge variant="secondary" className="text-sm px-3 py-1">
                            Товар: {productForecast.product_name}
                          </Badge>
                          <Badge variant="outline" className="text-sm px-3 py-1">
                            Модель: {productForecast.model_used}
                          </Badge>
                          {productForecast.mae != null && (
                            <Badge variant="outline" className="text-sm px-3 py-1">
                              MAE: {productForecast.mae}
                            </Badge>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                      Выберите товар и нажмите для загрузки прогноза
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Информация о методологии */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                О методологии прогнозирования
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-6 text-sm">
                <div>
                  <h4 className="font-semibold mb-2">Модель Holt-Winters</h4>
                  <p className="text-muted-foreground">
                    Используется метод экспоненциального сглаживания Holt-Winters
                    для анализа временных рядов. Модель учитывает тренды и
                    недельную сезонность, а также праздничную корректировку.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Учёт праздников</h4>
                  <p className="text-muted-foreground">
                    Модель учитывает ключевые праздники для цветочного бизнеса:
                    8 Марта, 14 Февраля, 1 Сентября, День учителя, Новый год
                    и другие даты с повышенным спросом.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Метрики качества</h4>
                  <p className="text-muted-foreground">
                    <strong>MAE</strong> — средняя абсолютная ошибка прогноза.
                    <strong> RMSE</strong> — среднеквадратичная ошибка.
                    Чем меньше значения, тем точнее модель.
                    Доверительный интервал — 90%.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

        </main>
      </div>
    </div>
    </ProtectedRoute>
  )
}
