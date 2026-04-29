'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { getActiveOrdersByFlorist } from '@/lib/api/orders'
import { getEmployees } from '@/lib/api/employees'
import { OrderDto, EmployeeDto } from '@/lib/api/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Loader2, Package, Clock, CheckCircle, ArrowLeft, User } from 'lucide-react'
import { formatDateTime, formatCurrency } from '@/lib/utils'

const STATUS_LABELS: Record<string, string> = {
  NEW: 'Новый',
  CONFIRMED: 'Подтвержден',
  IN_PRODUCTION: 'В производстве',
  IN_PROGRESS: 'В работе',
  READY: 'Готов',
  OUT_FOR_DELIVERY: 'В доставке',
  DELIVERED: 'Доставлен',
  COMPLETED: 'Выполнен',
  CANCELLED: 'Отменен',
  RETURNED: 'Возвращен',
}

const STATUS_COLORS: Record<string, string> = {
  NEW: 'bg-blue-100 text-blue-800',
  CONFIRMED: 'bg-purple-100 text-purple-800',
  IN_PRODUCTION: 'bg-orange-100 text-orange-800',
  IN_PROGRESS: 'bg-orange-100 text-orange-800',
  READY: 'bg-green-100 text-green-800',
  OUT_FOR_DELIVERY: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-teal-100 text-teal-800',
  COMPLETED: 'bg-gray-100 text-gray-800',
  CANCELLED: 'bg-red-100 text-red-800',
  RETURNED: 'bg-yellow-100 text-yellow-800',
}

export default function MyOrdersPage() {
  const router = useRouter()
  const { user } = useAuth()
  const { toast } = useToast()
  const [myEmployeeId, setMyEmployeeId] = useState<number | null>(null)
  const [orders, setOrders] = useState<OrderDto[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingEmployees, setLoadingEmployees] = useState(true)

  // Загружаем список сотрудников чтобы найти себя
  useEffect(() => {
    async function findMyself() {
      if (!user?.email) return
      try {
        setLoadingEmployees(true)
        const response = await getEmployees({ status: 'ACTIVE' })
        const me = response.content?.find((e: EmployeeDto) => e.email === user.email)
        if (me) {
          setMyEmployeeId(me.id)
        }
      } catch (err) {
        console.error('Failed to find employee profile:', err)
      } finally {
        setLoadingEmployees(false)
      }
    }
    findMyself()
  }, [user])

  // Загружаем заказы назначенные на меня
  useEffect(() => {
    async function loadOrders() {
      if (!myEmployeeId) return
      try {
        setLoading(true)
        const data = await getActiveOrdersByFlorist(myEmployeeId)
        setOrders(data || [])
      } catch (err: any) {
        toast({
          title: 'Ошибка',
          description: 'Не удалось загрузить заказы',
          variant: 'destructive',
        })
      } finally {
        setLoading(false)
      }
    }
    loadOrders()
  }, [myEmployeeId, toast])

  const activeOrders = orders.filter(
    (o: OrderDto) => o.status !== 'COMPLETED' && o.status !== 'CANCELLED' && o.status !== 'DELIVERED'
  ) || []

  const completedOrders = orders.filter(
    (o: OrderDto) => o.status === 'COMPLETED' || o.status === 'DELIVERED'
  ) || []

  if (loadingEmployees || (loading && !orders.length && myEmployeeId)) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!myEmployeeId) {
    return (
      <div className="container mx-auto p-4">
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-8 text-center">
            <User className="h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">Профиль не найден</h2>
            <p className="text-muted-foreground mb-4">
              Не удалось найти ваш профиль сотрудника в системе.
              Обратитесь к администратору.
            </p>
            <Button onClick={() => router.push('/')}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              На главную
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Мои заказы</h1>
          <p className="text-muted-foreground">
            Заказы, назначенные на вас: {activeOrders.length} активных
          </p>
        </div>
        <Button variant="outline" onClick={() => router.push('/')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          На главную
        </Button>
      </div>

      {/* Статистика */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="flex items-center p-4">
            <div className="rounded-full bg-orange-100 p-3 mr-4">
              <Clock className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">В работе</p>
              <p className="text-2xl font-bold">
                {activeOrders.filter(o => o.status === 'IN_PRODUCTION' || o.status === 'IN_PROGRESS').length}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center p-4">
            <div className="rounded-full bg-green-100 p-3 mr-4">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Готовы</p>
              <p className="text-2xl font-bold">
                {activeOrders.filter(o => o.status === 'READY').length}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center p-4">
            <div className="rounded-full bg-blue-100 p-3 mr-4">
              <Package className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Всего активных</p>
              <p className="text-2xl font-bold">{activeOrders.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Активные заказы */}
      <Card>
        <CardHeader>
          <CardTitle>Заказы в работе</CardTitle>
        </CardHeader>
        <CardContent>
          {activeOrders.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Нет активных заказов</p>
              <p className="text-sm">Ожидайте назначения от менеджера</p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeOrders.map((order: OrderDto) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 cursor-pointer"
                  onClick={() => router.push(`/orders/${order.id}`)}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{order.orderNumber}</span>
                      <Badge className={STATUS_COLORS[order.status] || 'bg-gray-100'}>
                        {STATUS_LABELS[order.status] || order.status}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {order.customerName} · {order.items?.length || 0} позиций
                    </div>
                    <div className="text-sm">
                      Сумма: {formatCurrency(order.finalAmount)}
                    </div>
                    {order.deliveryDate && (
                      <div className="text-xs text-muted-foreground">
                        Доставка: {formatDateTime(order.deliveryDate)}
                      </div>
                    )}
                  </div>
                  <Button variant="ghost" size="sm">
                    Открыть
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Выполненные заказы */}
      {completedOrders.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Выполненные заказы</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {completedOrders.slice(0, 5).map((order: OrderDto) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between p-3 border rounded-lg opacity-60"
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="font-medium">{order.orderNumber}</span>
                    <span className="text-sm text-muted-foreground">
                      {order.customerName}
                    </span>
                  </div>
                  <span className="text-sm">
                    {formatCurrency(order.finalAmount)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
