"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Loader2, ArrowLeft, Package, User, Phone, MapPin, Calendar, DollarSign, Truck, Clock } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { getOrderById, updateOrderStatus } from "@/lib/api/orders"
import { OrderDto, OrderStatus } from "@/lib/api/types"
import { formatDateTime, formatCurrency } from "@/lib/utils"

const STATUS_LABELS: Record<string, string> = {
  NEW: "Новый",
  CONFIRMED: "Подтвержден",
  IN_PRODUCTION: "В производстве",
  IN_PROGRESS: "В работе",
  READY: "Готов",
  OUT_FOR_DELIVERY: "В доставке",
  DELIVERED: "Выполнен",
  CANCELLED: "Отменен",
  RETURNED: "Возвращен",
}

const STATUS_COLORS: Record<string, string> = {
  NEW: "bg-blue-100 text-blue-800",
  CONFIRMED: "bg-purple-100 text-purple-800",
  IN_PRODUCTION: "bg-orange-100 text-orange-800",
  IN_PROGRESS: "bg-orange-100 text-orange-800",
  READY: "bg-green-100 text-green-800",
  OUT_FOR_DELIVERY: "bg-indigo-100 text-indigo-800",
  DELIVERED: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-red-100 text-red-800",
  RETURNED: "bg-yellow-100 text-yellow-800",
}

export default function OrderDetailPage() {
  const router = useRouter()
  const params = useParams()
  const { toast } = useToast()
  const [order, setOrder] = useState<OrderDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)

  const orderId = params?.id ? Number(params.id) : null

  useEffect(() => {
    async function loadOrder() {
      if (!orderId || isNaN(orderId)) {
        toast({
          title: "Ошибка",
          description: "Некорректный ID заказа",
          variant: "destructive",
        })
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        const data = await getOrderById(orderId)
        setOrder(data)
      } catch (err: any) {
        toast({
          title: "Ошибка",
          description: err.message || "Не удалось загрузить заказ",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    loadOrder()
  }, [orderId, toast])

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="container mx-auto p-4">
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-8 text-center">
            <Package className="h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">Заказ не найден</h2>
            <p className="text-muted-foreground mb-4">
              Заказ с указанным ID не существует или был удален.
            </p>
            <Button onClick={() => router.push("/my-orders")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Назад к заказам
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  async function handleStatusChange(newStatus: OrderStatus) {
    if (!order) return
    console.log(`[Order ${order.id}] Changing status from ${order.status} to ${newStatus}`)
    try {
      setUpdating(true)
      const updated = await updateOrderStatus(order.id, { newStatus })
      console.log(`[Order ${order.id}] Status updated successfully:`, updated.status)
      setOrder(updated)
      toast({
        title: "Успех",
        description: `Статус изменен на "${STATUS_LABELS[newStatus]}"`,
      })
    } catch (err: any) {
      console.error(`[Order ${order?.id}] Failed to update status:`, err)
      const errorMsg = err.response?.data?.message || err.message || "Не удалось изменить статус"
      toast({
        title: "Ошибка",
        description: errorMsg,
        variant: "destructive",
      })
    } finally {
      setUpdating(false)
    }
  }

  const canMarkReady = order.status === "IN_PROGRESS" || order.status === "IN_PRODUCTION"
  const canMarkCompleted = order.status === "READY"

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Заказ {order.orderNumber}</h1>
            <p className="text-muted-foreground">
              Создан: {formatDateTime(order.createdAt)}
            </p>
          </div>
        </div>
        <Badge className={STATUS_COLORS[order.status] || "bg-gray-100"}>
          {STATUS_LABELS[order.status] || order.status}
        </Badge>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Customer Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Клиент
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="font-medium text-lg">{order.customerName}</p>
              {order.customerPhone && (
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-4 w-4" />
                  {order.customerPhone}
                </p>
              )}
            </div>
            {order.deliveryAddress && (
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 mt-1 text-muted-foreground" />
                <div>
                  <p className="font-medium">Адрес доставки:</p>
                  <p className="text-muted-foreground">{order.deliveryAddress}</p>
                </div>
              </div>
            )}
            {order.deliveryDate && (
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">Доставка:</p>
                  <p className="text-muted-foreground">
                    {formatDateTime(order.deliveryDate)}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Order Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Финансы
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Сумма заказа:</span>
              <span>{formatCurrency(order.totalAmount)}</span>
            </div>
            {order.discountAmount !== undefined && order.discountAmount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Скидка:</span>
                <span>-{formatCurrency(order.discountAmount)}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between font-bold text-lg">
              <span>Итого к оплате:</span>
              <span>{formatCurrency(order.finalAmount || order.totalAmount)}</span>
            </div>
            {order.paidAmount !== undefined && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Оплачено:</span>
                <span>{formatCurrency(order.paidAmount)}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Items */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Состав заказа ({order.items?.length || 0} позиций)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {order.items && order.items.length > 0 ? (
            <div className="space-y-3">
              {order.items.map((item, index) => (
                <div
                  key={item.id || index}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-muted-foreground w-6">{index + 1}.</span>
                    <div>
                      <p className="font-medium">
                        {item.productName || item.bouquetName || "Товар"}
                      </p>
                      {item.description && (
                        <p className="text-sm text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">
                      {item.quantity} × {formatCurrency(item.unitPrice)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      = {formatCurrency(item.totalPrice || item.quantity * item.unitPrice)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-4">
              Нет позиций в заказе
            </p>
          )}
        </CardContent>
      </Card>

      {/* Notes */}
      {(order.notes || order.customerComment) && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Комментарии</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {order.notes && (
              <div>
                <p className="text-sm text-muted-foreground mb-1">Внутренние заметки:</p>
                <p>{order.notes}</p>
              </div>
            )}
            {order.customerComment && (
              <div>
                <p className="text-sm text-muted-foreground mb-1">Комментарий клиента:</p>
                <p>{order.customerComment}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Footer Actions */}
      <div className="flex justify-between mt-6">
        <Button variant="outline" onClick={() => router.push("/my-orders")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Назад
        </Button>
        <div className="flex gap-2">
          {canMarkReady && (
            <Button 
              onClick={() => handleStatusChange("READY")} 
              disabled={updating}
              className="bg-green-600 hover:bg-green-700"
            >
              {updating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Заказ готов
            </Button>
          )}
          {canMarkCompleted && (
            <Button
              onClick={() => handleStatusChange("DELIVERED")}
              disabled={updating}
            >
              {updating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Завершить заказ
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
