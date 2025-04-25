"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { Loader2, TrendingUp } from "lucide-react"
import * as ordersApi from "@/lib/api/orders"
import { OrderDto } from "@/lib/api/types"

export function SalesChart() {
  const [orders, setOrders] = useState<OrderDto[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const now = new Date()
        const start = new Date(now.getFullYear(), now.getMonth() - 6, 1)
        const data = await ordersApi.getOrdersByDateRange(
          start.toISOString().split("T")[0],
          now.toISOString().split("T")[0]
        )
        setOrders(data)
      } catch {
        setOrders([])
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const { chartData, totalSales, growthPercent } = useMemo(() => {
    const monthNames = ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"]
    const monthlyMap = new Map<string, number>()

    // Aggregate sales by month for delivered orders
    orders
      .filter((o) => o.status === "DELIVERED")
      .forEach((order) => {
        const d = new Date(order.createdAt)
        const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`
        monthlyMap.set(key, (monthlyMap.get(key) || 0) + order.finalAmount)
      })

    // Fill missing months with 0
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`
      if (!monthlyMap.has(key)) monthlyMap.set(key, 0)
    }

    const sortedData = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, sales]) => ({
        name: monthNames[parseInt(key.split("-")[1])],
        sales,
      }))

    const total = sortedData.reduce((sum, d) => sum + d.sales, 0)

    // Calculate growth (last month vs previous)
    const lastMonth = sortedData[sortedData.length - 1]?.sales || 0
    const prevMonth = sortedData[sortedData.length - 2]?.sales || 0
    const growth = prevMonth > 0 ? ((lastMonth - prevMonth) / prevMonth) * 100 : 0

    return { chartData: sortedData, totalSales: total, growthPercent: growth }
  }, [orders])

  const formatCurrency = (value: number) => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M ₽`
    if (value >= 1000) return `${(value / 1000).toFixed(0)}k ₽`
    return `${value} ₽`
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-lg font-semibold">Динамика продаж</CardTitle>
          <p className="text-sm text-muted-foreground">Последние 6 месяцев</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold">{formatCurrency(totalSales)}</div>
          {growthPercent !== 0 && (
            <div className={`text-xs flex items-center justify-end gap-1 ${growthPercent > 0 ? 'text-green-600' : 'text-red-600'}`}>
              <TrendingUp className="h-3 w-3" />
              {growthPercent > 0 ? '+' : ''}{growthPercent.toFixed(1)}%
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center h-[250px]">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                width={50}
              />
              <Tooltip
                formatter={(value: number) => [`₽${value.toLocaleString("ru-RU")}`, "Продажи"]}
                labelStyle={{ color: "hsl(var(--foreground))" }}
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                }}
              />
              <Area
                type="monotone"
                dataKey="sales"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorSales)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
