"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Edit, Trash2, Percent, Users, Package, Loader2, RefreshCw } from "lucide-react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { useDiscounts, useDiscountMutations } from "@/hooks/use-discounts"
import { DiscountDto, DiscountType, DiscountStatus, CreateDiscountRequest, UpdateDiscountRequest } from "@/lib/api/types"
import { useToast } from "@/hooks/use-toast"

// Маппинг статусов для отображения
const STATUS_LABELS: Record<DiscountStatus, string> = {
  'ACTIVE': 'Активна',
  'INACTIVE': 'Неактивна',
  'EXPIRED': 'Истекла',
  'SCHEDULED': 'Запланирована',
  'PAUSED': 'Приостановлена',
}

const TYPE_LABELS: Record<DiscountType, string> = {
  'PERCENTAGE': 'Процентная',
  'FIXED_AMOUNT': 'Фиксированная',
}

// Fallback mock data when API is not available
const MOCK_DISCOUNTS: DiscountDto[] = [
  {
    id: 1,
    name: "Весенняя распродажа",
    discountType: "PERCENTAGE",
    discountValue: 25,
    promoCode: "SPRING25",
    startDate: "2024-03-01",
    endDate: "2024-03-31",
    status: "ACTIVE",
    usageCount: 156,
    usageLimit: 500,
    description: "Скидка на все товары",
    createdAt: "2024-03-01T00:00:00",
    updatedAt: "2024-03-01T00:00:00",
  },
  {
    id: 2,
    name: "Скидка для VIP клиентов",
    discountType: "PERCENTAGE",
    discountValue: 15,
    promoCode: "VIP15",
    startDate: "2024-01-01",
    endDate: "2024-12-31",
    status: "ACTIVE",
    usageCount: 89,
    description: "Премиум букеты",
    createdAt: "2024-01-01T00:00:00",
    updatedAt: "2024-01-01T00:00:00",
  },
  {
    id: 3,
    name: "Фиксированная скидка",
    discountType: "FIXED_AMOUNT",
    discountValue: 500,
    promoCode: "SAVE500",
    startDate: "2024-02-15",
    endDate: "2024-04-15",
    status: "INACTIVE",
    usageCount: 23,
    usageLimit: 100,
    description: "Композиции",
    createdAt: "2024-02-15T00:00:00",
    updatedAt: "2024-02-15T00:00:00",
  },
]

