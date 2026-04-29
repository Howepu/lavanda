"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Receipt,
  CreditCard,
  Banknote,
  Calculator,
  Search,
  Loader2,
  RefreshCw,
} from "lucide-react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { useBouquetTemplates } from "@/hooks/use-bouquets"
import { useProducts } from "@/hooks/use-inventory"
import { useCurrentShift, useOrderMutations, useShiftMutations } from "@/hooks/use-orders"
import { useToast } from "@/hooks/use-toast"
import { getXReport } from "@/lib/api/orders"
import { CreateOrderItemRequest, CreateOrderRequest } from "@/lib/api/types"

type PaymentMethod = "CASH" | "CARD"
type CatalogSource = "BOUQUET_TEMPLATE" | "INVENTORY_PRODUCT"

interface CatalogItem {
  id: string
  sourceId: number
  sourceType: CatalogSource
  name: string
  price: number
  category: string
  unit: string
  sku?: string
  isBouquet: boolean
  stock?: number
}

interface CartItem extends CatalogItem {
  quantity: number
}

const DEFAULT_CUSTOMER_NAME = "Розничный покупатель"
const DEFAULT_PAYMENT_METHOD: PaymentMethod = "CASH"

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    minimumFractionDigits: 0,
  }).format(amount)

const sanitizePhone = (phone: string) => phone.replace(/[\s\-\(\)]/g, "").trim()

const getShiftOpenState = (shift?: { isOpen?: boolean; open?: boolean } | null) =>
  shift?.isOpen ?? shift?.open ?? false

