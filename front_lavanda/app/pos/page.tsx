"use client"

import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
  CheckCircle,
  Clock,
  LogIn,
  LogOut,
  FileText,
  AlertCircle,
} from "lucide-react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { useBouquetTemplates } from "@/hooks/use-bouquets"
import { useOrderMutations } from "@/hooks/use-orders"
import { useToast } from "@/hooks/use-toast"
import { CreateOrderRequest } from "@/lib/api/types"

interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  category: string
}

interface Product {
  id: string
  name: string
  price: number
  category: string
}

interface ShiftInfo {
  isOpen: boolean
  openedAt: string | null
  cashierName: string
  totalSales: number
  totalOrders: number
  cashAmount: number
  cardAmount: number
}

interface ReceiptRecord {
  number: string
  date: string
  items: CartItem[]
  total: number
  paymentMethod: "CASH" | "CARD"
  orderNumber?: string
}

export default function POSPage() {
  const { data: templatesPage, loading, error, refetch } = useBouquetTemplates({ size: 200 })
  const { createOrder, loading: orderLoading } = useOrderMutations()
  const { toast } = useToast()

  const products: Product[] = (templatesPage?.content ?? [])
    .filter((t) => t.isActive)
    .map((t) => ({
      id: String(t.id),
      name: t.name,
      price: Math.round(t.recommendedPrice ?? t.basePrice),
      category: t.categoryName ?? "Без категории",
    }))

  const [cart, setCart] = useState<CartItem[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("Все")
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "CARD">("CASH")
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
  const [isReceiptOpen, setIsReceiptOpen] = useState(false)
  const [lastReceipt, setLastReceipt] = useState<ReceiptRecord | null>(null)
  const [customerName, setCustomerName] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [checkoutLoading, setCheckoutLoading] = useState(false)

  // Shift management (persisted in localStorage)
  const [shift, setShift] = useState<ShiftInfo>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("pos_shift")
      if (saved) {
        try { return JSON.parse(saved) } catch { /* ignore */ }
      }
    }
    return {
      isOpen: false,
      openedAt: null,
      cashierName: "",
      totalSales: 0,
      totalOrders: 0,
      cashAmount: 0,
      cardAmount: 0,
    }
  })

  const [receipts, setReceipts] = useState<ReceiptRecord[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("pos_receipts")
      if (saved) {
        try { return JSON.parse(saved) } catch { /* ignore */ }
      }
    }
    return []
  })

  const [isShiftReportOpen, setIsShiftReportOpen] = useState(false)
  const [shiftReportType, setShiftReportType] = useState<"x" | "z">("x")

  const saveShift = useCallback((newShift: ShiftInfo) => {
    setShift(newShift)
    if (typeof window !== "undefined") {
      localStorage.setItem("pos_shift", JSON.stringify(newShift))
    }
  }, [])

  const saveReceipts = useCallback((newReceipts: ReceiptRecord[]) => {
    setReceipts(newReceipts)
    if (typeof window !== "undefined") {
      localStorage.setItem("pos_receipts", JSON.stringify(newReceipts))
    }
  }, [])

  const categories = ["Все", ...Array.from(new Set(products.map((p) => p.category)))]

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "Все" || product.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const addToCart = (product: Product) => {
    if (!shift.isOpen) {
      toast({ title: "Смена не открыта", description: "Откройте смену для начала работы", variant: "destructive" })
      return
    }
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
          if (item.id === id) {
            const newQuantity = item.quantity + change
            return newQuantity > 0 ? { ...item, quantity: newQuantity } : item
          }
          return item
        })
        .filter((item) => item.quantity > 0),
    )
  }

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id))
  }

  const clearCart = () => setCart([])

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  const handleCheckout = () => {
    if (cart.length === 0) return
    setIsCheckoutOpen(true)
  }

  // Create a real order via order-service
  const processCheckout = async () => {
    if (cart.length === 0) return
    setCheckoutLoading(true)

    try {
      const sanitizedPhone = customerPhone.replace(/[\s\-\(\)]/g, "") || "+70000000000"
      const orderRequest: CreateOrderRequest = {
        customerName: customerName || "Покупатель (касса)",
        customerPhone: sanitizedPhone,
        paymentMethod: paymentMethod === "CASH" ? "CASH" : "CARD",
        items: cart.map((item) => ({
          productId: Number(item.id),
          productName: item.name,
          quantity: item.quantity,
          unit: "шт",
          unitPrice: item.price,
        })),
      }

      const result = await createOrder(orderRequest)

      const receiptRecord: ReceiptRecord = {
        number: result ? `#${result.orderNumber}` : `#К-${Date.now().toString().slice(-6)}`,
        date: new Date().toLocaleString("ru-RU"),
        items: [...cart],
        total,
        paymentMethod,
        orderNumber: result?.orderNumber,
      }

      const updatedShift = {
        ...shift,
        totalSales: shift.totalSales + total,
        totalOrders: shift.totalOrders + 1,
        cashAmount: shift.cashAmount + (paymentMethod === "CASH" ? total : 0),
        cardAmount: shift.cardAmount + (paymentMethod === "CARD" ? total : 0),
      }
      saveShift(updatedShift)

      const updatedReceipts = [...receipts, receiptRecord]
      saveReceipts(updatedReceipts)

      setLastReceipt(receiptRecord)
      setIsCheckoutOpen(false)
      setIsReceiptOpen(true)
      clearCart()
      setCustomerName("")
      setCustomerPhone("")

      toast({
        title: result ? "Заказ оформлен" : "Чек создан (офлайн)",
        description: result
          ? `Чек ${receiptRecord.number}, сумма: ${formatCurrency(total)}`
          : "Заказ не сохранён на сервере, чек зафиксирован локально",
        variant: result ? "default" : "destructive",
      })
    } catch {
      toast({
        title: "Ошибка",
        description: "Не удалось оформить заказ. Попробуйте ещё раз.",
        variant: "destructive",
      })
    } finally {
      setCheckoutLoading(false)
    }
  }

  const openShift = () => {
    const newShift: ShiftInfo = {
      isOpen: true,
      openedAt: new Date().toLocaleString("ru-RU"),
      cashierName: "Кассир",
      totalSales: 0,
      totalOrders: 0,
      cashAmount: 0,
      cardAmount: 0,
    }
    saveShift(newShift)
    saveReceipts([])
    toast({ title: "Смена открыта", description: `Начало: ${newShift.openedAt}` })
  }

  const closeShift = () => {
    setShiftReportType("z")
    setIsShiftReportOpen(true)
  }

  const confirmCloseShift = () => {
    saveShift({
      isOpen: false, openedAt: null, cashierName: "",
      totalSales: 0, totalOrders: 0, cashAmount: 0, cardAmount: 0,
    })
    saveReceipts([])
    clearCart()
    setIsShiftReportOpen(false)
    toast({ title: "Смена закрыта", description: "Z-отчёт сформирован" })
  }

  const showXReport = () => {
    setShiftReportType("x")
    setIsShiftReportOpen(true)
  }

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", minimumFractionDigits: 0 }).format(amount)

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER", "CASHIER"]}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                  <Receipt className="h-6 w-6 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Касса</h1>
                  <p className="text-muted-foreground">
                    {shift.isOpen ? (
                      <span className="text-green-600 flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" /> Смена открыта с {shift.openedAt}
                      </span>
                    ) : (
                      <span className="text-yellow-600 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" /> Смена не открыта
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 items-center">
                {shift.isOpen && (
                  <div className="flex items-center gap-2 mr-4 text-sm text-muted-foreground">
                    <span>Продажи: <strong className="text-foreground">{formatCurrency(shift.totalSales)}</strong></span>
                    <Separator orientation="vertical" className="h-4" />
                    <span>Чеков: <strong className="text-foreground">{shift.totalOrders}</strong></span>
                  </div>
                )}
                <Button variant="outline" size="sm" onClick={refetch} disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  <span className="ml-2">Обновить</span>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Products */}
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

                {loading && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-muted-foreground">Загрузка товаров...</span>
                  </div>
                )}
                {error && (
                  <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <p className="text-destructive text-sm">Не удалось загрузить товары</p>
                    <Button variant="outline" size="sm" onClick={refetch}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Повторить
                    </Button>
                  </div>
                )}
                {!loading && !error && filteredProducts.length === 0 && (
                  <div className="flex items-center justify-center py-12">
                    <p className="text-muted-foreground text-sm">Товары не найдены</p>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredProducts.map((product) => (
                    <Card
                      key={product.id}
                      className="hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => addToCart(product)}
                    >
                      <CardContent className="p-4">
                        <div className="space-y-2">
                          <div className="flex justify-between items-start">
                            <h3 className="font-semibold text-sm">{product.name}</h3>
                            <Badge variant="secondary" className="text-xs">{product.category}</Badge>
                          </div>
                          <div className="flex justify-between items-center pt-1">
                            <span className="font-bold text-primary">{formatCurrency(product.price)}</span>
                            <Button
                              size="sm"
                              onClick={(e) => { e.stopPropagation(); addToCart(product) }}
                              disabled={!shift.isOpen}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Cart & Actions */}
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
                    {cart.length === 0 ? (
                      <p className="text-muted-foreground text-center py-8">
                        {shift.isOpen ? "Корзина пуста" : "Откройте смену для начала работы"}
                      </p>
                    ) : (
                      <>
                        <div className="space-y-3 max-h-64 overflow-y-auto">
                          {cart.map((item) => (
                            <div key={item.id} className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm truncate">{item.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {formatCurrency(item.price)} × {item.quantity} = {formatCurrency(item.price * item.quantity)}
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

                        <div className="flex justify-between items-center">
                          <span className="font-medium">Итого:</span>
                          <span className="font-bold text-xl text-primary">{formatCurrency(total)}</span>
                        </div>

                        {/* Payment method */}
                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Способ оплаты</Label>
                          <div className="grid grid-cols-2 gap-2">
                            <Button
                              variant={paymentMethod === "CASH" ? "default" : "outline"}
                              size="sm"
                              onClick={() => setPaymentMethod("CASH")}
                            >
                              <Banknote className="h-4 w-4 mr-1" />
                              Наличные
                            </Button>
                            <Button
                              variant={paymentMethod === "CARD" ? "default" : "outline"}
                              size="sm"
                              onClick={() => setPaymentMethod("CARD")}
                            >
                              <CreditCard className="h-4 w-4 mr-1" />
                              Карта
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Button
                            className="w-full"
                            onClick={handleCheckout}
                            disabled={cart.length === 0 || orderLoading || !shift.isOpen}
                          >
                            <Receipt className="h-4 w-4 mr-2" />
                            Оформить ({formatCurrency(total)})
                          </Button>
                          <Button variant="destructive" size="sm" className="w-full" onClick={clearCart}>
                            <Trash2 className="h-4 w-4 mr-2" />
                            Очистить корзину
                          </Button>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* Shift Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Calculator className="h-5 w-5" />
                      Управление сменой
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {!shift.isOpen ? (
                      <Button className="w-full" onClick={openShift}>
                        <LogIn className="h-4 w-4 mr-2" />
                        Открыть смену
                      </Button>
                    ) : (
                      <>
                        <Button variant="outline" className="w-full justify-start" size="sm" onClick={showXReport}>
                          <FileText className="h-4 w-4 mr-2" />
                          X-отчет (промежуточный)
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-red-600 hover:text-red-700"
                          size="sm"
                          onClick={closeShift}
                        >
                          <LogOut className="h-4 w-4 mr-2" />
                          Закрыть смену (Z-отчет)
                        </Button>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* Last receipts */}
                {receipts.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-sm">
                        <Clock className="h-4 w-4" />
                        Последние чеки
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {[...receipts].reverse().slice(0, 5).map((r, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between text-sm p-2 bg-muted/30 rounded cursor-pointer hover:bg-muted/60"
                            onClick={() => { setLastReceipt(r); setIsReceiptOpen(true) }}
                          >
                            <div>
                              <span className="font-medium">{r.number}</span>
                              <span className="text-xs text-muted-foreground ml-2">{r.date}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              {r.paymentMethod === "CASH" ? (
                                <Banknote className="h-3 w-3 text-muted-foreground" />
                              ) : (
                                <CreditCard className="h-3 w-3 text-muted-foreground" />
                              )}
                              <span className="font-medium">{formatCurrency(r.total)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* Checkout Dialog */}
      <Dialog open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Оформление продажи</DialogTitle>
            <DialogDescription>
              Итого: {formatCurrency(total)} | Оплата: {paymentMethod === "CASH" ? "Наличные" : "Карта"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Имя покупателя (необязательно)</Label>
              <Input
                placeholder="Покупатель"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Телефон (необязательно)</Label>
              <Input
                placeholder="+7 (999) 123-45-67"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
            <Separator />
            <div className="bg-muted/50 rounded-lg p-3 space-y-1">
              {cart.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>{item.name} × {item.quantity}</span>
                  <span className="font-medium">{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
              <Separator className="my-2" />
              <div className="flex justify-between font-bold">
                <span>ИТОГО:</span>
                <span className="text-primary">{formatCurrency(total)}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCheckoutOpen(false)}>Отмена</Button>
            <Button onClick={processCheckout} disabled={checkoutLoading}>
              {checkoutLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-2" />}
              Пробить чек
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Receipt Dialog */}
      <Dialog open={isReceiptOpen} onOpenChange={setIsReceiptOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-center">Чек {lastReceipt?.number}</DialogTitle>
          </DialogHeader>
          {lastReceipt && (
            <div className="font-mono text-sm space-y-2 p-4 bg-muted/30 rounded-lg">
              <div className="text-center text-xs text-muted-foreground">ООО «ЛАВАНДА»</div>
              <div className="text-center text-xs text-muted-foreground">{lastReceipt.date}</div>
              <Separator />
              {lastReceipt.items.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span className="flex-1 truncate">{item.name}</span>
                  <span className="ml-2 whitespace-nowrap">{item.quantity}×{formatCurrency(item.price)}</span>
                </div>
              ))}
              <Separator />
              <div className="flex justify-between font-bold">
                <span>ИТОГО:</span>
                <span>{formatCurrency(lastReceipt.total)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Оплата:</span>
                <span>{lastReceipt.paymentMethod === "CASH" ? "Наличные" : "Банковская карта"}</span>
              </div>
              {lastReceipt.orderNumber && (
                <div className="text-center text-xs text-muted-foreground mt-2">Заказ: {lastReceipt.orderNumber}</div>
              )}
              <div className="text-center text-xs text-muted-foreground mt-2">Спасибо за покупку!</div>
            </div>
          )}
          <DialogFooter>
            <Button className="w-full" onClick={() => setIsReceiptOpen(false)}>Закрыть</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Shift Report Dialog (X/Z) */}
      <Dialog open={isShiftReportOpen} onOpenChange={setIsShiftReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{shiftReportType === "x" ? "X-отчёт (промежуточный)" : "Z-отчёт (закрытие смены)"}</DialogTitle>
            <DialogDescription>
              {shiftReportType === "x"
                ? "Промежуточные итоги текущей смены"
                : "Итоговый отчёт. После закрытия смена будет обнулена."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Смена открыта:</span>
                <span>{shift.openedAt || "—"}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Количество чеков:</span>
                <span className="font-medium">{shift.totalOrders}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Наличные:</span>
                <span className="font-medium">{formatCurrency(shift.cashAmount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Безналичные:</span>
                <span className="font-medium">{formatCurrency(shift.cardAmount)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold">
                <span>Общая выручка:</span>
                <span className="text-primary">{formatCurrency(shift.totalSales)}</span>
              </div>
            </div>

            {receipts.length > 0 && (
              <details className="text-sm">
                <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                  Подробно ({receipts.length} чеков)
                </summary>
                <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
                  {receipts.map((r, idx) => (
                    <div key={idx} className="flex justify-between text-xs p-1.5 bg-muted/30 rounded">
                      <span>{r.number} — {r.date}</span>
                      <span>{formatCurrency(r.total)}</span>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
          <DialogFooter>
            {shiftReportType === "z" ? (
              <>
                <Button variant="outline" onClick={() => setIsShiftReportOpen(false)}>Отмена</Button>
                <Button variant="destructive" onClick={confirmCloseShift}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Закрыть смену
                </Button>
              </>
            ) : (
              <Button onClick={() => setIsShiftReportOpen(false)}>Закрыть</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  )
}
