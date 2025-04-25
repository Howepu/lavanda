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
import { getOrderByNumber, getOrdersByCustomerPhone, getXReport } from "@/lib/api/orders"
import { CreateOrderItemRequest, CreateOrderRequest, OrderDto } from "@/lib/api/types"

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

const formatQuantity = (value: number) => {
  if (Number.isNaN(value)) return "0"
  return Number.isInteger(value) ? String(value) : value.toFixed(2)
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")

const sanitizePhone = (phone: string) => phone.replace(/[\s\-\(\)]/g, "").trim()

const getShiftOpenState = (shift?: { isOpen?: boolean; open?: boolean } | null) =>
  shift?.isOpen ?? shift?.open ?? false

export default function POSPage() {
  const { toast } = useToast()
  const { data: templatesPage, loading: templatesLoading, error: templatesError, refetch: refetchTemplates } = useBouquetTemplates({ size: 200 })
  const { data: inventoryProducts, loading: productsLoading, error: productsError, refetch: refetchProducts } = useProducts()
  const { data: currentShift, loading: shiftLoading, error: shiftError, refetch: refetchShift } = useCurrentShift()
  const { createOrder, returnOrder, loading: orderLoading } = useOrderMutations()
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
  const [lastOrder, setLastOrder] = useState<OrderDto | null>(null)
  const [returnQuery, setReturnQuery] = useState("")
  const [returnMode, setReturnMode] = useState<"ORDER_NUMBER" | "PHONE">("ORDER_NUMBER")
  const [returnResults, setReturnResults] = useState<OrderDto[]>([])
  const [returnLoading, setReturnLoading] = useState(false)
  const [returnActionLoading, setReturnActionLoading] = useState(false)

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

  const getPaymentLabel = (method?: string) => {
    if (!method) return "—"
    if (method.toUpperCase() === "CASH") return "Наличные"
    if (method.toUpperCase() === "CARD") return "Карта"
    return method
  }

  const buildReceiptHtml = (order: OrderDto, kind: "SALE" | "RETURN") => {
    const isReturn = kind === "RETURN"
    const receiptTitle = isReturn ? "Возвратный чек" : "Кассовый чек"
    const totalLabel = isReturn ? "К возврату" : "Итого"
    const paymentMethodLabel = getPaymentLabel(order.paymentMethod)
    const paymentStatus = order.paymentStatus ?? (isReturn ? "REFUNDED" : "PAID")
    const createdAt = order.createdAt ? new Date(order.createdAt).toLocaleString("ru-RU") : "—"
    const totalAmount = Number(order.finalAmount)

    const itemsHtml = (order.items || [])
      .map((item) => {
        const quantity = formatQuantity(Number(item.quantity))
        const unit = item.unitOfMeasure ? ` ${escapeHtml(item.unitOfMeasure)}` : ""
        return `
          <tr>
            <td>${escapeHtml(item.productName)}</td>
            <td class="right">${quantity}${unit}</td>
            <td class="right">${formatCurrency(Number(item.unitPrice))}</td>
            <td class="right">${formatCurrency(Number(item.totalPrice))}</td>
          </tr>
        `
      })
      .join("")

    return `<!doctype html>
<html lang="ru">
  <head>
    <meta charset="utf-8" />
    <title>${receiptTitle}</title>
    <style>
      body { font-family: "Segoe UI", Arial, sans-serif; padding: 16px; color: #111; }
      h1 { font-size: 18px; margin: 0 0 8px; }
      .meta { font-size: 12px; color: #444; margin-bottom: 12px; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; }
      th, td { padding: 6px 0; border-bottom: 1px dashed #ccc; }
      th { text-align: left; font-weight: 600; }
      .right { text-align: right; }
      .total { font-size: 14px; font-weight: 700; margin-top: 12px; }
      .footer { margin-top: 16px; font-size: 11px; color: #666; text-align: center; }
    </style>
  </head>
  <body>
    <h1>${receiptTitle}</h1>
    <div class="meta">
      <div>Заказ: ${escapeHtml(order.orderNumber)}</div>
      <div>Дата: ${escapeHtml(createdAt)}</div>
      <div>Покупатель: ${escapeHtml(order.customerName || "—")}</div>
      <div>Телефон: ${escapeHtml(order.customerPhone || "—")}</div>
      <div>Оплата: ${escapeHtml(paymentMethodLabel)} (${escapeHtml(paymentStatus)})</div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Позиция</th>
          <th class="right">Кол-во</th>
          <th class="right">Цена</th>
          <th class="right">Сумма</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
      </tbody>
    </table>
    <div class="total">${totalLabel}: ${isReturn ? "-" : ""}${formatCurrency(totalAmount)}</div>
    <div class="footer">LAVANDA ERP</div>
  </body>
</html>`
  }

  const printReceipt = (order: OrderDto, kind: "SALE" | "RETURN") => {
    const receiptWindow = window.open("", "_blank", "width=420,height=720")
    if (!receiptWindow) {
      toast({
        title: "Окно печати заблокировано",
        description: "Разрешите всплывающие окна и повторите попытку.",
        variant: "destructive",
      })
      return
    }

    receiptWindow.document.write(buildReceiptHtml(order, kind))
    receiptWindow.document.close()
    receiptWindow.focus()
    receiptWindow.print()
    receiptWindow.close()
  }

  const handleReturnSearch = async () => {
    const query = returnQuery.trim()
    if (!query) {
      toast({
        title: "Введите запрос",
        description: "Укажите номер заказа или телефон клиента.",
        variant: "destructive",
      })
      return
    }

    setReturnLoading(true)
    try {
      if (returnMode === "ORDER_NUMBER") {
        const order = await getOrderByNumber(query)
        setReturnResults(order ? [order] : [])
        if (!order) {
          toast({
            title: "Заказ не найден",
            description: "Проверьте номер и попробуйте снова.",
          })
        }
      } else {
        const orders = await getOrdersByCustomerPhone(sanitizePhone(query))
        setReturnResults(orders ?? [])
        if (!orders || orders.length === 0) {
          toast({
            title: "Заказы не найдены",
            description: "По указанному телефону заказов нет.",
          })
        }
      }
    } catch {
      setReturnResults([])
      toast({
        title: "Не удалось найти заказ",
        description: "Проверьте доступность order-service.",
        variant: "destructive",
      })
    } finally {
      setReturnLoading(false)
    }
  }

  const handleReturnOrder = async (order: OrderDto) => {
    if (!isShiftOpen) {
      toast({
        title: "Смена закрыта",
        description: "Откройте смену для оформления возврата.",
        variant: "destructive",
      })
      return
    }

    if (order.status === "RETURNED" || order.status === "CANCELLED") {
      toast({
        title: "Возврат недоступен",
        description: "Этот заказ уже завершен возвратом или отменой.",
      })
      return
    }

    const reasonInput = window.prompt("Причина возврата (необязательно)")
    const reason = reasonInput?.trim() || undefined

    setReturnActionLoading(true)
    try {
      const updated = await returnOrder(order.id, reason)
      if (!updated) {
        toast({
          title: "Не удалось оформить возврат",
          description: "Проверьте данные заказа и повторите попытку.",
          variant: "destructive",
        })
        return
      }

      setReturnResults((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
      setLastOrder(updated)
      toast({
        title: "Возврат оформлен",
        description: `Заказ #${updated.orderNumber} переведен в статус RETURNED`,
      })
    } finally {
      setReturnActionLoading(false)
    }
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

    setLastOrder(result)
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
                      <Receipt className="h-5 w-5" />
                      Чеки и возвраты
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">Последний чек</p>
                        <Badge variant="outline">{lastOrder?.orderNumber ?? "—"}</Badge>
                      </div>
                      {lastOrder ? (
                        <>
                          <div className="text-xs text-muted-foreground space-y-1">
                            <div>Сумма: {formatCurrency(Number(lastOrder.finalAmount))}</div>
                            <div>Оплата: {getPaymentLabel(lastOrder.paymentMethod)}</div>
                            <div>Статус: {lastOrder.status}</div>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <Button variant="outline" size="sm" onClick={() => printReceipt(lastOrder, "SALE")}>
                              Печать чека
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => printReceipt(lastOrder, "RETURN")}
                              disabled={lastOrder.status !== "RETURNED"}
                            >
                              Возвратный чек
                            </Button>
                          </div>
                        </>
                      ) : (
                        <p className="text-xs text-muted-foreground">Пробейте чек, чтобы распечатать его.</p>
                      )}
                    </div>

                    <Separator />

                    <div className="space-y-3">
                      <p className="text-sm font-medium">Возврат</p>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant={returnMode === "ORDER_NUMBER" ? "default" : "outline"}
                          size="sm"
                          onClick={() => setReturnMode("ORDER_NUMBER")}
                        >
                          По номеру
                        </Button>
                        <Button
                          variant={returnMode === "PHONE" ? "default" : "outline"}
                          size="sm"
                          onClick={() => setReturnMode("PHONE")}
                        >
                          По телефону
                        </Button>
                      </div>
                      <Input
                        value={returnQuery}
                        onChange={(e) => setReturnQuery(e.target.value)}
                        placeholder={returnMode === "ORDER_NUMBER" ? "Номер заказа" : "Телефон клиента"}
                      />
                      <Button variant="outline" size="sm" onClick={handleReturnSearch} disabled={returnLoading}>
                        {returnLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Search className="h-4 w-4 mr-2" />}
                        Найти
                      </Button>

                      {returnResults.length === 0 ? (
                        <p className="text-xs text-muted-foreground">Нет выбранных заказов для возврата.</p>
                      ) : (
                        <div className="space-y-2">
                          {returnResults.map((order) => (
                            <div key={order.id} className="border rounded-lg p-3 space-y-2">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="text-sm font-semibold">#{order.orderNumber}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {order.createdAt ? new Date(order.createdAt).toLocaleString("ru-RU") : "—"}
                                  </p>
                                </div>
                                <Badge variant="outline">{order.status}</Badge>
                              </div>
                              <div className="text-xs text-muted-foreground">Сумма: {formatCurrency(Number(order.finalAmount))}</div>
                              <div className="grid grid-cols-2 gap-2">
                                <Button variant="outline" size="sm" onClick={() => printReceipt(order, "SALE")}>
                                  Чек
                                </Button>
                                {order.status === "RETURNED" ? (
                                  <Button variant="outline" size="sm" onClick={() => printReceipt(order, "RETURN")}>
                                    Возвратный чек
                                  </Button>
                                ) : (
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => handleReturnOrder(order)}
                                    disabled={returnActionLoading}
                                  >
                                    {returnActionLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                                    Возврат
                                  </Button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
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