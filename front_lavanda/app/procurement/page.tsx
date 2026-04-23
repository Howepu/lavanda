'use client'

import { useState } from 'react'
import { DashboardHeader } from '@/components/dashboard-header'
import { DashboardSidebar } from '@/components/dashboard-sidebar'
import { ProtectedRoute } from '@/components/protected-route'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertTriangle,
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock3,
  DollarSign,
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Truck,
  Users,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import {
  useProcurementMutations,
  useProcurementOrders,
  useProcurementRestockPlan,
  useSuppliers,
} from '@/hooks/use-procurement'
import {
  CreateProcurementOrderRequest,
  ProcurementOrderDto,
  ProcurementOrderStatus,
  ProcurementRestockPlanItemDto,
  RestockPriority,
  SupplierDto,
} from '@/lib/api/types'

type SupplierFormState = Omit<SupplierDto, 'id' | 'createdAt' | 'updatedAt'>
type SupplierDialogMode = 'create' | 'edit'

const ORDER_STATUS_LABELS: Record<ProcurementOrderStatus, string> = {
  PLACED: 'Размещён',
  RECEIVED: 'Принят',
  CANCELLED: 'Отменён',
}

const ORDER_STATUS_CLASSES: Record<ProcurementOrderStatus, string> = {
  PLACED: 'bg-blue-100 text-blue-800',
  RECEIVED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-gray-100 text-gray-700',
}

const PRIORITY_LABELS: Record<RestockPriority, string> = {
  CRITICAL: 'Критично',
  HIGH: 'Срочно',
  MEDIUM: 'Планово',
}

const PRIORITY_CLASSES: Record<RestockPriority, string> = {
  CRITICAL: 'bg-red-100 text-red-800',
  HIGH: 'bg-orange-100 text-orange-800',
  MEDIUM: 'bg-yellow-100 text-yellow-800',
}

function createEmptySupplierForm(): SupplierFormState {
  return {
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    city: '',
    rating: 4,
    notes: '',
    active: true,
  }
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: 0,
  }).format(value || 0)
}

function formatDate(value?: string): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('ru-RU').format(new Date(value))
}

function formatDateTime(value?: string): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function getOrderSummary(order: ProcurementOrderDto): string {
  if (!order.items || order.items.length === 0) {
    return 'Нет позиций'
  }

  const preview = order.items
    .slice(0, 2)
    .map((item) => `${item.productName} × ${item.quantityOrdered}`)
    .join(', ')

  return order.items.length > 2 ? `${preview} +${order.items.length - 2}` : preview
}

function getPriorityLabel(priority: RestockPriority): string {
  return PRIORITY_LABELS[priority] || priority
}

function getOrderStatusLabel(status: ProcurementOrderStatus): string {
  return ORDER_STATUS_LABELS[status] || status
}