export default function DiscountsPage() {
  const [selectedDiscount, setSelectedDiscount] = useState<DiscountDto | null>(null)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [page, setPage] = useState(0)
  
  // Form state for new discount
  const [newDiscountData, setNewDiscountData] = useState({
    name: "",
    promoCode: "",
    discountType: "PERCENTAGE" as DiscountType,
    discountValue: 0,
    startDate: "",
    endDate: "",
    usageLimit: undefined as number | undefined,
    description: "",
    isActive: true,
  })

  // Edit form state
  const [editDiscountData, setEditDiscountData] = useState({
    name: "",
    discountType: "PERCENTAGE" as DiscountType,
    discountValue: 0,
    startDate: "",
    endDate: "",
    usageLimit: undefined as number | undefined,
    description: "",
  })

  const { toast } = useToast()
  const { data: discountsData, loading: discountsLoading, error: discountsError, refetch: refetchDiscounts } = useDiscounts({ page, size: 20 })
  const { createDiscount, updateDiscount, activateDiscount, deactivateDiscount, deleteDiscount, loading: mutationLoading } = useDiscountMutations()

  // Use API data if available, otherwise fallback to mock data
  const discounts = discountsError ? MOCK_DISCOUNTS : (discountsData?.content || MOCK_DISCOUNTS)
  const useMockData = !!discountsError || !discountsData

  const activeDiscounts = discounts.filter(d => d.status === 'ACTIVE')
  const scheduledDiscounts = discounts.filter(d => d.status === 'SCHEDULED')
  const expiredDiscounts = discounts.filter(d => d.status === 'EXPIRED' || d.status === 'INACTIVE')

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(amount)
  }

  const handleCreateDiscount = async () => {
    const request: CreateDiscountRequest = {
      name: newDiscountData.name,
      promoCode: newDiscountData.promoCode.toUpperCase(),
      discountType: newDiscountData.discountType,
      discountValue: newDiscountData.discountValue,
      startDate: newDiscountData.startDate,
      endDate: newDiscountData.endDate,
      usageLimit: newDiscountData.usageLimit,
      description: newDiscountData.description,
      activateImmediately: newDiscountData.isActive,
    }
    const result = await createDiscount(request)
    if (result) {
      toast({ title: "Скидка создана", description: `${newDiscountData.name} успешно создана` })
      setIsCreateDialogOpen(false)
      setNewDiscountData({
        name: "",
        promoCode: "",
        discountType: "PERCENTAGE",
        discountValue: 0,
        startDate: "",
        endDate: "",
        usageLimit: undefined,
        description: "",
        isActive: true,
      })
      refetchDiscounts()
    } else {
      toast({ title: "Ошибка", description: "Не удалось создать скидку. Проверьте подключение к серверу.", variant: "destructive" })
    }
  }

  const handleToggleStatus = async (discount: DiscountDto) => {
    let result
    if (discount.status === 'ACTIVE') {
      result = await deactivateDiscount(discount.id)
      if (result) {
        toast({ title: "Скидка деактивирована" })
      }
    } else {
      result = await activateDiscount(discount.id)
      if (result) {
        toast({ title: "Скидка активирована" })
      }
    }
    if (result) {
      refetchDiscounts()
    } else {
      toast({ title: "Ошибка", description: "Не удалось изменить статус", variant: "destructive" })
    }
  }

  const handleEditDiscount = (discount: DiscountDto) => {
    setSelectedDiscount(discount)
    setEditDiscountData({
      name: discount.name,
      discountType: discount.discountType,
      discountValue: discount.discountValue,
      startDate: discount.startDate,
      endDate: discount.endDate,
      usageLimit: discount.usageLimit,
      description: discount.description || "",
    })
    setIsEditDialogOpen(true)
  }

  const handleUpdateDiscount = async () => {
    if (!selectedDiscount) return
    const request: UpdateDiscountRequest = {
      name: editDiscountData.name,
      discountType: editDiscountData.discountType,
      discountValue: editDiscountData.discountValue,
      startDate: editDiscountData.startDate,
      endDate: editDiscountData.endDate,
      usageLimit: editDiscountData.usageLimit,
      description: editDiscountData.description,
    }
    const result = await updateDiscount(selectedDiscount.id, request)
    if (result) {
      toast({ title: "Скидка обновлена", description: `${editDiscountData.name} успешно обновлена` })
      setIsEditDialogOpen(false)
      setSelectedDiscount(null)
      refetchDiscounts()
    } else {
      toast({ title: "Ошибка", description: "Не удалось обновить скидку", variant: "destructive" })
    }
  }

  const handleDeleteDiscount = async (discount: DiscountDto) => {
    if (confirm(`Удалить скидку "${discount.name}"?`)) {
      const success = await deleteDiscount(discount.id)
      if (success) {
        toast({ title: "Скидка удалена", description: `"${discount.name}" была удалена` })
        refetchDiscounts()
      } else {
        toast({ title: "Ошибка", description: "Не удалось удалить скидку", variant: "destructive" })
      }
    }
  }

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 overflow-x-hidden px-4 py-4 space-y-4 sm:px-6 sm:py-6 sm:space-y-6">

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Управление скидками</h1>
          <p className="text-muted-foreground">Создавайте и управляйте скидками для ваших товаров</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Создать скидку
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Создать новую скидку</DialogTitle>
              <DialogDescription>Настройте параметры новой скидки для ваших товаров</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="discount-name">Название скидки</Label>
                  <Input 
                    id="discount-name" 
                    placeholder="Введите название"
                    value={newDiscountData.name}
                    onChange={(e) => setNewDiscountData(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="discount-code">Промокод</Label>
                  <Input 
                    id="discount-code" 
                    placeholder="PROMO2024"
                    value={newDiscountData.promoCode}
                    onChange={(e) => setNewDiscountData(prev => ({ ...prev, promoCode: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="discount-type">Тип скидки</Label>
                  <Select 
                    value={newDiscountData.discountType}
                    onValueChange={(value) => setNewDiscountData(prev => ({ ...prev, discountType: value as DiscountType }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Выберите тип" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PERCENTAGE">Процентная</SelectItem>
                      <SelectItem value="FIXED_AMOUNT">Фиксированная сумма</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="discount-value">Размер скидки</Label>
                  <Input 
                    id="discount-value" 
                    type="number" 
                    placeholder="25"
                    value={newDiscountData.discountValue || ''}
                    onChange={(e) => setNewDiscountData(prev => ({ ...prev, discountValue: parseFloat(e.target.value) || 0 }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start-date">Дата начала</Label>
                  <Input 
                    id="start-date" 
                    type="date"
                    value={newDiscountData.startDate}
                    onChange={(e) => setNewDiscountData(prev => ({ ...prev, startDate: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end-date">Дата окончания</Label>
                  <Input 
                    id="end-date" 
                    type="date"
                    value={newDiscountData.endDate}
                    onChange={(e) => setNewDiscountData(prev => ({ ...prev, endDate: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="usage-limit">Лимит использований</Label>
                <Input 
                  id="usage-limit" 
                  type="number" 
                  placeholder="100 (оставьте пустым для безлимитного)"
                  value={newDiscountData.usageLimit || ''}
                  onChange={(e) => setNewDiscountData(prev => ({ ...prev, usageLimit: parseInt(e.target.value) || undefined }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Описание</Label>
                <Textarea 
                  id="description" 
                  placeholder="Описание скидки..."
                  value={newDiscountData.description}
                  onChange={(e) => setNewDiscountData(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch 
                  id="active"
                  checked={newDiscountData.isActive}
                  onCheckedChange={(checked) => setNewDiscountData(prev => ({ ...prev, isActive: checked }))}
                />
                <Label htmlFor="active">Активировать скидку сразу</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Отмена
              </Button>
              <Button onClick={handleCreateDiscount} disabled={mutationLoading}>
                {mutationLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Создать скидку
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="active" className="space-y-4">
        <TabsList>
          <TabsTrigger value="active">Активные скидки ({activeDiscounts.length})</TabsTrigger>
          <TabsTrigger value="scheduled">Запланированные ({scheduledDiscounts.length})</TabsTrigger>
          <TabsTrigger value="expired">Завершенные ({expiredDiscounts.length})</TabsTrigger>
        </TabsList>

        {/* Индикатор использования mock data */}
        {useMockData && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 flex items-center justify-between">
            <span className="text-yellow-800 text-sm">⚠️ API недоступен. Отображаются демо-данные.</span>
            <Button variant="outline" size="sm" onClick={() => refetchDiscounts()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Повторить
            </Button>
          </div>
        )}

        <TabsContent value="active" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Активные скидки</CardTitle>
                <Percent className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{activeDiscounts.length}</div>
                <p className="text-xs text-muted-foreground">Действующие промокоды</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Использований</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{discounts.reduce((sum, d) => sum + (d.usageCount || 0), 0)}</div>
                <p className="text-xs text-muted-foreground">Всего применений</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Экономия клиентов</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(discounts.reduce((sum, d) => {
                    if (d.discountType === 'FIXED_AMOUNT') {
                      return sum + (d.discountValue * (d.usageCount || 0))
                    }
                    // Rough estimate for percentage discounts
                    return sum + ((d.discountValue / 100) * 2000 * (d.usageCount || 0))
                  }, 0))}
                </div>
                <p className="text-xs text-muted-foreground">Общая сумма скидок</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Список скидок</CardTitle>
              <CardDescription>Управляйте всеми скидками и промокодами</CardDescription>
            </CardHeader>
            <CardContent>
              {discountsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  <span className="ml-2 text-muted-foreground">Загрузка скидок...</span>
                </div>
              ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Название</TableHead>
                    <TableHead>Промокод</TableHead>
                    <TableHead>Тип</TableHead>
                    <TableHead>Размер</TableHead>
                    <TableHead>Период</TableHead>
                    <TableHead>Использовано</TableHead>
                    <TableHead>Статус</TableHead>
                    <TableHead>Действия</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeDiscounts.map((discount) => (
                    <TableRow key={discount.id}>
                      <TableCell className="font-medium">{discount.name}</TableCell>
                      <TableCell>
                        <code className="bg-muted px-2 py-1 rounded text-sm">{discount.promoCode}</code>
                      </TableCell>
                      <TableCell>{TYPE_LABELS[discount.discountType] || discount.discountType}</TableCell>
                      <TableCell>
                        {discount.discountType === "PERCENTAGE" ? `${discount.discountValue}%` : formatCurrency(discount.discountValue)}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{new Date(discount.startDate).toLocaleDateString("ru-RU")}</div>
                          <div className="text-muted-foreground">
                            {new Date(discount.endDate).toLocaleDateString("ru-RU")}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{discount.usageCount || 0}</div>
                          {discount.usageLimit && <div className="text-muted-foreground">из {discount.usageLimit}</div>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={discount.status === "ACTIVE" ? "default" : "secondary"}>
                          {STATUS_LABELS[discount.status] || discount.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEditDiscount(discount)} title="Редактировать">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleToggleStatus(discount)} title={discount.status === 'ACTIVE' ? 'Деактивировать' : 'Активировать'}>
                            {discount.status === 'ACTIVE' ? '⏸' : '▶'}
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteDiscount(discount)} title="Удалить">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="scheduled">
          <Card>
            <CardHeader>
              <CardTitle>Запланированные скидки</CardTitle>
              <CardDescription>Скидки, которые начнут действовать в будущем</CardDescription>
            </CardHeader>
            <CardContent>
              {scheduledDiscounts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">Нет запланированных скидок</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Название</TableHead>
                      <TableHead>Промокод</TableHead>
                      <TableHead>Тип</TableHead>
                      <TableHead>Размер</TableHead>
                      <TableHead>Дата начала</TableHead>
                      <TableHead>Статус</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {scheduledDiscounts.map((discount) => (
                      <TableRow key={discount.id}>
                        <TableCell className="font-medium">{discount.name}</TableCell>
                        <TableCell><code className="bg-muted px-2 py-1 rounded text-sm">{discount.promoCode}</code></TableCell>
                        <TableCell>{TYPE_LABELS[discount.discountType] || discount.discountType}</TableCell>
                        <TableCell>{discount.discountType === "PERCENTAGE" ? `${discount.discountValue}%` : formatCurrency(discount.discountValue)}</TableCell>
                        <TableCell>{new Date(discount.startDate).toLocaleDateString("ru-RU")}</TableCell>
                        <TableCell><Badge variant="secondary">{STATUS_LABELS[discount.status] || discount.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expired">
          <Card>
            <CardHeader>
              <CardTitle>Завершенные скидки</CardTitle>
              <CardDescription>Архив завершенных и истекших скидок</CardDescription>
            </CardHeader>
            <CardContent>
              {expiredDiscounts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">Нет завершенных скидок</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Название</TableHead>
                      <TableHead>Промокод</TableHead>
                      <TableHead>Использований</TableHead>
                      <TableHead>Дата окончания</TableHead>
                      <TableHead>Статус</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {expiredDiscounts.map((discount) => (
                      <TableRow key={discount.id}>
                        <TableCell className="font-medium">{discount.name}</TableCell>
                        <TableCell><code className="bg-muted px-2 py-1 rounded text-sm">{discount.promoCode}</code></TableCell>
                        <TableCell>{discount.usageCount || 0}</TableCell>
                        <TableCell>{new Date(discount.endDate).toLocaleDateString("ru-RU")}</TableCell>
                        <TableCell><Badge variant="secondary">{STATUS_LABELS[discount.status] || discount.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

          </main>
        </div>
      </div>

      {/* Edit Discount Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
        setIsEditDialogOpen(open)
        if (!open) setSelectedDiscount(null)
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Редактировать скидку</DialogTitle>
            <DialogDescription>Измените параметры скидки. Промокод нельзя изменить.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Название скидки</Label>
                <Input 
                  value={editDiscountData.name}
                  onChange={(e) => setEditDiscountData(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Промокод</Label>
                <Input value={selectedDiscount?.promoCode || ""} disabled />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Тип скидки</Label>
                <Select 
                  value={editDiscountData.discountType}
                  onValueChange={(value) => setEditDiscountData(prev => ({ ...prev, discountType: value as DiscountType }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">Процентная</SelectItem>
                    <SelectItem value="FIXED_AMOUNT">Фиксированная сумма</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Размер скидки</Label>
                <Input 
                  type="number" 
                  value={editDiscountData.discountValue || ''}
                  onChange={(e) => setEditDiscountData(prev => ({ ...prev, discountValue: parseFloat(e.target.value) || 0 }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Дата начала</Label>
                <Input 
                  type="date"
                  value={editDiscountData.startDate}
                  onChange={(e) => setEditDiscountData(prev => ({ ...prev, startDate: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Дата окончания</Label>
                <Input 
                  type="date"
                  value={editDiscountData.endDate}
                  onChange={(e) => setEditDiscountData(prev => ({ ...prev, endDate: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Лимит использований</Label>
              <Input 
                type="number" 
                placeholder="Без лимита"
                value={editDiscountData.usageLimit || ''}
                onChange={(e) => setEditDiscountData(prev => ({ ...prev, usageLimit: parseInt(e.target.value) || undefined }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Описание</Label>
              <Textarea 
                value={editDiscountData.description}
                onChange={(e) => setEditDiscountData(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>Отмена</Button>
            <Button onClick={handleUpdateDiscount} disabled={mutationLoading}>
              {mutationLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Сохранить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  )
}