export default function POSPage() {
  const { toast } = useToast()
  const { data: templatesPage, loading: templatesLoading, error: templatesError, refetch: refetchTemplates } = useBouquetTemplates({ size: 200 })
  const { data: inventoryProducts, loading: productsLoading, error: productsError, refetch: refetchProducts } = useProducts()
  const { data: currentShift, loading: shiftLoading, error: shiftError, refetch: refetchShift } = useCurrentShift()
  const { createOrder, loading: orderLoading } = useOrderMutations()
  const { loading: shiftMutationLoading, openShift: openShiftAction, closeShift: closeShiftAction } = useShiftMutations(() => {
    void refetchShift()
  })

  const [cart, setCart] = useState<CartItem[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("Все")
  const [customerName, setCustomerName] = useState(DEFAULT_CUSTOMER_NAME)
  const [customerPhone, setCustomerPhone] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(DEFAULT_PAYMENT_METHOD)
  const [reportLoading, setReportLoading] = useState(false)

  const catalogLoading = templatesLoading || productsLoading
  const catalogError = templatesError || productsError
  const isShiftOpen = getShiftOpenState(currentShift)

  const refetchCatalog = () => {
    refetchTemplates()
    refetchProducts()
  }

  const bouquetProducts: CatalogItem[] = (templatesPage?.content ?? [])
    .filter((template) => template.isActive)
    .map((template) => ({
      id: `b_${template.id}`,
      sourceId: template.id,
      sourceType: "BOUQUET_TEMPLATE",
      name: template.name,
      price: template.recommendedPrice ?? template.basePrice,
      category: template.categoryName ?? "Букеты",
      unit: "шт.",
      sku: template.articleNumber,
      isBouquet: true,
      stock: undefined,
    }))

  const inventoryCatalog: CatalogItem[] = (inventoryProducts ?? [])
    .filter((product) => {
      const visibleStatuses = ["AVAILABLE", "LOW_STOCK", "CRITICAL"]
      const isVisibleStatus = !product.status || visibleStatuses.includes(product.status)
      return isVisibleStatus && product.quantity > 0
    })
    .map((product) => ({
      id: `p_${product.id}`,
      sourceId: product.id,
      sourceType: "INVENTORY_PRODUCT",
      name: product.name,
      price: product.price || 0,
      category: product.categoryName ?? "Товары",
      unit: product.unit || "шт.",
      sku: product.articleNumber,
      isBouquet: false,
      stock: product.quantity,
    }))

  const products: CatalogItem[] = [...bouquetProducts, ...inventoryCatalog]
  const categories = ["Все", ...Array.from(new Set(products.map((product) => product.category)))]

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "Все" || product.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const visibleBouquetProducts = filteredProducts.filter((product) => product.isBouquet)
  const visibleInventoryProducts = filteredProducts.filter((product) => !product.isBouquet)

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0)
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)

  const addToCart = (product: CatalogItem) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id)
      if (existing) {
        return prev.map((item) => (item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item))
      }

      return [...prev, { ...product, quantity: 1 }]
    })
  }

  const updateQuantity = (id: string, change: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) {
            return item
          }

          const quantity = item.quantity + change
          return quantity > 0 ? { ...item, quantity } : item
        })
        .filter((item) => item.quantity > 0),
    )
  }

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id))
  }

  const clearCart = () => {
    setCart([])
  }

  const resetSaleForm = () => {
    setCustomerName(DEFAULT_CUSTOMER_NAME)
    setCustomerPhone("")
    setPaymentMethod(DEFAULT_PAYMENT_METHOD)
  }

  const handleCheckout = async () => {
    if (!isShiftOpen) {
      toast({
        title: "Смена закрыта",
        description: "Сначала откройте смену, чтобы пробить чек.",
        variant: "destructive",
      })
      return
    }

    if (cart.length === 0) {
      toast({
        title: "Корзина пуста",
        description: "Добавьте товары перед пробитием чека.",
        variant: "destructive",
      })
      return
    }

    const orderItems: CreateOrderItemRequest[] = cart.map((item) => ({
      productId: item.sourceId,
      productName: item.name,
      productSku: item.sku,
      quantity: item.quantity,
      unit: item.unit,
      unitPrice: item.price,
      notes: item.isBouquet ? "Продажа готового букета" : undefined,
    }))

    const orderRequest: CreateOrderRequest = {
      customerName: customerName.trim() || DEFAULT_CUSTOMER_NAME,
      customerPhone: customerPhone.trim() ? sanitizePhone(customerPhone) : undefined,
      items: orderItems,
      paymentMethod,
    }

    const result = await createOrder(orderRequest)
    if (!result) {
      toast({
        title: "Не удалось создать заказ",
        description: "Проверьте подключение к серверу и повторите попытку.",
        variant: "destructive",
      })
      return
    }

    toast({
      title: "Чек пробит",
      description: `Заказ #${result.orderNumber} создан на сумму ${formatCurrency(result.finalAmount)}`,
    })

    clearCart()
    resetSaleForm()
    void refetchShift()
  }

  const handleOpenShift = async () => {
    const result = await openShiftAction()
    if (!result) {
      toast({
        title: "Не удалось открыть смену",
        description: "Повторите попытку или проверьте доступ к order-service.",
        variant: "destructive",
      })
      return
    }

    toast({
      title: "Смена открыта",
      description: `Кассир: ${result.cashierName || "System"}`,
    })
  }

  const handleCloseShift = async () => {
    const result = await closeShiftAction()
    if (!result) {
      toast({
        title: "Не удалось закрыть смену",
        description: "Нет открытой смены или сервис недоступен.",
        variant: "destructive",
      })
      return
    }

    toast({
      title: "Смена закрыта",
      description: `Оборот: ${formatCurrency(Number(result.totalSales ?? 0))}`,
    })
    void refetchShift()
  }

  const handleXReport = async () => {
    setReportLoading(true)
    try {
      const report = await getXReport()
      if (!getShiftOpenState(report)) {
        toast({
          title: "Смена не открыта",
          description: "X-отчет пустой, пока смена не запущена.",
        })
        return
      }

      toast({
        title: "X-отчет",
        description: `Продажи: ${formatCurrency(Number(report.totalSales ?? 0))}, заказов: ${report.totalOrders ?? 0}`,
      })
    } catch {
      toast({
        title: "Не удалось получить X-отчет",
        description: "Проверьте доступность order-service.",
        variant: "destructive",
      })
    } finally {
      setReportLoading(false)
    }
  }

  const handleZReport = async () => {
    await handleCloseShift()
  }

  const renderProductGrid = (items: CatalogItem[]) => (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {items.map((product) => (
        <Card key={product.id} className="hover:shadow-md transition-shadow cursor-pointer">
          <CardContent className="p-4">
            <div className="space-y-2">
              <div className="flex justify-between items-start gap-3">
                <div className="space-y-1 min-w-0">
                  <h3 className="font-semibold text-sm truncate">{product.name}</h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{product.isBouquet ? "Букет" : "Товар"}</span>
                    <span>·</span>
                    <span>{product.unit}</span>
                    {product.stock !== undefined && <span>· Остаток {product.stock}</span>}
                  </div>
                </div>
                <Badge variant="secondary" className="text-xs shrink-0">
                  {product.category}
                </Badge>
              </div>
              <div className="flex justify-between items-center pt-1 gap-3">
                <span className="font-bold text-primary">{formatCurrency(product.price)}</span>
                <Button size="sm" onClick={() => addToCart(product)}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER", "CASHIER"]}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 overflow-x-hidden px-4 py-4 space-y-4 sm:px-6 sm:py-6 sm:space-y-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                  <Receipt className="h-6 w-6 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Касса</h1>
                  <p className="text-muted-foreground">Кассовое приложение с реальной отправкой заказов</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={refetchCatalog} disabled={catalogLoading}>
                {catalogLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                <span className="ml-2">Обновить</span>
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Search className="h-5 w-5" />
                      Поиск товаров
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Input
                      placeholder="Поиск по названию..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full"
                    />

                    <div className="flex flex-wrap gap-2">
                      {categories.map((category) => (
                        <Button
                          key={category}
                          variant={selectedCategory === category ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedCategory(category)}
                        >
                          {category}
                        </Button>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {catalogLoading && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-muted-foreground">Загрузка товаров...</span>
                  </div>
                )}

                {catalogError && (
                  <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <p className="text-destructive text-sm">Не удалось загрузить часть товаров из сервисов</p>
                    <Button variant="outline" size="sm" onClick={refetchCatalog}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Повторить
                    </Button>
                  </div>
                )}

                {!catalogLoading && !catalogError && filteredProducts.length === 0 && (
                  <div className="flex items-center justify-center py-12">
                    <p className="text-muted-foreground text-sm">Товары не найдены</p>
                  </div>
                )}

                <div className="space-y-8">
                  {visibleInventoryProducts.length > 0 && (
                    <section className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-lg font-semibold">Товары склада</h2>
                          <p className="text-sm text-muted-foreground">Упаковка, материалы и прочие позиции</p>
                        </div>
                        <Badge variant="outline">{visibleInventoryProducts.length}</Badge>
                      </div>
                      {renderProductGrid(visibleInventoryProducts)}
                    </section>
                  )}

                  {visibleBouquetProducts.length > 0 && (
                    <section className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-lg font-semibold">Букеты</h2>
                          <p className="text-sm text-muted-foreground">Готовые композиции и шаблоны</p>
                        </div>
                        <Badge variant="outline">{visibleBouquetProducts.length}</Badge>
                      </div>
                      {renderProductGrid(visibleBouquetProducts)}
                    </section>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShoppingCart className="h-5 w-5" />
                        Корзина
                      </div>
                      <Badge variant="secondary">{itemCount}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Покупатель</label>
                        <Input
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder={DEFAULT_CUSTOMER_NAME}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Телефон</label>
                        <Input
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="+7 (999) 123-45-67"
                        />
                        <p className="text-xs text-muted-foreground">Необязательно для кассовой продажи</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant={paymentMethod === "CASH" ? "default" : "outline"}
                          size="sm"
                          onClick={() => setPaymentMethod("CASH")}
                        >
                          <Banknote className="h-4 w-4 mr-2" />
                          Наличные
                        </Button>
                        <Button
                          variant={paymentMethod === "CARD" ? "default" : "outline"}
                          size="sm"
                          onClick={() => setPaymentMethod("CARD")}
                        >
                          <CreditCard className="h-4 w-4 mr-2" />
                          Карта
                        </Button>
                      </div>
                    </div>

                    <Separator />

                    {cart.length === 0 ? (
                      <p className="text-muted-foreground text-center py-8">Корзина пуста</p>
                    ) : (
                      <>
                        <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                          {cart.map((item) => (
                            <div key={item.id} className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm truncate">{item.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {formatCurrency(item.price)} × {item.quantity}
                                </p>
                              </div>
                              <div className="flex items-center gap-1">
                                <Button size="sm" variant="outline" onClick={() => updateQuantity(item.id, -1)}>
                                  <Minus className="h-3 w-3" />
                                </Button>
                                <span className="w-8 text-center text-sm">{item.quantity}</span>
                                <Button size="sm" variant="outline" onClick={() => updateQuantity(item.id, 1)}>
                                  <Plus className="h-3 w-3" />
                                </Button>
                                <Button size="sm" variant="destructive" onClick={() => removeFromCart(item.id)}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>

                        <Separator />

                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="font-medium">Итого:</span>
                            <span className="font-bold text-lg text-primary">{formatCurrency(total)}</span>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Button className="w-full" onClick={handleCheckout} disabled={cart.length === 0 || orderLoading || !isShiftOpen || shiftLoading}>
                            {orderLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Receipt className="h-4 w-4 mr-2" />}
                            Пробить чек
                          </Button>

                          {!isShiftOpen && !shiftLoading && (
                            <p className="text-xs text-muted-foreground">Для продажи сначала откройте смену.</p>
                          )}

                          <Button variant="destructive" size="sm" className="w-full" onClick={clearCart}>
                            <Trash2 className="h-4 w-4 mr-2" />
                            Очистить
                          </Button>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Calculator className="h-5 w-5" />
                      Смена
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">Статус</p>
                        <p className="font-semibold">{isShiftOpen ? "Открыта" : "Закрыта"}</p>
                      </div>
                      <Badge variant={isShiftOpen ? "default" : "outline"}>{isShiftOpen ? "OPEN" : "CLOSED"}</Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="space-y-1">
                        <p className="text-muted-foreground">Кассир</p>
                        <p className="font-medium">{currentShift?.cashierName ?? "-"}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-muted-foreground">Открыта</p>
                        <p className="font-medium">
                          {currentShift?.openedAt ? new Date(currentShift.openedAt).toLocaleString("ru-RU") : "-"}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-muted-foreground">Выручка</p>
                        <p className="font-medium">{formatCurrency(Number(currentShift?.totalSales ?? 0))}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-muted-foreground">Заказов</p>
                        <p className="font-medium">{currentShift?.totalOrders ?? 0}</p>
                      </div>
                    </div>

                    {shiftError && <p className="text-xs text-destructive">Не удалось загрузить состояние смены.</p>}

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleOpenShift}
                        disabled={shiftLoading || shiftMutationLoading || reportLoading || isShiftOpen}
                      >
                        {shiftMutationLoading && !isShiftOpen ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                        Открыть смену
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCloseShift}
                        disabled={shiftLoading || shiftMutationLoading || reportLoading || !isShiftOpen}
                      >
                        {shiftMutationLoading && isShiftOpen ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                        Закрыть смену
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleXReport}
                        disabled={reportLoading || shiftLoading || shiftMutationLoading}
                      >
                        {reportLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                        X-отчет
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleZReport}
                        disabled={shiftLoading || shiftMutationLoading || reportLoading || !isShiftOpen}
                      >
                        Z-отчет
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}