export default function ProcurementPage() {
  const { toast } = useToast()

  const { data: suppliers, loading: suppliersLoading, error: suppliersError, refetch: refetchSuppliers } = useSuppliers()
  const { data: restockPlan, loading: restockPlanLoading, error: restockPlanError, refetch: refetchRestockPlan } = useProcurementRestockPlan()
  const { data: orders, loading: ordersLoading, error: ordersError, refetch: refetchOrders } = useProcurementOrders()
  const {
    loading: mutationLoading,
    createSupplier,
    updateSupplier,
    deleteSupplier,
    createOrderFromRestockPlan,
    receiveOrder,
  } = useProcurementMutations()

  const [supplierDialogOpen, setSupplierDialogOpen] = useState(false)
  const [supplierDialogMode, setSupplierDialogMode] = useState<SupplierDialogMode>('create')
  const [editingSupplierId, setEditingSupplierId] = useState<number | null>(null)
  const [supplierForm, setSupplierForm] = useState<SupplierFormState>(createEmptySupplierForm())

  const [orderDialogOpen, setOrderDialogOpen] = useState(false)
  const [selectedSupplierId, setSelectedSupplierId] = useState('')
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('')
  const [orderNotes, setOrderNotes] = useState('')

  const activeSuppliers = suppliers.filter((supplier) => supplier.active !== false)
  const planItems = restockPlan?.items ?? []
  const totalBudget = restockPlan?.estimatedBudget ?? 0
  const totalQuantity = restockPlan?.totalSuggestedQuantity ?? 0
  const criticalCount = restockPlan?.criticalCount ?? 0
  const openOrdersCount = orders.filter((order) => order.status === 'PLACED').length
  const receivedOrdersCount = orders.filter((order) => order.status === 'RECEIVED').length
  const totalSuppliersCount = suppliers.length
  const activeSuppliersCount = activeSuppliers.length

  const aggregatedError = suppliersError || restockPlanError || ordersError

  const refreshAll = () => {
    refetchSuppliers()
    refetchRestockPlan()
    refetchOrders()
  }

  const openSupplierDialog = (supplier?: SupplierDto | null) => {
    if (supplier && typeof supplier === 'object' && 'id' in supplier) {
      setSupplierDialogMode('edit')
      setEditingSupplierId(supplier.id)
      setSupplierForm({
        name: supplier.name,
        contactPerson: supplier.contactPerson || '',
        phone: supplier.phone || '',
        email: supplier.email || '',
        city: supplier.city || '',
        rating: supplier.rating ?? 0,
        notes: supplier.notes || '',
        active: supplier.active !== false,
      })
    } else {
      setSupplierDialogMode('create')
      setEditingSupplierId(null)
      setSupplierForm(createEmptySupplierForm())
    }

    setSupplierDialogOpen(true)
  }

  const handleSaveSupplier = async () => {
    const payload = {
      name: supplierForm.name.trim(),
      contactPerson: (supplierForm.contactPerson ?? '').trim() || undefined,
      phone: (supplierForm.phone ?? '').trim() || undefined,
      email: (supplierForm.email ?? '').trim() || undefined,
      city: (supplierForm.city ?? '').trim() || undefined,
      rating: Number.isFinite(supplierForm.rating) ? supplierForm.rating : 0,
      notes: (supplierForm.notes ?? '').trim() || undefined,
      active: supplierForm.active,
    }

    const result = supplierDialogMode === 'create'
      ? await createSupplier(payload)
      : editingSupplierId !== null
        ? await updateSupplier(editingSupplierId, payload)
        : null

    if (result) {
      toast({
        title: supplierDialogMode === 'create' ? 'Поставщик добавлен' : 'Поставщик обновлён',
        description: result.name,
      })
      setSupplierDialogOpen(false)
      setSupplierForm(createEmptySupplierForm())
      setEditingSupplierId(null)
      refetchSuppliers()
    } else {
      toast({
        title: 'Ошибка',
        description: 'Не удалось сохранить поставщика',
        variant: 'destructive',
      })
    }
  }

  const handleToggleSupplierActive = async (supplier: SupplierDto) => {
    const result = await updateSupplier(supplier.id, { ...supplier, active: !supplier.active })

    if (result) {
      toast({
        title: result.active ? 'Поставщик активирован' : 'Поставщик отключён',
        description: result.name,
      })
      refetchSuppliers()
    } else {
      toast({
        title: 'Ошибка',
        description: 'Не удалось изменить статус поставщика',
        variant: 'destructive',
      })
    }
  }

  const openOrderDialog = () => {
    if (activeSuppliers.length === 0) {
      toast({
        title: 'Нужен поставщик',
        description: 'Сначала добавьте хотя бы одного активного поставщика',
        variant: 'destructive',
      })
      return
    }

    if (restockPlanLoading) {
      toast({
        title: 'План пополнения загружается',
        description: 'Дождитесь расчёта плана перед созданием заказа',
        variant: 'destructive',
      })
      return
    }

    if (restockPlanError) {
      toast({
        title: 'План пополнения недоступен',
        description: 'Исправьте ошибку расчёта и обновите страницу',
        variant: 'destructive',
      })
      return
    }

    if (planItems.length === 0) {
      toast({
        title: 'Нет позиций для заказа',
        description: 'Сейчас система не видит потребности на пополнение. Проверьте минимальные остатки и обновите склад.',
        variant: 'destructive',
      })
      return
    }

    setSelectedSupplierId(String(activeSuppliers[0].id))
    setExpectedDeliveryDate(new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10))
    setOrderNotes('')
    setOrderDialogOpen(true)
  }

  const handleCreateOrder = async () => {
    if (!selectedSupplierId) {
      toast({
        title: 'Выберите поставщика',
        description: 'Без поставщика заказ не может быть создан',
        variant: 'destructive',
      })
      return
    }

    const payload: CreateProcurementOrderRequest = {
      supplierId: Number(selectedSupplierId),
      expectedDeliveryDate: expectedDeliveryDate || undefined,
      notes: orderNotes.trim() || undefined,
    }

    const result = await createOrderFromRestockPlan(payload)
    if (result) {
      toast({
        title: 'Заказ сформирован',
        description: `${result.orderNumber} создан по актуальному плану пополнения`,
      })
      setOrderDialogOpen(false)
      refetchOrders()
      refetchRestockPlan()
    } else {
      toast({
        title: 'Ошибка',
        description: 'Не удалось создать заказ закупки',
        variant: 'destructive',
      })
    }
  }

  const handleReceiveOrder = async (order: ProcurementOrderDto) => {
    if (!window.confirm(`Принять заказ ${order.orderNumber}?`)) {
      return
    }

    const result = await receiveOrder(order.id)
    if (result) {
      toast({
        title: 'Приёмка завершена',
        description: `${result.orderNumber} проведён на склад`,
      })
      refetchOrders()
      refetchRestockPlan()
    } else {
      toast({
        title: 'Ошибка',
        description: 'Не удалось провести приёмку заказа',
        variant: 'destructive',
      })
    }
  }

  const renderSupplierStatus = (supplier: SupplierDto) => {
    if (supplier.active === false) {
      return <Badge className="bg-gray-100 text-gray-700">Неактивен</Badge>
    }

    return <Badge className="bg-green-100 text-green-800">Активен</Badge>
  }

  return (
    <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex flex-1 flex-col">
          <DashboardHeader />
          <main className="flex-1 overflow-x-hidden space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="text-2xl font-bold text-balance sm:text-3xl">Закупки и поставщики</h1>
                <p className="text-sm text-muted-foreground sm:text-base">
                  План пополнения, поставщики и приёмка поступлений в одном рабочем контуре
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <Button variant="outline" onClick={refreshAll} className="w-full sm:w-auto">
                  <RefreshCw className={`mr-2 h-4 w-4 ${(suppliersLoading || restockPlanLoading || ordersLoading) ? 'animate-spin' : ''}`} />
                  Обновить
                </Button>
                <Button variant="outline" onClick={() => openSupplierDialog()} className="w-full sm:w-auto">
                  <Truck className="mr-2 h-4 w-4" />
                  Поставщик
                </Button>
                <Button onClick={openOrderDialog} className="w-full bg-primary hover:bg-primary/90 sm:w-auto" disabled={mutationLoading}>
                  <Plus className="mr-2 h-4 w-4" />
                  Создать заказ
                </Button>
              </div>
            </div>

            {aggregatedError && (
              <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-medium">Часть данных временно недоступна</p>
                  <div className="mt-1 space-y-1 text-xs opacity-90">
                    {suppliersError && <p>Поставщики: {suppliersError.message}</p>}
                    {restockPlanError && <p>План пополнения: {restockPlanError.message}</p>}
                    {ordersError && <p>Заказы: {ordersError.message}</p>}
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <Card>
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Поставщики</p>
                    <p className="mt-1 text-2xl font-bold">{totalSuppliersCount}</p>
                  </div>
                  <div className="rounded-full bg-blue-100 p-3 text-blue-700">
                    <Users className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Активные</p>
                    <p className="mt-1 text-2xl font-bold">{activeSuppliersCount}</p>
                  </div>
                  <div className="rounded-full bg-green-100 p-3 text-green-700">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Заказы к приёмке</p>
                    <p className="mt-1 text-2xl font-bold">{openOrdersCount}</p>
                    <p className="text-xs text-muted-foreground">Принято: {receivedOrdersCount}</p>
                  </div>
                  <div className="rounded-full bg-orange-100 p-3 text-orange-700">
                    <Clock3 className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Бюджет закупки</p>
                    <p className="mt-1 text-2xl font-bold">{formatCurrency(totalBudget)}</p>
                    <p className="text-xs text-muted-foreground">{totalQuantity} позиций в заказе</p>
                  </div>
                  <div className="rounded-full bg-violet-100 p-3 text-violet-700">
                    <DollarSign className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </div>

            <Tabs defaultValue="plan" className="space-y-4">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="plan">План</TabsTrigger>
                <TabsTrigger value="suppliers">Поставщики</TabsTrigger>
                <TabsTrigger value="orders">Заказы</TabsTrigger>
              </TabsList>

              <TabsContent value="plan" className="space-y-4">
                <Card>
                  <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <CardTitle className="flex items-center gap-2">
                        <Package className="h-5 w-5 text-primary" />
                        План пополнения
                      </CardTitle>
                      <CardDescription className="space-y-1">
                        <div>Основан на minStock, текущем остатке и буфере 20% для закупки без дефицита</div>
                        {restockPlan?.generatedAt && (
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <CalendarDays className="h-3.5 w-3.5" />
                            Обновлено: {formatDateTime(restockPlan.generatedAt)}
                          </div>
                        )}
                      </CardDescription>
                    </div>
                    <Button onClick={openOrderDialog} className="w-full sm:w-auto" disabled={planItems.length === 0}>
                      <Plus className="mr-2 h-4 w-4" />
                      Создать заказ по плану
                    </Button>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-3 md:grid-cols-4">
                      <div className="rounded-lg border bg-muted/30 p-3">
                        <div className="text-xs text-muted-foreground">Позиции к заказу</div>
                        <div className="mt-1 text-2xl font-bold">{planItems.length}</div>
                      </div>
                      <div className="rounded-lg border bg-muted/30 p-3">
                        <div className="text-xs text-muted-foreground">Критичные позиции</div>
                        <div className="mt-1 text-2xl font-bold text-red-600">{criticalCount}</div>
                      </div>
                      <div className="rounded-lg border bg-muted/30 p-3">
                        <div className="text-xs text-muted-foreground">Всего к закупке</div>
                        <div className="mt-1 text-2xl font-bold">{totalQuantity}</div>
                      </div>
                      <div className="rounded-lg border bg-muted/30 p-3">
                        <div className="text-xs text-muted-foreground">Оценка бюджета</div>
                        <div className="mt-1 text-2xl font-bold">{formatCurrency(totalBudget)}</div>
                      </div>
                    </div>

                    {restockPlanLoading ? (
                      <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Считаем план пополнения...
                      </div>
                    ) : planItems.length > 0 ? (
                      <div className="overflow-x-auto rounded-lg border">
                        <table className="w-full min-w-[900px]">
                          <thead className="bg-muted/60 text-left text-sm">
                            <tr>
                              <th className="px-4 py-3 font-medium">Товар</th>
                              <th className="px-4 py-3 font-medium">Остаток</th>
                              <th className="px-4 py-3 font-medium">Заказать</th>
                              <th className="px-4 py-3 font-medium">Буфер</th>
                              <th className="px-4 py-3 font-medium">Стоимость</th>
                              <th className="px-4 py-3 font-medium">Приоритет</th>
                              <th className="px-4 py-3 font-medium">Категория</th>
                            </tr>
                          </thead>
                          <tbody>
                            {planItems.map((item: ProcurementRestockPlanItemDto) => (
                              <tr key={item.productId} className="border-t text-sm hover:bg-muted/30">
                                <td className="px-4 py-3">
                                  <div className="font-medium">{item.productName}</div>
                                  <div className="text-xs text-muted-foreground">{item.articleNumber}</div>
                                </td>
                                <td className="px-4 py-3">
                                  <div>{item.currentQuantity}</div>
                                  <div className="text-xs text-muted-foreground">Минимум {item.minStock}</div>
                                </td>
                                <td className="px-4 py-3 font-medium">{item.suggestedQuantity}</td>
                                <td className="px-4 py-3">{item.safetyBuffer}</td>
                                <td className="px-4 py-3 font-medium">{formatCurrency(item.estimatedCost)}</td>
                                <td className="px-4 py-3">
                                  <Badge className={PRIORITY_CLASSES[item.priority]}>{getPriorityLabel(item.priority)}</Badge>
                                </td>
                                <td className="px-4 py-3 text-muted-foreground">{item.categoryName || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                        Сейчас все флористические позиции выше порога minStock, закупка не требуется.
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="suppliers" className="space-y-4">
                <Card>
                  <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <CardTitle className="flex items-center gap-2">
                        <Truck className="h-5 w-5 text-primary" />
                        Поставщики
                      </CardTitle>
                      <CardDescription>
                        Управление контактами поставщиков и их активностью
                      </CardDescription>
                    </div>
                    <Button onClick={() => openSupplierDialog()} className="w-full sm:w-auto">
                      <Plus className="mr-2 h-4 w-4" />
                      Новый поставщик
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {suppliersLoading ? (
                      <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Загружаем поставщиков...
                      </div>
                    ) : suppliers.length > 0 ? (
                      <div className="overflow-x-auto rounded-lg border">
                        <table className="w-full min-w-[900px]">
                          <thead className="bg-muted/60 text-left text-sm">
                            <tr>
                              <th className="px-4 py-3 font-medium">Поставщик</th>
                              <th className="px-4 py-3 font-medium">Контакты</th>
                              <th className="px-4 py-3 font-medium">Город</th>
                              <th className="px-4 py-3 font-medium">Рейтинг</th>
                              <th className="px-4 py-3 font-medium">Статус</th>
                              <th className="px-4 py-3 font-medium">Действия</th>
                            </tr>
                          </thead>
                          <tbody>
                            {suppliers.map((supplier) => (
                              <tr key={supplier.id} className="border-t text-sm hover:bg-muted/30">
                                <td className="px-4 py-3">
                                  <div className="font-medium">{supplier.name}</div>
                                  <div className="text-xs text-muted-foreground">{supplier.notes || 'Нет комментария'}</div>
                                </td>
                                <td className="px-4 py-3">
                                  <div>{supplier.contactPerson || '—'}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {supplier.phone || '—'}{supplier.email ? ` · ${supplier.email}` : ''}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-muted-foreground">{supplier.city || '—'}</td>
                                <td className="px-4 py-3 font-medium">{supplier.rating ?? 0}/5</td>
                                <td className="px-4 py-3">{renderSupplierStatus(supplier)}</td>
                                <td className="px-4 py-3">
                                  <div className="flex flex-wrap gap-2">
                                    <Button variant="outline" size="sm" onClick={() => openSupplierDialog(supplier)}>
                                      <Pencil className="mr-2 h-4 w-4" />
                                      Правка
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleToggleSupplierActive(supplier)}
                                      disabled={mutationLoading}
                                    >
                                      {supplier.active === false ? <CheckCircle2 className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                                      {supplier.active === false ? 'Активировать' : 'Отключить'}
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                        Пока нет поставщиков. Добавьте хотя бы одного, чтобы создавать заказы закупки.
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="orders" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <RotateCcw className="h-5 w-5 text-primary" />
                      Заказы закупки и приёмка
                    </CardTitle>
                    <CardDescription>
                      Приёмка создаёт партии свежести и синхронизирует остатки на складе
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {ordersLoading ? (
                      <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Загружаем заказы...
                      </div>
                    ) : orders.length > 0 ? (
                      <div className="space-y-3">
                        {orders.map((order) => (
                          <div key={order.id} className="rounded-lg border p-4">
                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold">{order.orderNumber}</span>
                                  <Badge className={ORDER_STATUS_CLASSES[order.status]}>{getOrderStatusLabel(order.status)}</Badge>
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  Поставщик: {order.supplierName || '—'} · Создан: {formatDate(order.orderDate)}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  Доставка: {formatDate(order.expectedDeliveryDate)} · Приёмка: {formatDate(order.receivedAt)}
                                </div>
                              </div>

                              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                <div className="text-right">
                                  <div className="text-sm text-muted-foreground">Сумма</div>
                                  <div className="text-lg font-semibold">{formatCurrency(order.totalAmount || 0)}</div>
                                </div>
                                <Button
                                  variant="outline"
                                  onClick={() => handleReceiveOrder(order)}
                                  disabled={mutationLoading || order.status !== 'PLACED'}
                                >
                                  <CheckCircle2 className="mr-2 h-4 w-4" />
                                  Принять
                                </Button>
                              </div>
                            </div>

                            <div className="mt-4 rounded-lg bg-muted/30 p-3 text-sm">
                              <div className="mb-1 font-medium">Содержимое заказа</div>
                              <div className="text-muted-foreground">{getOrderSummary(order)}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                        Заказов закупки пока нет. Сформируйте первый заказ из плана пополнения.
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </div>

      <Dialog open={supplierDialogOpen} onOpenChange={setSupplierDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{supplierDialogMode === 'create' ? 'Новый поставщик' : 'Редактирование поставщика'}</DialogTitle>
            <DialogDescription>Заполните контактные данные и статус партнёра</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="supplier-name">Название *</Label>
              <Input
                id="supplier-name"
                value={supplierForm.name}
                onChange={(event) => setSupplierForm((prev) => ({ ...prev, name: event.target.value }))}
                placeholder="Например, Цветочная база Москва"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="supplier-contact">Контактное лицо</Label>
              <Input
                id="supplier-contact"
                value={supplierForm.contactPerson}
                onChange={(event) => setSupplierForm((prev) => ({ ...prev, contactPerson: event.target.value }))}
                placeholder="Имя менеджера"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="supplier-rating">Рейтинг</Label>
              <Input
                id="supplier-rating"
                type="number"
                min={0}
                max={5}
                step={1}
                value={supplierForm.rating}
                onChange={(event) => setSupplierForm((prev) => ({ ...prev, rating: Number(event.target.value) }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="supplier-phone">Телефон</Label>
              <Input
                id="supplier-phone"
                value={supplierForm.phone}
                onChange={(event) => setSupplierForm((prev) => ({ ...prev, phone: event.target.value }))}
                placeholder="+7 ..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="supplier-email">Email</Label>
              <Input
                id="supplier-email"
                value={supplierForm.email}
                onChange={(event) => setSupplierForm((prev) => ({ ...prev, email: event.target.value }))}
                placeholder="sales@example.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="supplier-city">Город</Label>
              <Input
                id="supplier-city"
                value={supplierForm.city}
                onChange={(event) => setSupplierForm((prev) => ({ ...prev, city: event.target.value }))}
                placeholder="Москва"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="supplier-notes">Комментарий</Label>
              <Textarea
                id="supplier-notes"
                value={supplierForm.notes}
                onChange={(event) => setSupplierForm((prev) => ({ ...prev, notes: event.target.value }))}
                placeholder="Условия доставки, типичный ассортимент, договорённости"
                rows={4}
              />
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={supplierForm.active}
                  onChange={(event) => setSupplierForm((prev) => ({ ...prev, active: event.target.checked }))}
                  className="h-4 w-4 rounded border-border"
                />
                Поставщик активен
              </label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSupplierDialogOpen(false)}>
              Отмена
            </Button>
            <Button onClick={handleSaveSupplier} disabled={mutationLoading || !supplierForm.name.trim()}>
              <Plus className="mr-2 h-4 w-4" />
              {supplierDialogMode === 'create' ? 'Добавить' : 'Сохранить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={orderDialogOpen} onOpenChange={setOrderDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Создать заказ закупки</DialogTitle>
            <DialogDescription>Заказ будет сформирован по текущему плану пополнения</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="order-supplier">Поставщик *</Label>
              <select
                id="order-supplier"
                value={selectedSupplierId}
                onChange={(event) => setSelectedSupplierId(event.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
              >
                {activeSuppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="order-date">Ожидаемая дата поставки</Label>
              <Input
                id="order-date"
                type="date"
                value={expectedDeliveryDate}
                onChange={(event) => setExpectedDeliveryDate(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="order-notes">Комментарий</Label>
              <Textarea
                id="order-notes"
                value={orderNotes}
                onChange={(event) => setOrderNotes(event.target.value)}
                placeholder="Дополнительные пожелания к поставке"
                rows={4}
              />
            </div>

            <div className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">
              В заказ войдут {planItems.length} позиций на сумму {formatCurrency(totalBudget)}.
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOrderDialogOpen(false)}>
              Отмена
            </Button>
            <Button onClick={handleCreateOrder} disabled={mutationLoading || planItems.length === 0 || !selectedSupplierId}>
              <Package className="mr-2 h-4 w-4" />
              Сформировать заказ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  )
}