"use client"

import { useState } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Search, Plus, Filter, Package, AlertTriangle, TrendingUp, Loader2, RefreshCw } from "lucide-react"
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
import { useProducts, useCategories, useInventorySummary, useInventoryValue, useProductMutations } from "@/hooks/use-inventory"
import { ProductDto, ProductStatus } from "@/lib/api/types"
import { useToast } from "@/hooks/use-toast"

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

export default function InventoryPage() {
  const [isAddProductOpen, setIsAddProductOpen] = useState(false)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<ProductDto | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  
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
  const { data: inventorySummary } = useInventorySummary()
  const { data: inventoryValue } = useInventoryValue()
  const { createProduct, updateProduct, deleteProduct, loading: mutationLoading } = useProductMutations()

  // Use API data if available, otherwise fallback to mock data
  const productList = productsError ? MOCK_PRODUCTS : (products.length > 0 ? products : (productsLoading ? [] : MOCK_PRODUCTS))
  const useMockData = !!productsError || (!productsLoading && products.length === 0)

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

  const filteredProducts = productList.filter(product =>
    !searchQuery ||
    product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.articleNumber.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-balance">Сырьё (Склад)</h1>
                <p className="text-muted-foreground">
                  Материалы для сборки букетов: цветы, зелень, упаковка, ленты
                  {useMockData && <span className="text-yellow-600 ml-2">(демо-данные)</span>}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => refetchProducts()}>
                  <RefreshCw className={`w-4 h-4 mr-2 ${productsLoading ? 'animate-spin' : ''}`} />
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
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Всего товаров</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {inventorySummary?.totalProducts || mockStats.totalProducts}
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
                    {(inventorySummary?.lowStock || 0) + (inventorySummary?.outOfStock || 0) || mockStats.lowStock}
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
                    {formatCurrency(inventoryValue?.totalValue || mockStats.totalValue)}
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
                      <table className="w-full">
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
                            <tr key={product.id} className="border-b hover:bg-muted/50">
                              <td className="p-4 font-medium">{product.name}</td>
                              <td className="p-4 text-muted-foreground">{product.articleNumber}</td>
                              <td className="p-4">{product.categoryName}</td>
                              <td className="p-4">{product.quantity}</td>
                              <td className="p-4">{formatCurrency(product.price)}</td>
                              <td className="p-4">
                                <Badge className={getStatusColor(product.status)}>
                                  {STATUS_LABELS[product.status]}
                                </Badge>
                              </td>
                              <td className="p-4">
                                <div className="flex gap-2">
                                  <Button variant="ghost" size="sm" onClick={() => handleEditProduct(product)}>
                                    Изменить
                                  </Button>
                                  <Button variant="ghost" size="sm" onClick={() => handleDeleteProduct(product)}>
                                    Удалить
                                  </Button>
                                </div>
                              </td>
                            </tr>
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
              disabled={mutationLoading || !newProductData.name || !newProductData.articleNumber || !newProductData.price}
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
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Все категории" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все категории</SelectItem>
                  <SelectItem value="bouquets">Букеты</SelectItem>
                  <SelectItem value="flowers">Цветы</SelectItem>
                  <SelectItem value="compositions">Композиции</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Статус</Label>
              <Select>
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
                <Input type="number" placeholder="0" />
              </div>
              <div className="space-y-2">
                <Label>Цена до</Label>
                <Input type="number" placeholder="10000" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsFilterOpen(false)}>
              Сбросить
            </Button>
            <Button
              onClick={() => {
                alert("Фильтры применены!")
                setIsFilterOpen(false)
              }}
            >
              Применить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
