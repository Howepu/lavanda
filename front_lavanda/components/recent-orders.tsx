"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useOrders } from "@/hooks/use-orders"
import { OrderDto, OrderStatus } from "@/lib/api/types"
import { Loader2 } from "lucide-react"
import Link from "next/link"

// Fallback mock data when API is not available
const MOCK_ORDERS = [
  {
    id: 12847,
    customerName: "Анна Петрова",
    items: [{ productName: "Букет из 25 роз", quantity: 1 }],
    totalAmount: 4500,
    status: "DELIVERED" as OrderStatus,
    createdAt: "2024-01-15T10:00:00",
  },
  {
    id: 12846,
    customerName: "Михаил Иванов",
    items: [{ productName: "Композиция с лилиями", quantity: 1 }],
    totalAmount: 3200,
    status: "IN_PROGRESS" as OrderStatus,
    createdAt: "2024-01-15T09:30:00",
  },
  {
    id: 12845,
    customerName: "Елена Сидорова",
    items: [{ productName: "Свадебный букет", quantity: 1 }],
    totalAmount: 8900,
    status: "NEW" as OrderStatus,
    createdAt: "2024-01-14T16:00:00",
  },
  {
    id: 12844,
    customerName: "Дмитрий Козлов",
    items: [{ productName: "Букет тюльпанов", quantity: 1 }],
    totalAmount: 2100,
    status: "DELIVERED" as OrderStatus,
    createdAt: "2024-01-14T14:00:00",
  },
]

const statusColors: Record<OrderStatus, string> = {
  NEW: "bg-blue-100 text-blue-800",
  CONFIRMED: "bg-indigo-100 text-indigo-800",
  IN_PROGRESS: "bg-yellow-100 text-yellow-800",
  READY: "bg-green-100 text-green-800",
  OUT_FOR_DELIVERY: "bg-orange-100 text-orange-800",
  DELIVERED: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-red-100 text-red-800",
  RETURNED: "bg-purple-100 text-purple-800",
}

const statusLabels: Record<OrderStatus, string> = {
  NEW: "Новый",
  CONFIRMED: "Подтверждён",
  IN_PROGRESS: "В работе",
  READY: "Готов",
  OUT_FOR_DELIVERY: "В доставке",
  DELIVERED: "Выполнен",
  CANCELLED: "Отменён",
  RETURNED: "Возвращен",
}

export function RecentOrders() {
  const [isAllOrdersOpen, setIsAllOrdersOpen] = useState(false)
  const { data: ordersData, loading, error } = useOrders({ page: 0, size: 10 })

  // Use API data if available, otherwise fallback to mock data
  const orders = error ? MOCK_ORDERS : (ordersData?.content || MOCK_ORDERS)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(amount)
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('ru-RU')
  }

  const getOrderProduct = (order: typeof orders[0]) => {
    if ('items' in order && order.items?.length > 0) {
      return order.items[0].productName || 'Товар'
    }
    return 'Товар'
  }

  const handleAllOrders = () => {
    setIsAllOrdersOpen(true)
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Последние заказы</CardTitle>
          <Link href="/orders">
            <Button variant="outline" size="sm">
              Все заказы
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
          <div className="space-y-4">
            {orders.slice(0, 4).map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">#{order.id}</span>
                    <Badge variant="secondary" className={statusColors[order.status] || "bg-gray-100 text-gray-800"}>
                      {statusLabels[order.status] || order.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{order.customerName}</p>
                  <p className="text-sm">{getOrderProduct(order)}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatCurrency(order.totalAmount)}</p>
                  <p className="text-sm text-muted-foreground">{formatDate(order.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isAllOrdersOpen} onOpenChange={setIsAllOrdersOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Все заказы</DialogTitle>
            <DialogDescription>Полный список заказов за последние 30 дней</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {orders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">#{order.id}</span>
                      <Badge variant="secondary" className={statusColors[order.status] || "bg-gray-100 text-gray-800"}>
                        {statusLabels[order.status] || order.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{order.customerName}</p>
                    <p className="text-sm">{getOrderProduct(order)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatCurrency(order.totalAmount)}</p>
                    <p className="text-sm text-muted-foreground">{formatDate(order.createdAt)}</p>
                  </div>
                </div>
              ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
