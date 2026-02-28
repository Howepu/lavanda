"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { Loader2 } from "lucide-react"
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

  const chartData = useMemo(() => {
    const monthNames = ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"]
    const monthlyMap = new Map<string, number>()

    orders
      .filter((o) => o.status === "DELIVERED")
      .forEach((order) => {
        const d = new Date(order.createdAt)
        const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`
        monthlyMap.set(key, (monthlyMap.get(key) || 0) + order.finalAmount)
      })

    // If no data, return empty
    if (monthlyMap.size === 0) {
      // Generate last 6 months with 0
      const now = new Date()
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`
        if (!monthlyMap.has(key)) monthlyMap.set(key, 0)
      }
    }

    return Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, sales]) => ({
        name: monthNames[parseInt(key.split("-")[1])],
        sales,
      }))
  }, [orders])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Динамика продаж</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center h-[300px]">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="name" className="text-muted-foreground" fontSize={12} />
              <YAxis className="text-muted-foreground" fontSize={12} tickFormatter={(value) => `₽${(value / 1000).toFixed(0)}k`} />
              <Tooltip
                formatter={(value: number) => [`₽${value.toLocaleString("ru-RU")}`, "Продажи"]}
                labelStyle={{ color: "hsl(var(--foreground))" }}
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
              />
              <Line
                type="monotone"
                dataKey="sales"
                stroke="hsl(var(--primary))"
                strokeWidth={3}
                dot={{ fill: "hsl(var(--primary))", strokeWidth: 2, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
