"use client"

import React, { useState } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Search, Plus, Filter, Package, AlertTriangle, TrendingUp, Loader2, RefreshCw, Sparkles, Percent, ChevronDown, ChevronRight, Trash2, Truck, Download } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useProducts, useCategories, useFloristicProducts, useInventorySummary, useInventoryValue, useProductMutations } from "@/hooks/use-inventory"
import { ProductDto, ProductStatus, FreshnessCalendarDto, FloristicProductDto } from "@/lib/api/types"
import { useToast } from "@/hooks/use-toast"
import { recalculateByMaterial } from "@/lib/api/bouquets"
import { getBatchesByFlower, applyBatchDiscount, applyBatchMlDiscount, createBatch, writeOffBatch } from "@/lib/api/inventory"

// Маппинг статусов для отображения
const STATUS_LABELS: Record<ProductStatus, string> = {
  'AVAILABLE': 'В наличии',
  'LOW_STOCK': 'Мало',
  'OUT_OF_STOCK': 'Нет в наличии',
  'CRITICAL': 'Критический',
}

// Fallback mock data when API is not available - СЫРЬЁ для сборки букетов
const MOCK_PRODUCTS: ProductDto[] = [
  {
    id: 1,
    name: "Роза красная Эквадор",
    articleNumber: "FL-001",
    categoryId: 1,
    categoryName: "Цветы",
    quantity: 150,
    price: 120,
    status: "AVAILABLE",
    unit: "шт",
    createdAt: "2024-01-01T00:00:00",
    updatedAt: "2024-01-01T00:00:00",
  },
  {
    id: 2,
    name: "Эустома белая",
    articleNumber: "FL-002",
    categoryId: 1,
    categoryName: "Цветы",
    quantity: 45,
    price: 180,
    status: "AVAILABLE",
    unit: "шт",
    createdAt: "2024-01-01T00:00:00",
    updatedAt: "2024-01-01T00:00:00",
  },
  {
    id: 3,
    name: "Эвкалипт цинерия",
    articleNumber: "GR-001",
    categoryId: 2,
    categoryName: "Зелень",
    quantity: 80,
    price: 95,
    status: "AVAILABLE",
    unit: "ветка",
    createdAt: "2024-01-01T00:00:00",
    updatedAt: "2024-01-01T00:00:00",
  },
  {
    id: 4,
    name: "Упаковка крафт",
    articleNumber: "PK-001",
    categoryId: 3,
    categoryName: "Упаковка",
    quantity: 5,
    price: 85,
    status: "LOW_STOCK",
    unit: "лист",
    createdAt: "2024-01-01T00:00:00",
    updatedAt: "2024-01-01T00:00:00",
  },
  {
    id: 5,
    name: "Лента атласная белая",
    articleNumber: "RB-001",
    categoryId: 4,
    categoryName: "Ленты",
    quantity: 200,
    price: 25,
    status: "AVAILABLE",
    unit: "м",
    createdAt: "2024-01-01T00:00:00",
    updatedAt: "2024-01-01T00:00:00",
  },
  {
    id: 6,
    name: "Оазис флористический",
    articleNumber: "AC-001",
    categoryId: 5,
    categoryName: "Аксессуары",
    quantity: 0,
    price: 150,
    status: "OUT_OF_STOCK",
    unit: "шт",
    createdAt: "2024-01-01T00:00:00",
    updatedAt: "2024-01-01T00:00:00",
  },
]

const MOCK_FLORISTIC_PRODUCTS: FloristicProductDto[] = [
  {
    ...MOCK_PRODUCTS[0],
    season: "ALL_SEASON",
    color: "Красный",
    stemLength: 70,
    shelfLifeDays: 7,
    careInstructions: "Хранить в прохладе, менять воду каждые 12 часов.",
    minStock: 180,
    minQuantity: 180,
  },
  {
    ...MOCK_PRODUCTS[1],
    season: "SPRING",
    color: "Белый",
    stemLength: 60,
    shelfLifeDays: 6,
    careInstructions: "Обрезать стебли под углом и не хранить рядом с фруктами.",
    minStock: 60,
    minQuantity: 60,
  },
  {
    ...MOCK_PRODUCTS[2],
    season: "ALL_SEASON",
    color: "Зелёный",
    stemLength: 50,
    shelfLifeDays: 10,
    careInstructions: "Не пересушивать, хранить отдельно от этилена.",
    minStock: 100,
    minQuantity: 100,
  },
]

type RestockPriority = "critical" | "high" | "medium"

interface RestockPlanItem {
  id: number
  name: string
  articleNumber: string
  categoryName: string
  quantity: number
  minStock: number
  suggestedQuantity: number
  safetyBuffer: number
  estimatedCost: number
  priority: RestockPriority
}

