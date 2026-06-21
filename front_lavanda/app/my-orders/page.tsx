'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { getActiveOrdersByFlorist } from '@/lib/api/orders'
import { getEmployees } from '@/lib/api/employees'
import { getBouquetTemplateById, BouquetIngredientDto } from '@/lib/api/bouquets'
import { OrderDto, EmployeeDto, OrderItemDto } from '@/lib/api/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Loader2, Package, Clock, CheckCircle, ArrowLeft, User, ChevronDown, ChevronUp, Flower2, RefreshCw } from 'lucide-react'
import { formatDateTime, formatCurrency } from '@/lib/utils'

const INGREDIENT_TYPE_ICON: Record<string, string> = {
  FLOWER: '🌸',
  GREENERY: '🌿',
  PACKAGING: '📦',
  RIBBON: '🎀',
  ACCESSORY: '🎁',
  OTHER: '➕',
}

const INGREDIENT_TYPE_LABEL: Record<string, string> = {
  FLOWER: 'Цветок',
  GREENERY: 'Зелень',
  PACKAGING: 'Упаковка',
  RIBBON: 'Лента',
  ACCESSORY: 'Аксессуар',
  OTHER: 'Прочее',
}

const STATUS_LABELS: Record<string, string> = {
  NEW: 'Новый',
  CONFIRMED: 'Подтвержден',
  IN_PRODUCTION: 'В производстве',
  IN_PROGRESS: 'В работе',
  READY: 'Готов',
  OUT_FOR_DELIVERY: 'В доставке',
  DELIVERED: 'Выполнен',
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
  DELIVERED: 'bg-emerald-100 text-emerald-800',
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
  const [expandedOrders, setExpandedOrders] = useState<Set<number>>(new Set())
  // productId -> ingredients (null = not a bouquet, undefined = not loaded yet)
  const [ingredientCache, setIngredientCache] = useState<Record<number, BouquetIngredientDto[] | null>>({})

  const loadIngredients = async (productIds: number[], currentCache: Record<number, BouquetIngredientDto[] | null>) => {
    const uncached = productIds.filter(id => !(id in currentCache))
    if (uncached.length === 0) return
    const results = await Promise.all(
      uncached.map(async id => {
        try {
          const template = await getBouquetTemplateById(id)
          return { id, ingredients: template.ingredients ?? [] }
        } catch (err) {
          console.warn(`[my-orders] Не удалось загрузить шаблон букета id=${id}:`, err)
          return { id, ingredients: null as BouquetIngredientDto[] | null }
        }
      })
    )
    setIngredientCache(prev => {
      const next = { ...prev }
      results.forEach(r => { next[r.id] = r.ingredients })
      return next
    })
  }

  const toggleExpanded = (order: OrderDto) => {
    const orderId = order.id
    const isCurrentlyExpanded = expandedOrders.has(orderId)
    setExpandedOrders(prev => {
      const next = new Set(prev)
      isCurrentlyExpanded ? next.delete(orderId) : next.add(orderId)
      return next
    })
    if (!isCurrentlyExpanded) {
      const productIds = (order.items ?? []).map(i => i.productId)
      loadIngredients(productIds, ingredientCache)
    }
  }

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
    (o: OrderDto) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED'
  ) || []

  const completedOrders = orders.filter(
    (o: OrderDto) => o.status === 'DELIVERED'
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

  const loadOrders = async () => {
    if (!myEmployeeId) return
    try {
      setLoading(true)
      const data = await getActiveOrdersByFlorist(myEmployeeId)
      setOrders(data || [])
    } catch {
      toast({ title: 'Ошибка', description: 'Не удалось обновить заказы', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-4 space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Flower2 className="h-6 w-6 text-pink-500" />
            Мои заказы
          </h1>
          <p className="text-muted-foreground text-sm">
            Активных: {activeOrders.length}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={loadOrders} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <Button variant="outline" onClick={() => router.push('/')}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Назад
          </Button>
        </div>
      </div>

      {/* Статистика */}
      <div className="grid gap-3 grid-cols-3">
        <Card className="border-orange-200 bg-orange-50">
          <CardContent className="p-3 text-center">
            <Clock className="h-5 w-5 text-orange-600 mx-auto mb-1" />
            <p className="text-2xl font-bold text-orange-900">
              {activeOrders.filter(o => o.status === 'IN_PRODUCTION' || o.status === 'IN_PROGRESS').length}
            </p>
            <p className="text-xs text-orange-700">В работе</p>
          </CardContent>
        </Card>
        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-3 text-center">
            <CheckCircle className="h-5 w-5 text-green-600 mx-auto mb-1" />
            <p className="text-2xl font-bold text-green-900">
              {activeOrders.filter(o => o.status === 'READY').length}
            </p>
            <p className="text-xs text-green-700">Готовы</p>
          </CardContent>
        </Card>
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-3 text-center">
            <Package className="h-5 w-5 text-blue-600 mx-auto mb-1" />
            <p className="text-2xl font-bold text-blue-900">{activeOrders.length}</p>
            <p className="text-xs text-blue-700">Всего</p>
          </CardContent>
        </Card>
      </div>

      {/* Активные заказы */}
      {activeOrders.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12 text-muted-foreground">
            <Package className="h-12 w-12 mx-auto mb-4 opacity-40" />
            <p className="font-medium">Нет активных заказов</p>
            <p className="text-sm mt-1">Ожидайте назначения от менеджера</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {activeOrders.map((order: OrderDto) => {
            const isExpanded = expandedOrders.has(order.id)
            const hasItems = order.items && order.items.length > 0
            return (
              <Card key={order.id} className="overflow-hidden">
                {/* Шапка заказа */}
                <div
                  className="p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => toggleExpanded(order)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-base">{order.orderNumber}</span>
                        <Badge className={STATUS_COLORS[order.status] || 'bg-gray-100'}>
                          {STATUS_LABELS[order.status] || order.status}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        👤 {order.customerName}
                        {order.customerPhone && <span> · {order.customerPhone}</span>}
                      </div>
                      {order.deliveryDate && (
                        <div className="text-xs text-muted-foreground">
                          🕐 Доставка: {formatDateTime(order.deliveryDate)}
                        </div>
                      )}
                      <div className="text-xs text-muted-foreground">
                        📦 {order.items?.length || 0} позиций · {formatCurrency(order.finalAmount)}
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="shrink-0">
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                {/* Состав заказа */}
                {isExpanded && (
                  <div className="border-t bg-muted/20">
                    <div className="px-4 py-3 space-y-3">
                      {hasItems ? (
                        order.items.map((item: OrderItemDto, idx: number) => {
                          const ingredients = ingredientCache[item.productId]
                          const isLoading = !(item.productId in ingredientCache)
                          const isBouquet = Array.isArray(ingredients) && ingredients.length > 0
                          return (
                            <div key={item.id ?? idx} className="rounded-xl border bg-white overflow-hidden">
                              {/* Позиция заказа */}
                              <div className="flex items-center justify-between px-3 py-2 bg-slate-50">
                                <div className="flex items-center gap-2">
                                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-pink-100 text-pink-700 font-bold text-sm">
                                    {item.quantity}
                                  </span>
                                  <div>
                                    <p className="font-semibold text-sm">{item.productName}</p>
                                    {item.productSku && (
                                      <p className="text-xs text-muted-foreground">Арт: {item.productSku}</p>
                                    )}
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  {isBouquet && (
                                    <Badge variant="outline" className="text-xs border-pink-200 text-pink-700">Букет</Badge>
                                  )}
                                </div>
                              </div>

                              {/* Ингредиенты букета */}
                              {isLoading ? (
                                <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
                                  <Loader2 className="h-3 w-3 animate-spin" /> Загрузка состава...
                                </div>
                              ) : isBouquet ? (
                                <div className="px-3 pb-2 pt-1 space-y-1">
                                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Из чего собирать:</p>
                                  {ingredients.map((ing: BouquetIngredientDto) => (
                                    <div key={ing.id} className="flex items-center justify-between text-sm">
                                      <div className="flex items-center gap-2">
                                        <span className="text-base">{INGREDIENT_TYPE_ICON[ing.ingredientType] ?? '•'}</span>
                                        <span>{ing.materialName}</span>
                                        {ing.isSubstitutable && (
                                          <span className="text-xs text-muted-foreground">(можно заменить)</span>
                                        )}
                                      </div>
                                      <span className="font-semibold tabular-nums">
                                        {Number(ing.quantity)} {ing.measurementUnit || 'шт'}
                                      </span>
                                    </div>
                                  ))}
                                  {ingredients.some(i => i.notes) && (
                                    <div className="mt-1 text-xs text-muted-foreground">
                                      {ingredients.filter(i => i.notes).map(i => (
                                        <div key={i.id}>💬 {i.materialName}: {i.notes}</div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ) : null}
                            </div>
                          )
                        })
                      ) : (
                        <p className="text-sm text-muted-foreground py-1">Состав не указан</p>
                      )}

                      {order.notes && (
                        <div className="rounded-lg border border-yellow-200 bg-yellow-50 px-3 py-2">
                          <p className="text-xs font-medium text-yellow-800">💬 Примечание к заказу:</p>
                          <p className="text-sm text-yellow-900 mt-0.5">{order.notes}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      {/* Выполненные заказы */}
      {completedOrders.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Выполненные сегодня</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-0">
            {completedOrders.slice(0, 5).map((order: OrderDto) => (
              <div key={order.id} className="flex items-center justify-between p-2 rounded-lg opacity-60">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="font-medium text-sm">{order.orderNumber}</span>
                  <span className="text-xs text-muted-foreground">{order.customerName}</span>
                </div>
                <span className="text-sm">{formatCurrency(order.finalAmount)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
