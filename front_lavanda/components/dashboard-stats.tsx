"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DollarSign, ShoppingCart, Package, Users, TrendingUp, TrendingDown, Loader2 } from "lucide-react"
import { useOrderStatistics } from "@/hooks/use-orders"
import { useInventorySummary } from "@/hooks/use-inventory"
import { useEmployeeStatistics } from "@/hooks/use-employees"

// Fallback mock stats
const MOCK_STATS = {
  totalRevenue: 2847500,
  totalOrders: 1247,
  productsInStock: 3456,
  activeEmployees: 24,
}

export function DashboardStats() {
  const { data: orderStats, loading: ordersLoading } = useOrderStatistics()
  const { data: inventoryStats, loading: inventoryLoading } = useInventorySummary()
  const { data: employeeStats, loading: employeesLoading } = useEmployeeStatistics()

  const loading = ordersLoading || inventoryLoading || employeesLoading

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(amount)
  }

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('ru-RU').format(num)
  }

  const stats = [
    {
      title: "Общая выручка",
      value: formatCurrency(orderStats?.totalRevenue ?? MOCK_STATS.totalRevenue),
      change: "+12.5%",
      trend: "up" as const,
      icon: DollarSign,
      loading: ordersLoading,
    },
    {
      title: "Заказы",
      value: formatNumber(orderStats?.totalOrders ?? MOCK_STATS.totalOrders),
      change: "+8.2%",
      trend: "up" as const,
      icon: ShoppingCart,
      loading: ordersLoading,
    },
    {
      title: "Товары в наличии",
      value: formatNumber(inventoryStats?.totalProducts ?? MOCK_STATS.productsInStock),
      change: "-2.1%",
      trend: "down" as const,
      icon: Package,
      loading: inventoryLoading,
    },
    {
      title: "Активные сотрудники",
      value: formatNumber(employeeStats?.activeEmployees ?? MOCK_STATS.activeEmployees),
      change: "+2",
      trend: "up" as const,
      icon: Users,
      loading: employeesLoading,
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat) => (
        <Card key={stat.title} className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
            <stat.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {stat.loading ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl font-bold">{stat.value}</div>
                <div className="flex items-center gap-1 text-xs">
                  {stat.trend === "up" ? (
                    <TrendingUp className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <TrendingDown className="h-3 w-3 text-red-500" />
                  )}
                  <span className={stat.trend === "up" ? "text-emerald-500" : "text-red-500"}>{stat.change}</span>
                  <span className="text-muted-foreground">за месяц</span>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