export default function InventoryPage() {
  const [isAddProductOpen, setIsAddProductOpen] = useState(false)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<ProductDto | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [filterCategory, setFilterCategory] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterPriceFrom, setFilterPriceFrom] = useState("")
  const [filterPriceTo, setFilterPriceTo] = useState("")
  
  // Form state for new product
  const [newProductData, setNewProductData] = useState({
    name: "",
    articleNumber: "",
    categoryId: 0,
    price: 0,
    quantity: 0,
    description: "",
  })

  const { toast } = useToast()
  const { data: products, loading: productsLoading, error: productsError, refetch: refetchProducts } = useProducts()
  const { data: categories } = useCategories()
  const { data: floristicProducts, loading: floristicLoading, error: floristicError, refetch: refetchFloristicProducts } = useFloristicProducts()
  const { data: inventorySummary } = useInventorySummary()
  const { data: inventoryValue } = useInventoryValue()
  const { createProduct, updateProduct, deleteProduct, setDiscount, loading: mutationLoading } = useProductMutations()
  const [discountDialogProduct, setDiscountDialogProduct] = useState<ProductDto | null>(null)
  const [discountValue, setDiscountValue] = useState<number>(0)
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set())
  const [batchesMap, setBatchesMap] = useState<Record<number, FreshnessCalendarDto[]>>({})
  const [batchesLoading, setBatchesLoading] = useState<Set<number>>(new Set())
  const [addBatchProduct, setAddBatchProduct] = useState<ProductDto | null>(null)
  const [newBatch, setNewBatch] = useState({ quantity: 1, deliveryDate: '', expiryDate: '' })
  const [addBatchLoading, setAddBatchLoading] = useState(false)
  const [batchDiscountTarget, setBatchDiscountTarget] = useState<FreshnessCalendarDto | null>(null)
  const [batchDiscountValue, setBatchDiscountValue] = useState<number>(0)
  const [batchDiscountProductPrice, setBatchDiscountProductPrice] = useState<number>(0)

  // Mock fallback only when explicitly enabled (for local demos/offline mode)
  const allowMockFallback = process.env.NEXT_PUBLIC_ENABLE_DEMO_DATA === "true"
  const useMockData = allowMockFallback && !!productsError
  const productList = useMockData ? MOCK_PRODUCTS : products
  const restockPlanLoading = floristicLoading && !floristicError && floristicProducts.length === 0

  const getStatusColor = (status: ProductStatus) => {
    switch (status) {
      case "AVAILABLE":
        return "bg-green-100 text-green-800"
      case "LOW_STOCK":
        return "bg-yellow-100 text-yellow-800"
      case "OUT_OF_STOCK":
        return "bg-red-100 text-red-800"
      case "CRITICAL":
        return "bg-red-200 text-red-900"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const handleAddProduct = () => {
    setIsAddProductOpen(true)
  }

  const handleFilter = () => {
    setIsFilterOpen(true)
  }

  const handleEditProduct = (product: ProductDto) => {
    setSelectedProduct(product)
    setNewProductData({
      name: product.name,
      articleNumber: product.articleNumber || "",
      categoryId: product.categoryId || 0,
      price: product.price || 0,
      quantity: product.quantity || 0,
      description: product.description || "",
    })
    setIsAddProductOpen(true)
  }

  const handleDeleteProduct = async (product: ProductDto) => {
    if (confirm(`Удалить товар "${product.name}"?`)) {
      const success = await deleteProduct(product.id)
      if (success) {
        toast({
          title: "Товар удален",
          description: `"${product.name}" был удален из каталога`,
        })
        refetchProducts()
      } else {
        toast({
          title: "Ошибка",
          description: "Не удалось удалить товар",
          variant: "destructive",
        })
      }
    }
  }

  const handleExport = () => {
    toast({
      title: "Экспорт начат",
      description: "Файл будет готов через несколько минут.",
    })
  }

  const handleRefreshInventory = () => {
    refetchProducts()
    refetchFloristicProducts()
  }

  const isFloral = (product: ProductDto) => product.categoryId === 1 || product.categoryId === 2

  const today = new Date().toISOString().split('T')[0]

  const handleAddBatch = async () => {
    if (!addBatchProduct || !newBatch.deliveryDate || !newBatch.expiryDate) return
    setAddBatchLoading(true)
    try {
      const batchNumber = `BATCH-${addBatchProduct.articleNumber}-${Date.now().toString().slice(-6)}`
      await createBatch({
        flowerId: addBatchProduct.id,
        batchNumber,
        quantity: newBatch.quantity,
        deliveryDate: newBatch.deliveryDate,
        expiryDate: newBatch.expiryDate,
      })
      const batches = await getBatchesByFlower(addBatchProduct.id)
      setBatchesMap(prev => ({ ...prev, [addBatchProduct.id]: batches }))
      setAddBatchProduct(null)
      setNewBatch({ quantity: 1, deliveryDate: '', expiryDate: '' })
      toast({ title: 'Партия добавлена', description: `${addBatchProduct.name}: ${newBatch.quantity} шт` })
    } catch {
      toast({ title: 'Ошибка', description: 'Не удалось добавить партию', variant: 'destructive' })
    } finally {
      setAddBatchLoading(false)
    }
  }

  const toggleRow = async (productId: number) => {
    const next = new Set(expandedRows)
    if (next.has(productId)) {
      next.delete(productId)
      setExpandedRows(next)
      return
    }
    next.add(productId)
    setExpandedRows(next)
    if (!batchesMap[productId]) {
      setBatchesLoading(prev => new Set(prev).add(productId))
      try {
        const batches = await getBatchesByFlower(productId)
        setBatchesMap(prev => ({ ...prev, [productId]: batches }))
      } catch {
        setBatchesMap(prev => ({ ...prev, [productId]: [] }))
      } finally {
        setBatchesLoading(prev => { const s = new Set(prev); s.delete(productId); return s })
      }
    }
  }

  const handleBatchDiscount = async (batch: FreshnessCalendarDto, percentage: number) => {
    await applyBatchDiscount(batch.id!, percentage)
    const batches = await getBatchesByFlower(batch.flowerId!)
    setBatchesMap(prev => ({ ...prev, [batch.flowerId!]: batches }))
    toast({ title: "Скидка применена", description: `Партия ${batch.batchNumber}: ${percentage}%` })
    try {
      const recalculated = await recalculateByMaterial(batch.flowerId!)
      if (recalculated.length > 0) toast({ title: "Букеты пересчитаны", description: `Обновлено ${recalculated.length} букет(ов)` })
    } catch { /* bouquet-service недоступен */ }
  }

  const handleBatchMlDiscount = async (batch: FreshnessCalendarDto) => {
    await applyBatchMlDiscount(batch.id!)
    const batches = await getBatchesByFlower(batch.flowerId!)
    setBatchesMap(prev => ({ ...prev, [batch.flowerId!]: batches }))
    toast({ title: "ML скидка применена", description: `Партия ${batch.batchNumber}` })
    try {
      const recalculated = await recalculateByMaterial(batch.flowerId!)
      if (recalculated.length > 0) toast({ title: "Букеты пересчитаны", description: `Обновлено ${recalculated.length} букет(ов)` })
    } catch { /* bouquet-service недоступен */ }
  }

  const handleSetDiscount = async () => {
    if (!discountDialogProduct) return
    const result = await setDiscount(discountDialogProduct.id, discountValue)
    if (result) {
      toast({
        title: "Скидка установлена",
        description: `${discountDialogProduct.name}: скидка ${discountValue}%`,
      })
      setDiscountDialogProduct(null)
      refetchProducts()
      try {
        const recalculated = await recalculateByMaterial(discountDialogProduct.id)
        if (recalculated.length > 0) {
          toast({
            title: "Букеты пересчитаны",
            description: `Обновлено ${recalculated.length} букет(ов) с этим материалом`,
          })
        }
      } catch { /* bouquet-service может быть недоступен */ }
    } else {
      toast({ title: "Ошибка", description: "Не удалось установить скидку", variant: "destructive" })
    }
  }

  const handleRemoveDiscount = async (product: ProductDto) => {
    const result = await setDiscount(product.id, 0)
    if (result) {
      toast({ title: "Скидка снята", description: `${product.name}: скидка убрана` })
      refetchProducts()
      try {
        const recalculated = await recalculateByMaterial(product.id)
        if (recalculated.length > 0) {
          toast({
            title: "Букеты пересчитаны",
            description: `Обновлено ${recalculated.length} букет(ов)`,
          })
        }
      } catch { /* bouquet-service может быть недоступен */ }
    }
  }

  const handleCreateProduct = async () => {
    const productData = {
      name: newProductData.name,
      articleNumber: newProductData.articleNumber,
      categoryId: newProductData.categoryId,
      categoryName: categories.find(c => c.id === newProductData.categoryId)?.name || "",
      price: newProductData.price,
      quantity: newProductData.quantity,
      description: newProductData.description || undefined,
      status: selectedProduct ? selectedProduct.status : "AVAILABLE" as ProductStatus,
    }

    let result: ProductDto | null
    if (selectedProduct) {
      result = await updateProduct(selectedProduct.id, productData)
    } else {
      result = await createProduct(productData)
    }
    
    if (result) {
      toast({
        title: selectedProduct ? "Товар обновлён" : "Товар добавлен",
        description: `${result.name} успешно ${selectedProduct ? 'обновлён' : 'добавлен'}`,
      })
      setIsAddProductOpen(false)
      setSelectedProduct(null)
      setNewProductData({
        name: "",
        articleNumber: "",
        categoryId: 0,
        price: 0,
        quantity: 0,
        description: "",
      })
      refetchProducts()
    } else {
      toast({
        title: "Ошибка",
        description: `Не удалось ${selectedProduct ? 'обновить' : 'добавить'} товар. Проверьте подключение к серверу.`,
        variant: "destructive",
      })
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: 0,
    }).format(amount)
  }

  // Calculate mock statistics
  const mockStats = {
    totalProducts: MOCK_PRODUCTS.length,
    lowStock: MOCK_PRODUCTS.filter(p => p.status === 'LOW_STOCK' || p.status === 'OUT_OF_STOCK').length,
    totalValue: MOCK_PRODUCTS.reduce((sum, p) => sum + (p.price * p.quantity), 0),
  }

  const buildRestockPlan = (source: FloristicProductDto[]): RestockPlanItem[] => source
    .map((product) => {
      const minStock = Number(product.minStock ?? product.minQuantity ?? 0)
      if (minStock <= 0 || product.quantity >= minStock) {
        return null
      }

      const shortage = Math.max(minStock - product.quantity, 0)
      const safetyBuffer = Math.max(1, Math.ceil(minStock * 0.2))
      const suggestedQuantity = shortage + safetyBuffer
      const priority: RestockPriority = product.quantity <= 0 || product.status === "OUT_OF_STOCK"
        ? "critical"
        : shortage >= Math.max(1, Math.ceil(minStock * 0.5))
          ? "high"
          : "medium"

      return {
        id: product.id,
        name: product.name,
        articleNumber: product.articleNumber,
        categoryName: product.categoryName,
        quantity: product.quantity,
        minStock,
        suggestedQuantity,
        safetyBuffer,
        estimatedCost: suggestedQuantity * Number(product.price || 0),
        priority,
      }
    })
    .filter((item): item is RestockPlanItem => item !== null)
    .sort((a, b) => {
      const priorityRank: Record<RestockPriority, number> = { critical: 0, high: 1, medium: 2 }
      return priorityRank[a.priority] - priorityRank[b.priority] || b.estimatedCost - a.estimatedCost
    })

  const actualRestockPlan = floristicError ? [] : buildRestockPlan(floristicProducts)
  const demoRestockPlan = buildRestockPlan(MOCK_FLORISTIC_PRODUCTS)
  const restockPlan = allowMockFallback && floristicError ? demoRestockPlan : actualRestockPlan
  const usingDemoRestockPlan = allowMockFallback && floristicError && demoRestockPlan.length > 0 && !restockPlanLoading

  const restockPlanQuantity = restockPlan.reduce((sum, item) => sum + item.suggestedQuantity, 0)
  const restockPlanBudget = restockPlan.reduce((sum, item) => sum + item.estimatedCost, 0)
  const criticalRestockCount = restockPlan.filter((item) => item.priority === "critical").length

  const handleExportRestockPlan = () => {
    if (restockPlan.length === 0) {
      toast({
        title: "План закупки пуст",
        description: "Сейчас нет позиций, требующих пополнения",
      })
      return
    }

    const header = ["Товар", "Артикул", "Категория", "Остаток", "Минимум", "К заказу", "Запас", "Приоритет", "Оценка, руб."]
    const csvRows = restockPlan.map((item) => [
      item.name,
      item.articleNumber,
      item.categoryName,
      String(item.quantity),
      String(item.minStock),
      String(item.suggestedQuantity),
      String(item.safetyBuffer),
      item.priority,
      String(Math.round(item.estimatedCost)),
    ])

    const escapeCell = (value: string) => `"${value.replace(/"/g, '""')}"`
    const csv = [header, ...csvRows]
      .map((row) => row.map((cell) => escapeCell(cell)).join(";"))
      .join("\r\n")

    const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `plan-zakupki-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)

    toast({
      title: "План закупки выгружен",
      description: "CSV-файл сформирован по текущим остаткам",
    })
  }

  const filteredProducts = productList.filter(product => {
    if (searchQuery &&
      !product.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !product.articleNumber.toLowerCase().includes(searchQuery.toLowerCase())
    ) return false
    if (filterCategory !== "all" && product.categoryName?.toLowerCase() !== filterCategory) return false
    if (filterStatus !== "all") {
      const statusMap: Record<string, string> = { available: "AVAILABLE", low: "LOW_STOCK", critical: "CRITICAL" }
      if (product.status !== statusMap[filterStatus]) return false
    }
    if (filterPriceFrom && product.price < Number(filterPriceFrom)) return false
    if (filterPriceTo && product.price > Number(filterPriceTo)) return false
    return true
  })

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 overflow-x-hidden px-4 py-4 space-y-4 sm:px-6 sm:py-6 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-balance">Сырьё (Склад)</h1>
                <p className="text-muted-foreground">
                  Материалы для сборки букетов: цветы, зелень, упаковка, ленты
                  {useMockData && <span className="text-yellow-600 ml-2">(демо-данные)</span>}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleRefreshInventory}>
                  <RefreshCw className={`w-4 h-4 mr-2 ${productsLoading || floristicLoading ? 'animate-spin' : ''}`} />
                  Обновить
                </Button>
                <Button variant="outline" onClick={handleExport}>
                  Экспорт
                </Button>
                <Button className="bg-primary hover:bg-primary/90" onClick={handleAddProduct}>
                  <Plus className="w-4 h-4 mr-2" />
                  Добавить материал
                </Button>
              </div>
            </div>

            {/* Статистика */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Всего товаров</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {inventorySummary?.totalProducts ?? (useMockData ? mockStats.totalProducts : products.length)}
                  </div>
                  <p className="text-xs text-muted-foreground">Всего позиций</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Критичные остатки</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">
                    {((inventorySummary?.lowStock ?? 0) + (inventorySummary?.outOfStock ?? 0)) || (useMockData ? mockStats.lowStock : 0)}
                  </div>
                  <p className="text-xs text-muted-foreground">Требуют пополнения</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Общая стоимость</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatCurrency(inventoryValue?.totalValue ?? (useMockData ? mockStats.totalValue : 0))}
                  </div>
                  <p className="text-xs text-muted-foreground">Стоимость склада</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Категории</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{categories.length || 24}</div>
                  <p className="text-xs text-muted-foreground">Активных категорий</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2">
                    <Truck className="h-5 w-5 text-primary" />
                    План пополнения запасов
                  </CardTitle>
                  <CardDescription>
                    Расчёт основан на minStock, текущем остатке и запасе 20% для закупки без дефицита.
                  </CardDescription>
                </div>
                <Button variant="outline" onClick={handleExportRestockPlan} className="w-full sm:w-auto" disabled={restockPlan.length === 0}>
                  <Download className="mr-2 h-4 w-4" />
                  Экспорт CSV
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 md:grid-cols-4">
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <div className="text-xs text-muted-foreground">Позиции к заказу</div>
                    <div className="mt-1 text-2xl font-bold">{restockPlan.length}</div>
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <div className="text-xs text-muted-foreground">Критичные позиции</div>
                    <div className="mt-1 text-2xl font-bold text-red-600">{criticalRestockCount}</div>
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <div className="text-xs text-muted-foreground">Всего к закупке</div>
                    <div className="mt-1 text-2xl font-bold">{restockPlanQuantity}</div>
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <div className="text-xs text-muted-foreground">Оценка бюджета</div>
                    <div className="mt-1 text-2xl font-bold">{formatCurrency(restockPlanBudget)}</div>
                  </div>
                </div>

                {usingDemoRestockPlan && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
                    Реальные данные по сырью временно недоступны, поэтому показан демо-план на тестовых значениях.
                  </div>
                )}

                {restockPlanLoading ? (
                  <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Считаем план пополнения...
                  </div>
                ) : restockPlan.length > 0 ? (
                  <div className="space-y-2">
                    {restockPlan.slice(0, 5).map((item) => (
                      <div key={item.id} className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{item.name}</span>
                            <Badge className={item.priority === "critical" ? "bg-red-100 text-red-800" : item.priority === "high" ? "bg-orange-100 text-orange-800" : "bg-yellow-100 text-yellow-800"}>
                              {item.priority === "critical" ? "Критично" : item.priority === "high" ? "Срочно" : "Планово"}
                            </Badge>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {item.articleNumber} · {item.categoryName} · остаток {item.quantity} / минимум {item.minStock}
                          </div>
                        </div>
                        <div className="text-sm sm:text-right">
                          <div className="font-semibold">Заказать {item.suggestedQuantity} {item.priority === "critical" ? "немедленно" : "шт"}</div>
                          <div className="text-muted-foreground">Буфер: {item.safetyBuffer} шт · {formatCurrency(item.estimatedCost)}</div>
                        </div>
                      </div>
                    ))}

                    {restockPlan.length > 5 && (
                      <div className="text-sm text-muted-foreground">
                        Ещё {restockPlan.length - 5} позиций учтены в CSV-экспорте.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                    Все флористические позиции сейчас выше порога minStock, поэтому закупка не требуется.
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Фильтры и поиск */}
            <Card>
              <CardHeader>
                <CardTitle>Каталог товаров</CardTitle>
                <CardDescription>Управление товарами, ценами и остатками</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Поиск по названию или артикулу..." 
                      className="pl-10"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <Button variant="outline" onClick={handleFilter}>
                    <Filter className="w-4 h-4 mr-2" />
                    Фильтры
                  </Button>
                </div>

                {productsError && !useMockData && (
                  <div className="mb-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    Не удалось загрузить реальные данные склада. Проверьте доступность `gateway-service` и `inventory-service`.
                    <div className="mt-1 text-xs opacity-90">Детали: {productsError.message}</div>
                  </div>
                )}

                {!productsLoading && !productsError && !useMockData && productList.length === 0 && (
                  <div className="mb-4 rounded-md border border-amber-300/60 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    API ответил успешно, но список сырья пуст. Проверьте сиды/миграции `inventory-service`.
                  </div>
                )}

                {/* Loading State */}
                {productsLoading && !useMockData && (
                  <div className="flex justify-center items-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <span className="ml-2">Загрузка товаров...</span>
                  </div>
                )}

                {/* Products Table */}
                {(!productsLoading || useMockData) && (
                  <div className="rounded-md border">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px]">
                        <thead>
                          <tr className="border-b bg-muted/50">
                            <th className="h-12 px-4 text-left align-middle font-medium">Товар</th>
                            <th className="h-12 px-4 text-left align-middle font-medium">Артикул</th>
                            <th className="h-12 px-4 text-left align-middle font-medium">Категория</th>
                            <th className="h-12 px-4 text-left align-middle font-medium">Остаток</th>
                            <th className="h-12 px-4 text-left align-middle font-medium">Цена</th>
                            <th className="h-12 px-4 text-left align-middle font-medium">Статус</th>
                            <th className="h-12 px-4 text-left align-middle font-medium">Действия</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredProducts.map((product) => (
                            <React.Fragment key={product.id}>
                            <tr className={`border-b hover:bg-muted/50 ${isFloral(product) ? 'cursor-pointer' : ''}`} onClick={() => isFloral(product) && toggleRow(product.id)}>
                              <td className="p-4 font-medium">
                                <div className="flex items-center gap-1">
                                  {isFloral(product) && (
                                    expandedRows.has(product.id)
                                      ? <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                                      : <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                                  )}
                                  {product.name}
                                </div>
                              </td>
                              <td className="p-4 text-muted-foreground">{product.articleNumber}</td>
                              <td className="p-4">{product.categoryName}</td>
                              <td className="p-4">{product.quantity}</td>
                              <td className="p-4">
                                {isFloral(product) ? (
                                  <span className="text-muted-foreground text-sm">— в партиях</span>
                                ) : (
                                  product.discountPercent && product.discountPercent > 0 ? (
                                    <div>
                                      <span className="line-through text-muted-foreground text-sm">{formatCurrency(product.price)}</span>
                                      <span className="ml-1 font-bold text-green-700">
                                        {formatCurrency(Math.round(product.price * (1 - (product.discountPercent || 0) / 100)))}
                                      </span>
                                    </div>
                                  ) : formatCurrency(product.price)
                                )}
                              </td>
                              <td className="p-4">
                                <Badge className={getStatusColor(product.status)}>
                                  {STATUS_LABELS[product.status]}
                                </Badge>
                              </td>
                              <td className="p-4">
                                <div className="flex gap-2">
                                  <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleEditProduct(product) }}>
                                    Изменить
                                  </Button>
                                  <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleDeleteProduct(product) }}>
                                    Удалить
                                  </Button>
                                </div>
                              </td>
                            </tr>
                            {isFloral(product) && expandedRows.has(product.id) && (
                              <tr key={`batches-${product.id}`} className="bg-muted/30">
                                <td colSpan={8} className="px-6 py-3">
                                  {batchesLoading.has(product.id) ? (
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                                      <Loader2 className="h-4 w-4 animate-spin" /> Загрузка партий...
                                    </div>
                                  ) : !batchesMap[product.id] || batchesMap[product.id].length === 0 ? (
                                    <div className="flex items-center gap-3 py-2">
                                      <p className="text-sm text-muted-foreground">Партий нет</p>
                                      <Button variant="outline" size="sm" className="h-7 text-xs" onClick={e => { e.stopPropagation(); setAddBatchProduct(product); setNewBatch({ quantity: product.quantity || 1, deliveryDate: today, expiryDate: '' }) }}>
                                        <Plus className="h-3 w-3 mr-1" />Добавить партию
                                      </Button>
                                    </div>
                                  ) : (
                                    <div className="overflow-x-auto">
                                    <table className="w-full min-w-[640px] text-sm">
                                      <thead>
                                        <tr className="text-muted-foreground">
                                          <th className="text-left pb-1 pr-4 font-medium">Партия</th>
                                          <th className="text-left pb-1 pr-4 font-medium">Кол-во</th>
                                          <th className="text-left pb-1 pr-4 font-medium">Поступление</th>
                                          <th className="text-left pb-1 pr-4 font-medium">Истекает</th>
                                          <th className="text-left pb-1 pr-4 font-medium">Свежесть</th>
                                          <th className="text-left pb-1 pr-4 font-medium">Цена</th>
                                          <th className="text-left pb-1 pr-4 font-medium">Скидка</th>
                                          <th className="text-left pb-1 font-medium">Действия</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {batchesMap[product.id].map(batch => {
                                          const freshness = batch.freshnessPercentage ?? 0
                                          const freshnessColor = freshness > 70 ? 'text-green-700' : freshness > 40 ? 'text-yellow-700' : 'text-red-700'
                                          const isSold = batch.isSold
                                          return (
                                            <tr key={batch.id} className={`border-t border-muted ${isSold ? 'opacity-50' : ''}`}>
                                              <td className="py-1 pr-4">{batch.batchNumber}</td>
                                              <td className="py-1 pr-4">{batch.quantity} шт</td>
                                              <td className="py-1 pr-4">{batch.deliveryDate}</td>
                                              <td className="py-1 pr-4">{batch.expiryDate}</td>
                                              <td className={`py-1 pr-4 font-medium ${freshnessColor}`}>{freshness}%</td>
                                              <td className="py-1 pr-4">
                                                {(() => {
                                                  const disc = batch.discountPercentage ?? 0
                                                  const price = product.price
                                                  if (disc > 0) return (
                                                    <div>
                                                      <span className="line-through text-muted-foreground text-xs">{formatCurrency(price)}</span>
                                                      <span className="ml-1 font-bold text-green-700 text-xs">{formatCurrency(Math.round(price * (1 - disc / 100)))}</span>
                                                    </div>
                                                  )
                                                  return <span className="text-xs">{formatCurrency(price)}</span>
                                                })()}
                                              </td>
                                              <td className="py-1 pr-4">
                                                {batch.discountPercentage && batch.discountPercentage > 0
                                                  ? <div className="flex items-center gap-1">
                                                      <Badge className="bg-green-100 text-green-800">−{batch.discountPercentage}%</Badge>
                                                      <Button variant="ghost" size="sm" className="h-5 w-5 p-0 text-red-500" title="Снять скидку"
                                                        onClick={e => { e.stopPropagation(); handleBatchDiscount(batch, 0) }}>×</Button>
                                                    </div>
                                                  : <span className="text-muted-foreground text-xs">—</span>}
                                              </td>
                                              <td className="py-1">
                                                {isSold ? (
                                                  <span className="text-xs text-muted-foreground">Продано</span>
                                                ) : batch.freshnessStatus === 'EXPIRED' || freshness === 0 ? (
                                                  <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                                                    <Button variant="outline" size="sm" className="h-6 text-xs px-2 text-red-700 border-red-300 hover:bg-red-100"
                                                      onClick={async () => {
                                                        if (!confirm(`Списать партию ${batch.batchNumber}? Это действие нельзя отменить.`)) return
                                                        try {
                                                          await writeOffBatch(batch.id!, 'Истёк срок годности')
                                                          const batches = await getBatchesByFlower(batch.flowerId!)
                                                          setBatchesMap(prev => ({ ...prev, [batch.flowerId!]: batches }))
                                                          toast({ title: 'Партия списана', description: `${batch.batchNumber} списана` })
                                                        } catch {
                                                          toast({ title: 'Ошибка', description: 'Не удалось списать партию', variant: 'destructive' })
                                                        }
                                                      }}>
                                                      <Trash2 className="h-3 w-3 mr-1" />Списать
                                                    </Button>
                                                  </div>
                                                ) : (
                                                  <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                                                    <Button variant="outline" size="sm" className="h-6 text-xs px-2"
                                                      onClick={() => handleBatchMlDiscount(batch)}>
                                                      <Sparkles className="h-3 w-3 mr-1" />ML
                                                    </Button>
                                                    <Button variant="outline" size="sm" className="h-6 text-xs px-2"
                                                      onClick={() => handleBatchDiscount(batch, batch.recommendedDiscount ?? 0)}>
                                                      Авто ({batch.recommendedDiscount ?? 0}%)
                                                    </Button>
                                                    <Button variant="outline" size="sm" className="h-6 text-xs px-2"
                                                      onClick={() => { setBatchDiscountTarget(batch); setBatchDiscountValue(batch.discountPercentage ?? 0); setBatchDiscountProductPrice(product.price) }}>
                                                      <Percent className="h-3 w-3 mr-1" />Ручная
                                                    </Button>
                                                  </div>
                                                )}
                                              </td>
                                            </tr>
                                          )
                                        })}
                                      </tbody>
                                    </table>
                                    <div className="mt-2" onClick={e => e.stopPropagation()}>
                                      <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground"
                                        onClick={() => { setAddBatchProduct(product); setNewBatch({ quantity: product.quantity || 1, deliveryDate: today, expiryDate: '' }) }}>
                                        <Plus className="h-3 w-3 mr-1" />Добавить партию
                                      </Button>
                                    </div>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                            </React.Fragment>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </main>
        </div>
      </div>

      {/* Модальные окна для добавления товара и фильтров */}
      <Dialog open={isAddProductOpen} onOpenChange={(open) => {
        setIsAddProductOpen(open)
        if (!open) {
          setSelectedProduct(null)
          setNewProductData({ name: "", articleNumber: "", categoryId: 0, price: 0, quantity: 0, description: "" })
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedProduct ? "Редактировать товар" : "Добавить новый товар"}</DialogTitle>
            <DialogDescription>{selectedProduct ? "Измените информацию о товаре" : "Заполните информацию о новом товаре"}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Название товара *</Label>
                <Input 
                  id="name" 
                  placeholder="Введите название"
                  value={newProductData.name}
                  onChange={(e) => setNewProductData(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sku">Артикул *</Label>
                <Input 
                  id="sku" 
                  placeholder="BR-001"
                  value={newProductData.articleNumber}
                  onChange={(e) => setNewProductData(prev => ({ ...prev, articleNumber: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">Категория</Label>
                <Select 
                  value={String(newProductData.categoryId)}
                  onValueChange={(value) => setNewProductData(prev => ({ ...prev, categoryId: Number(value) }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Выберите категорию" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat.id} value={String(cat.id)}>{cat.name}</SelectItem>
                    ))}
                    {categories.length === 0 && (
                      <>
                        <SelectItem value="1">Букеты</SelectItem>
                        <SelectItem value="2">Цветы</SelectItem>
                        <SelectItem value="3">Композиции</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Цена *</Label>
                <Input 
                  id="price" 
                  type="number" 
                  placeholder="2500"
                  value={newProductData.price || ""}
                  onChange={(e) => setNewProductData(prev => ({ ...prev, price: Number(e.target.value) }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="stock">Количество</Label>
                <Input 
                  id="stock" 
                  type="number" 
                  placeholder="25"
                  value={newProductData.quantity || ""}
                  onChange={(e) => setNewProductData(prev => ({ ...prev, quantity: Number(e.target.value) }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Описание</Label>
                <Input 
                  id="description" 
                  placeholder="Описание товара"
                  value={newProductData.description}
                  onChange={(e) => setNewProductData(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddProductOpen(false)}>
              Отмена
            </Button>
            <Button
              onClick={handleCreateProduct}
              disabled={mutationLoading || !newProductData.name || !newProductData.articleNumber || !newProductData.price || !newProductData.categoryId}
            >
              {mutationLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {selectedProduct ? "Сохранить" : "Добавить товар"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isFilterOpen} onOpenChange={setIsFilterOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Фильтры товаров</DialogTitle>
            <DialogDescription>Настройте фильтры для поиска товаров</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Категория</Label>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Все категории" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все категории</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.name.toLowerCase()}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Статус</Label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Все статусы" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все статусы</SelectItem>
                  <SelectItem value="available">В наличии</SelectItem>
                  <SelectItem value="low">Мало</SelectItem>
                  <SelectItem value="critical">Критично</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Цена от</Label>
                <Input type="number" placeholder="0" value={filterPriceFrom} onChange={(e) => setFilterPriceFrom(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Цена до</Label>
                <Input type="number" placeholder="10000" value={filterPriceTo} onChange={(e) => setFilterPriceTo(e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setFilterCategory("all"); setFilterStatus("all"); setFilterPriceFrom(""); setFilterPriceTo(""); setIsFilterOpen(false) }}>
              Сбросить
            </Button>
            <Button onClick={() => setIsFilterOpen(false)}>
              Применить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Batch Manual Discount Dialog */}
      <Dialog open={!!batchDiscountTarget} onOpenChange={(open) => { if (!open) setBatchDiscountTarget(null) }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Ручная скидка на партию</DialogTitle>
            <DialogDescription>{batchDiscountTarget?.batchNumber}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Скидка (%)</Label>
              <Input type="number" min={0} max={100} value={batchDiscountValue}
                onChange={e => setBatchDiscountValue(Number(e.target.value))} />
            </div>
            {batchDiscountValue > 0 && (
              <p className="text-sm text-muted-foreground">
                Цена со скидкой: <span className="font-bold text-green-700">
                  {formatCurrency(Math.round(batchDiscountProductPrice * (1 - batchDiscountValue / 100)))}
                </span>
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBatchDiscountTarget(null)}>Отмена</Button>
            <Button onClick={async () => {
              if (!batchDiscountTarget) return
              await handleBatchDiscount(batchDiscountTarget, batchDiscountValue)
              setBatchDiscountTarget(null)
            }}>Применить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Batch Dialog */}
      <Dialog open={!!addBatchProduct} onOpenChange={(open) => { if (!open) setAddBatchProduct(null) }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Добавить партию</DialogTitle>
            <DialogDescription>{addBatchProduct?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Количество (шт)</Label>
              <Input type="number" min={1} value={newBatch.quantity}
                onChange={e => setNewBatch(prev => ({ ...prev, quantity: Number(e.target.value) }))} />
            </div>
            <div className="space-y-2">
              <Label>Дата поступления</Label>
              <Input type="date" value={newBatch.deliveryDate}
                onChange={e => setNewBatch(prev => ({ ...prev, deliveryDate: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Срок годности</Label>
              <Input type="date" value={newBatch.expiryDate}
                onChange={e => setNewBatch(prev => ({ ...prev, expiryDate: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddBatchProduct(null)}>Отмена</Button>
            <Button onClick={handleAddBatch} disabled={addBatchLoading || !newBatch.deliveryDate || !newBatch.expiryDate}>
              {addBatchLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Добавить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Discount Dialog */}
      <Dialog open={!!discountDialogProduct} onOpenChange={(open) => { if (!open) setDiscountDialogProduct(null) }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Скидка на товар</DialogTitle>
            <DialogDescription>{discountDialogProduct?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Скидка (%)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={discountValue}
                onChange={(e) => setDiscountValue(Number(e.target.value))}
              />
            </div>
            {discountDialogProduct && discountValue > 0 && (
              <div className="text-sm text-muted-foreground">
                Цена: <span className="line-through">{formatCurrency(discountDialogProduct.price)}</span>
                {' → '}
                <span className="font-bold text-green-700">
                  {formatCurrency(Math.round(discountDialogProduct.price * (1 - discountValue / 100)))}
                </span>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDiscountDialogProduct(null)}>Отмена</Button>
            <Button onClick={handleSetDiscount} disabled={mutationLoading}>
              {mutationLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Применить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  )
}
