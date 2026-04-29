"use client"

import { useState } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Search, Plus, Flower, Star, TrendingUp, Loader2, RefreshCw, Package, Eye, Edit, Trash2, X } from "lucide-react"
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
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useBouquetTemplates, useBouquetCategories, useBouquetTemplateMutations } from "@/hooks/use-bouquets"
import { useProducts } from "@/hooks/use-inventory"
import { BouquetTemplateDto, CreateBouquetTemplateRequest, CreateBouquetIngredientRequest, IngredientType, Season, RecalculatedPriceDto } from "@/lib/api/bouquets"
import { useToast } from "@/hooks/use-toast"

// Типы ингредиентов
const INGREDIENT_TYPE_LABELS: Record<IngredientType, string> = {
  'FLOWER': 'Цветок',
  'GREENERY': 'Зелень',
  'PACKAGING': 'Упаковка',
  'RIBBON': 'Лента',
  'ACCESSORY': 'Аксессуар',
  'OTHER': 'Прочее',
}

// Mock сырья для fallback
const MOCK_MATERIALS = [
  { id: 1, name: "Роза красная Эквадор", articleNumber: "FL-001", categoryName: "Цветы", quantity: 150, price: 120, unit: "шт" },
  { id: 2, name: "Эустома белая", articleNumber: "FL-002", categoryName: "Цветы", quantity: 45, price: 180, unit: "шт" },
  { id: 3, name: "Эвкалипт цинерия", articleNumber: "GR-001", categoryName: "Зелень", quantity: 80, price: 95, unit: "ветка" },
  { id: 4, name: "Упаковка крафт", articleNumber: "PK-001", categoryName: "Упаковка", quantity: 50, price: 85, unit: "лист" },
  { id: 5, name: "Лента атласная белая", articleNumber: "RB-001", categoryName: "Ленты", quantity: 200, price: 25, unit: "м" },
  { id: 6, name: "Рускус итальянский", articleNumber: "GR-002", categoryName: "Зелень", quantity: 60, price: 75, unit: "ветка" },
  { id: 7, name: "Гипсофила", articleNumber: "FL-003", categoryName: "Цветы", quantity: 30, price: 150, unit: "ветка" },
  { id: 8, name: "Тюльпан красный", articleNumber: "FL-004", categoryName: "Цветы", quantity: 100, price: 90, unit: "шт" },
]

// Mock data for when API is unavailable
const MOCK_BOUQUETS: BouquetTemplateDto[] = [
  {
    id: 1,
    name: "Букет 'Романтика'",
    articleNumber: "BQ-00001",
    description: "Нежный букет из розовых роз и эустомы",
    categoryId: 1,
    categoryName: "Свадебные",
    basePrice: 3500,
    costPrice: 1800,
    markupPercent: 50,
    recommendedPrice: 2700,
    rating: 4.8,
    salesCount: 156,
    assemblyTimeMinutes: 30,
    complexityLevel: 2,
    isActive: true,
    isSeasonal: false,
    createdAt: "2024-01-15T10:00:00",
    updatedAt: "2024-01-15T10:00:00",
    ingredients: [],
  },
  {
    id: 2,
    name: "Композиция 'Весна'",
    articleNumber: "BQ-00002",
    description: "Яркая весенняя композиция с тюльпанами",
    categoryId: 2,
    categoryName: "Праздничные",
    basePrice: 2800,
    costPrice: 1400,
    markupPercent: 50,
    recommendedPrice: 2100,
    rating: 4.5,
    salesCount: 89,
    assemblyTimeMinutes: 25,
    complexityLevel: 1,
    isActive: true,
    isSeasonal: true,
    season: "SPRING",
    createdAt: "2024-01-10T10:00:00",
    updatedAt: "2024-01-10T10:00:00",
    ingredients: [],
  },
  {
    id: 3,
    name: "Букет '101 роза'",
    articleNumber: "BQ-00003",
    description: "Роскошный букет из 101 красной розы",
    categoryId: 1,
    categoryName: "Свадебные",
    basePrice: 15000,
    costPrice: 8000,
    markupPercent: 50,
    recommendedPrice: 12000,
    rating: 5.0,
    salesCount: 45,
    assemblyTimeMinutes: 60,
    complexityLevel: 3,
    isActive: true,
    isSeasonal: false,
    createdAt: "2024-01-05T10:00:00",
    updatedAt: "2024-01-05T10:00:00",
    ingredients: [],
  },
  {
    id: 4,
    name: "Мини-букет 'Подарок'",
    articleNumber: "BQ-00004",
    description: "Компактный букет для небольшого подарка",
    categoryId: 3,
    categoryName: "Повседневные",
    basePrice: 1200,
    costPrice: 600,
    markupPercent: 50,
    recommendedPrice: 900,
    rating: 4.2,
    salesCount: 234,
    assemblyTimeMinutes: 15,
    complexityLevel: 1,
    isActive: true,
    isSeasonal: false,
    createdAt: "2024-01-01T10:00:00",
    updatedAt: "2024-01-01T10:00:00",
    ingredients: [],
  },
]

const SEASON_LABELS: Record<Season, string> = {
  'SPRING': 'Весна',
  'SUMMER': 'Лето',
  'AUTUMN': 'Осень',
  'WINTER': 'Зима',
  'ALL_YEAR': 'Круглый год',
}

export default function ProductsPage() {
  const [isNewProductOpen, setIsNewProductOpen] = useState(false)
  const [isViewOpen, setIsViewOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<BouquetTemplateDto | null>(null)
  const [page, setPage] = useState(0)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [dialogTab, setDialogTab] = useState<"basic" | "ingredients">("ingredients")

  // Form state
  const [newProductData, setNewProductData] = useState<CreateBouquetTemplateRequest>({
    name: "",
    description: "",
    basePrice: 0,
    markupPercent: 50,
    assemblyTimeMinutes: 30,
    complexityLevel: 1,
    ingredients: [],
  })

  // State for adding new ingredient
  const [newIngredient, setNewIngredient] = useState<CreateBouquetIngredientRequest>({
    materialId: 0,
    materialName: "",
    ingredientType: "FLOWER",
    quantity: 1,
    measurementUnit: "шт",
    unitPrice: 0,
  })

  // State for selected material from inventory
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>("")

  const { toast } = useToast()
  const { data: templatesData, loading: templatesLoading, error: templatesError, refetch } = useBouquetTemplates({ page, size: 20 })
  const { data: categories } = useBouquetCategories()
  const { createTemplate, updateTemplate, deleteTemplate, toggleActive, recalculateCost, loading: mutationLoading } = useBouquetTemplateMutations()
  const [recalcResults, setRecalcResults] = useState<Record<number, RecalculatedPriceDto>>({})

  // Загружаем список сырья из inventory
  const { data: materialsData, loading: materialsLoading, error: materialsError } = useProducts()

  // Используем данные API или mock
  const materials = materialsError || materialsData.length === 0 ? MOCK_MATERIALS : materialsData

  // Use API data if available, otherwise fallback to mock
  const products = templatesError ? MOCK_BOUQUETS : (templatesData?.content || MOCK_BOUQUETS)
  const useMockData = !!templatesError || !templatesData

  // Определяем тип ингредиента по категории материала
  const getIngredientTypeByCategory = (categoryName: string): IngredientType => {
    const lowerName = categoryName.toLowerCase()
    if (lowerName.includes('цвет') || lowerName.includes('роз') || lowerName.includes('тюльпан')) return 'FLOWER'
    if (lowerName.includes('зелен') || lowerName.includes('эвкалипт') || lowerName.includes('рускус')) return 'GREENERY'
    if (lowerName.includes('упаков') || lowerName.includes('бумаг') || lowerName.includes('коробк')) return 'PACKAGING'
    if (lowerName.includes('лент')) return 'RIBBON'
    if (lowerName.includes('аксессуар') || lowerName.includes('топпер') || lowerName.includes('открытк')) return 'ACCESSORY'
    return 'OTHER'
  }

  // Обработчик выбора материала из списка
  const handleMaterialSelect = (materialId: string) => {
    setSelectedMaterialId(materialId)
    const material = materials.find(m => m.id === Number(materialId))
    if (material) {
      setNewIngredient(prev => ({
        ...prev,
        materialId: material.id,
        materialName: material.name,
        materialArticle: material.articleNumber,
        ingredientType: getIngredientTypeByCategory(material.categoryName || ''),
        measurementUnit: material.unit || 'шт',
        unitPrice: material.price || 0,
      }))
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: 0,
    }).format(amount)
  }

  const toSafeNumber = (value: unknown): number => {
    if (typeof value === 'number') return Number.isFinite(value) ? value : 0
    if (typeof value === 'string') {
      const parsed = Number(value)
      return Number.isFinite(parsed) ? parsed : 0
    }
    return 0
  }

  const getDisplayCostPrice = (product: BouquetTemplateDto): number => {
    const cost = toSafeNumber(product.costPrice)
    if (cost > 0) return cost

    const ingredientsCost = (product.ingredients || []).reduce((sum, ing) => {
      const total = toSafeNumber(ing.totalPrice)
      if (total > 0) return sum + total
      return sum + toSafeNumber(ing.quantity) * toSafeNumber(ing.unitPrice)
    }, 0)

    return ingredientsCost
  }

  const getDisplayBasePrice = (product: BouquetTemplateDto): number => {
    const basePrice = toSafeNumber(product.basePrice)
    if (basePrice > 0) return basePrice

    const recommended = toSafeNumber(product.recommendedPrice)
    if (recommended > 0) return recommended

    const cost = getDisplayCostPrice(product)
    const markup = toSafeNumber(product.markupPercent)
    if (cost > 0) {
      const effectiveMarkup = markup > 0 ? markup : 50
      return Math.round(cost * (1 + effectiveMarkup / 100))
    }

    return 0
  }

  // Пересчитать basePrice из себестоимости и наценки
  const recalcBasePrice = (ingredients: CreateBouquetIngredientRequest[], markupPercent: number) => {
    const costPrice = ingredients.reduce((sum, ing) => sum + (ing.quantity * (ing.unitPrice || 0)), 0)
    return Math.round(costPrice * (1 + markupPercent / 100))
  }

  // Добавить ингредиент в список
  const handleAddIngredient = () => {
    if (!newIngredient.materialName || newIngredient.quantity <= 0) {
      toast({ title: "Ошибка", description: "Выберите материал и укажите количество", variant: "destructive" })
      return
    }

    const ingredient: CreateBouquetIngredientRequest = {
      ...newIngredient,
      materialId: newIngredient.materialId || Date.now(),
    }

    const updatedIngredients = [...(newProductData.ingredients || []), ingredient]
    setNewProductData(prev => ({
      ...prev,
      ingredients: updatedIngredients,
      basePrice: recalcBasePrice(updatedIngredients, prev.markupPercent || 50),
    }))

    // Сбросить форму ингредиента
    setSelectedMaterialId("")
    setNewIngredient({
      materialId: 0,
      materialName: "",
      ingredientType: "FLOWER",
      quantity: 1,
      measurementUnit: "шт",
      unitPrice: 0,
    })
  }

  // Удалить ингредиент
  const handleRemoveIngredient = (index: number) => {
    const updatedIngredients = newProductData.ingredients?.filter((_, i) => i !== index) || []
    setNewProductData(prev => ({
      ...prev,
      ingredients: updatedIngredients,
      basePrice: recalcBasePrice(updatedIngredients, prev.markupPercent || 50),
    }))
  }

  // Рассчитать себестоимость
  const calculateCostPrice = () => {
    return newProductData.ingredients?.reduce((sum, ing) => sum + (ing.quantity * (ing.unitPrice || 0)), 0) || 0
  }

  const handleCreateProduct = async () => {
    if (!newProductData.name || !newProductData.ingredients?.length) {
      toast({ title: "Ошибка", description: "Укажите название и добавьте ингредиенты", variant: "destructive" })
      return
    }

    const result = await createTemplate(newProductData)
    if (result) {
      toast({ title: "Успешно", description: `Букет "${result.name}" создан` })
      setIsNewProductOpen(false)
      setNewProductData({
        name: "",
        description: "",
        basePrice: 0,
        markupPercent: 50,
        assemblyTimeMinutes: 30,
        complexityLevel: 1,
        ingredients: []
      })
      refetch()
    } else {
      toast({ title: "Ошибка", description: "Не удалось создать букет", variant: "destructive" })
    }
  }

  const handleUpdateProduct = async () => {
    if (!selectedProduct || !newProductData.name || !newProductData.ingredients?.length) {
      toast({ title: "Ошибка", description: "Укажите название и добавьте ингредиенты", variant: "destructive" })
      return
    }

    const result = await updateTemplate(selectedProduct.id, newProductData)
    if (result) {
      toast({ title: "Успешно", description: `Букет "${result.name}" обновлен` })
      setIsEditOpen(false)
      setSelectedProduct(null)
      setNewProductData({
        name: "",
        description: "",
        basePrice: 0,
        markupPercent: 50,
        complexityLevel: 3,
        isSeasonal: false,
        season: "ALL_YEAR",
        assemblyTimeMinutes: 30,
        ingredients: []
      })
      refetch()
    } else {
      toast({ title: "Ошибка", description: "Не удалось обновить букет", variant: "destructive" })
    }
  }

  const handleDeleteProduct = async (id: number) => {
    const success = await deleteTemplate(id)
    if (success) {
      toast({ title: "Удалено", description: "Букет удален" })
      refetch()
    } else {
      toast({ title: "Ошибка", description: "Не удалось удалить букет", variant: "destructive" })
    }
  }

  const handleEdit = (product: BouquetTemplateDto) => {
    setSelectedProduct(product)
    setNewProductData({
      name: product.name,
      description: product.description || "",
      basePrice: Number(product.basePrice || 0),
      markupPercent: Number(product.markupPercent || 50),
      complexityLevel: product.complexityLevel || 3,
      isSeasonal: product.isSeasonal || false,
      season: product.season || "ALL_YEAR",
      assemblyTimeMinutes: product.assemblyTimeMinutes || 30,
      ingredients: product.ingredients?.map(ing => ({
        materialId: ing.materialId,
        materialName: ing.materialName,
        materialArticle: ing.materialArticle,
        ingredientType: ing.ingredientType,
        quantity: ing.quantity,
        measurementUnit: ing.measurementUnit,
        unitPrice: ing.unitPrice,
        isSubstitutable: ing.isSubstitutable,
        notes: ing.notes,
      })) || []
    })
    setDialogTab("ingredients")
    setIsEditOpen(true)
  }

  const handleToggleActive = async (id: number) => {
    const result = await toggleActive(id)
    if (result) {
      toast({ title: "Обновлено", description: `Статус изменен` })
      refetch()
    }
  }

  const handleRecalculateCost = async (id: number, name: string) => {
    const result = await recalculateCost(id)
    if (result) {
      setRecalcResults(prev => ({ ...prev, [id]: result }))
      if (result.discountedIngredientsCount > 0) {
        const savings = result.originalBasePrice - result.newBasePrice
        toast({
          title: `Цена пересчитана: ${result.newBasePrice.toLocaleString()}₽`,
          description: `${name}: было ${result.originalBasePrice.toLocaleString()}₽, экономия ${savings.toLocaleString()}₽ (${result.discountedIngredientsCount} ингр. со скидкой)`,
        })
      } else {
        toast({
          title: "Нет скидок на ингредиенты",
          description: `${name}: цена не изменилась — цветы ещё свежие`,
        })
      }
      refetch()
    } else {
      toast({ title: "Ошибка", description: "Не удалось пересчитать цену", variant: "destructive" })
    }
  }

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          product.articleNumber?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = selectedCategory === "all" || product.categoryId?.toString() === selectedCategory
    return matchesSearch && matchesCategory
  })

  const stats = {
    total: products.length,
    active: products.filter(p => p.isActive).length,
    totalSales: products.reduce((sum, p) => sum + p.salesCount, 0),
    avgRating: products.length > 0 ? (products.reduce((sum, p) => sum + p.rating, 0) / products.length).toFixed(1) : "0",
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
                <h1 className="text-3xl font-bold">Букеты (Товары)</h1>
                <p className="text-muted-foreground">
                  Каталог готовой продукции с рецептурой
                  {useMockData && <span className="text-yellow-600 ml-2">(демо-данные)</span>}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={refetch} disabled={templatesLoading}>
                  <RefreshCw className={`h-4 w-4 mr-2 ${templatesLoading ? 'animate-spin' : ''}`} />
                  Обновить
                </Button>
                  <Button onClick={() => {
                    setDialogTab("ingredients")
                    setIsNewProductOpen(true)
                  }}>
                  <Plus className="h-4 w-4 mr-2" />
                  Добавить букет
                </Button>
              </div>
            </div>

            {/* Statistics Cards */}
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Всего букетов</CardTitle>
                  <Flower className="h-4 w-4 text-purple-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.total}</div>
                  <p className="text-xs text-muted-foreground">В каталоге</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Активные</CardTitle>
                  <Package className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{stats.active}</div>
                  <p className="text-xs text-muted-foreground">Доступны для заказа</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Продажи</CardTitle>
                  <TrendingUp className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.totalSales}</div>
                  <p className="text-xs text-muted-foreground">Всего продано</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Рейтинг</CardTitle>
                  <Star className="h-4 w-4 text-yellow-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.avgRating}</div>
                  <p className="text-xs text-muted-foreground">Средний рейтинг</p>
                </CardContent>
              </Card>
            </div>

            {/* Filters */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Поиск по названию или артикулу..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="w-[200px]">
                      <SelectValue placeholder="Категория" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Все категории</SelectItem>
                      {categories?.map(cat => (
                        <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Products Grid */}
            {templatesLoading && !useMockData ? (
              <div className="flex justify-center items-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2">Загрузка букетов...</span>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredProducts.map((product) => {
                  const displayBasePrice = getDisplayBasePrice(product)
                  const displayCostPrice = getDisplayCostPrice(product)

                  return (
                  <Card key={product.id} className={`hover:shadow-lg transition-shadow ${!product.isActive ? 'opacity-60' : ''}`}>
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">{product.name}</CardTitle>
                          <CardDescription className="text-xs">{product.articleNumber}</CardDescription>
                        </div>
                        <Badge variant={product.isActive ? "default" : "secondary"}>
                          {product.isActive ? "Активен" : "Неактивен"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {product.categoryName && (
                        <Badge variant="outline">{product.categoryName}</Badge>
                      )}
                      {product.isSeasonal && product.season && (
                        <Badge variant="outline" className="ml-1">{SEASON_LABELS[product.season]}</Badge>
                      )}
                      
                      <p className="text-sm text-muted-foreground line-clamp-2">{product.description}</p>
                      
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="text-xl font-bold text-primary">{formatCurrency(displayBasePrice)}</p>
                          {displayCostPrice > 0 && (
                            <p className="text-xs text-muted-foreground">Себ-сть: {formatCurrency(displayCostPrice)}</p>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                            <span className="font-medium">{product.rating.toFixed(1)}</span>
                          </div>
                          <p className="text-xs text-muted-foreground">{product.salesCount} продаж</p>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex-1"
                          onClick={() => { setSelectedProduct(product); setIsViewOpen(true); }}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Детали
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleEdit(product)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleDeleteProduct(product.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>

                    </CardContent>
                  </Card>
                  )
                })}
              </div>
            )}

            {filteredProducts.length === 0 && !templatesLoading && (
              <Card>
                <CardContent className="py-12 text-center">
                  <Flower className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium">Букеты не найдены</h3>
                  <p className="text-muted-foreground">Попробуйте изменить параметры поиска</p>
                </CardContent>
              </Card>
            )}
          </main>
        </div>
      </div>

      {/* New Product Dialog */}
      <Dialog
        open={isNewProductOpen}
        onOpenChange={(open) => {
          setIsNewProductOpen(open)
          if (!open) {
            setDialogTab("ingredients")
          }
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Добавить новый букет</DialogTitle>
            <DialogDescription>Создайте новый шаблон букета с рецептурой</DialogDescription>
          </DialogHeader>

          <Tabs value={dialogTab} onValueChange={(value) => setDialogTab(value as "basic" | "ingredients")} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="basic">Основная информация</TabsTrigger>
              <TabsTrigger value="ingredients">
                Состав и рецептура ({newProductData.ingredients?.length || 0})
              </TabsTrigger>
            </TabsList>

            {/* Вкладка: Основная информация */}
            <TabsContent value="basic" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Название *</Label>
                  <Input
                    id="name"
                    placeholder="Букет 'Романтика'"
                    value={newProductData.name}
                    onChange={(e) => setNewProductData(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="articleNumber">Артикул</Label>
                  <Input
                    id="articleNumber"
                    placeholder="BQ-00001 (авто)"
                    value={newProductData.articleNumber || ""}
                    onChange={(e) => setNewProductData(prev => ({ ...prev, articleNumber: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Описание</Label>
                <Textarea
                  id="description"
                  placeholder="Описание букета..."
                  value={newProductData.description || ""}
                  onChange={(e) => setNewProductData(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="markupPercent">Наценка %</Label>
                  <Input
                    id="markupPercent"
                    type="number"
                    value={newProductData.markupPercent || 50}
                    onChange={(e) => {
                      const markup = Number(e.target.value)
                      setNewProductData(prev => ({
                        ...prev,
                        markupPercent: markup,
                        basePrice: recalcBasePrice(prev.ingredients || [], markup),
                      }))
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="categoryId">Категория</Label>
                  <Select
                    value={newProductData.categoryId?.toString() || ""}
                    onValueChange={(val) => setNewProductData(prev => ({ ...prev, categoryId: Number(val) }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Выберите" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories?.map(cat => (
                        <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {(newProductData.ingredients?.length || 0) > 0 && (
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-3">
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Себестоимость</p>
                      <p className="text-lg font-bold">{formatCurrency(calculateCostPrice())}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Наценка {newProductData.markupPercent || 50}%</p>
                      <p className="text-lg font-bold text-muted-foreground">+ {formatCurrency(Math.round(calculateCostPrice() * (newProductData.markupPercent || 50) / 100))}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Цена продажи</p>
                      <p className="text-lg font-bold text-primary">{formatCurrency(newProductData.basePrice)}</p>
                    </div>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="assemblyTime">Время сборки (мин)</Label>
                  <Input
                    id="assemblyTime"
                    type="number"
                    value={newProductData.assemblyTimeMinutes || 30}
                    onChange={(e) => setNewProductData(prev => ({ ...prev, assemblyTimeMinutes: Number(e.target.value) }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="complexity">Сложность (1-5)</Label>
                  <Input
                    id="complexity"
                    type="number"
                    min={1}
                    max={5}
                    value={newProductData.complexityLevel || 1}
                    onChange={(e) => setNewProductData(prev => ({ ...prev, complexityLevel: Number(e.target.value) }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="imageUrl">URL изображения</Label>
                  <Input
                    id="imageUrl"
                    placeholder="https://..."
                    value={newProductData.imageUrl || ""}
                    onChange={(e) => setNewProductData(prev => ({ ...prev, imageUrl: e.target.value }))}
                  />
                </div>
              </div>
            </TabsContent>

            {/* Вкладка: Состав букета */}
            <TabsContent value="ingredients" className="space-y-4 mt-4">
              {/* Форма добавления ингредиента */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Добавить ингредиент из склада</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Выберите материал *</Label>
                      <Select
                        value={selectedMaterialId}
                        onValueChange={handleMaterialSelect}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={materialsLoading ? "Загрузка..." : "Выберите материал со склада"} />
                        </SelectTrigger>
                        <SelectContent>
                          {materials.map(material => (
                            <SelectItem key={material.id} value={material.id.toString()}>
                              <span className="flex items-center gap-2">
                                <span>{material.name}</span>
                                <span className="text-muted-foreground text-xs">
                                  ({material.quantity} {material.unit} • {formatCurrency(material.price)})
                                </span>
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Тип ингредиента</Label>
                      <Select
                        value={newIngredient.ingredientType}
                        onValueChange={(val) => setNewIngredient(prev => ({ ...prev, ingredientType: val as IngredientType }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(INGREDIENT_TYPE_LABELS).map(([key, label]) => (
                            <SelectItem key={key} value={key}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Информация о выбранном материале */}
                  {newIngredient.materialName && (
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="font-medium">{newIngredient.materialName}</p>
                      <p className="text-sm text-muted-foreground">
                        Цена: {formatCurrency(newIngredient.unitPrice || 0)} за {newIngredient.measurementUnit}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Количество *</Label>
                      <Input
                        type="number"
                        min={1}
                        step={0.5}
                        value={newIngredient.quantity}
                        onChange={(e) => setNewIngredient(prev => ({ ...prev, quantity: Number(e.target.value) }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Итого</Label>
                      <div className="h-10 px-3 py-2 border rounded-md bg-muted/30 flex items-center font-medium">
                        {formatCurrency(newIngredient.quantity * (newIngredient.unitPrice || 0))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>&nbsp;</Label>
                      <Button
                        onClick={handleAddIngredient}
                        className="w-full"
                        disabled={!newIngredient.materialName}
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Добавить
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Список добавленных ингредиентов */}
              {newProductData.ingredients && newProductData.ingredients.length > 0 ? (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex justify-between items-center">
                      <span>Состав букета</span>
                      <span className="text-sm font-normal text-muted-foreground">
                        Себестоимость: {formatCurrency(calculateCostPrice())}
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {newProductData.ingredients.map((ing, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                          <div className="flex items-center gap-3">
                            <Badge variant="outline">{INGREDIENT_TYPE_LABELS[ing.ingredientType]}</Badge>
                            <div>
                              <p className="font-medium">{ing.materialName}</p>
                              <p className="text-sm text-muted-foreground">
                                {ing.quantity} {ing.measurementUnit} × {formatCurrency(ing.unitPrice || 0)} = {formatCurrency(ing.quantity * (ing.unitPrice || 0))}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveIngredient(idx)}
                          >
                            <X className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="py-8 text-center text-muted-foreground">
                    <Flower className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>Добавьте ингредиенты для букета</p>
                    <p className="text-sm">Цветы, зелень, упаковку и аксессуары</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsNewProductOpen(false)}>Отмена</Button>
            <Button onClick={handleCreateProduct} disabled={mutationLoading}>
              {mutationLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
              Создать букет
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Product Dialog */}
      <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedProduct?.name}</DialogTitle>
            <DialogDescription>{selectedProduct?.articleNumber}</DialogDescription>
          </DialogHeader>
          {selectedProduct && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Категория</p>
                  <p className="font-medium">{selectedProduct.categoryName || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Статус</p>
                  <Badge variant={selectedProduct.isActive ? "default" : "secondary"}>
                    {selectedProduct.isActive ? "Активен" : "Неактивен"}
                  </Badge>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Описание</p>
                <p>{selectedProduct.description || "-"}</p>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Цена</p>
                  <p className="text-xl font-bold text-primary">{formatCurrency(selectedProduct.basePrice)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Себестоимость</p>
                  <p className="font-medium">{selectedProduct.costPrice ? formatCurrency(selectedProduct.costPrice) : "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Наценка</p>
                  <p className="font-medium">{selectedProduct.markupPercent}%</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Рейтинг</p>
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                    <span className="font-medium">{selectedProduct.rating.toFixed(1)}</span>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Продажи</p>
                  <p className="font-medium">{selectedProduct.salesCount}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Время сборки</p>
                  <p className="font-medium">{selectedProduct.assemblyTimeMinutes} мин</p>
                </div>
              </div>
              {selectedProduct.ingredients && selectedProduct.ingredients.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Состав (рецептура)</p>
                  <div className="space-y-1">
                    {selectedProduct.ingredients.map((ing, idx) => (
                      <div key={idx} className="flex justify-between text-sm">
                        <span>{ing.materialName}</span>
                        <span>{ing.quantity} {ing.measurementUnit}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewOpen(false)}>Закрыть</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Product Dialog */}
      <Dialog open={isEditOpen} onOpenChange={(open) => {
        setIsEditOpen(open)
        if (!open) {
          setSelectedProduct(null)
          setNewProductData({
            name: "",
            description: "",
            basePrice: 0,
            markupPercent: 50,
            complexityLevel: 3,
            isSeasonal: false,
            season: "ALL_YEAR",
            assemblyTimeMinutes: 30,
            ingredients: []
          })
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Редактировать букет</DialogTitle>
            <DialogDescription>
              Измените параметры и состав букета
            </DialogDescription>
          </DialogHeader>
          
          <Tabs value={dialogTab} onValueChange={(value) => setDialogTab(value as "basic" | "ingredients")}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="basic">Основные параметры</TabsTrigger>
              <TabsTrigger value="ingredients">Состав букета</TabsTrigger>
            </TabsList>
            
            <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Название букета *</Label>
                  <Input
                    id="edit-name"
                    value={newProductData.name}
                    onChange={(e) => setNewProductData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Например: 'Романтический букет'"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-article">Артикул</Label>
                  <Input
                    id="edit-article"
                    value={newProductData.articleNumber || ""}
                    onChange={(e) => setNewProductData(prev => ({ ...prev, articleNumber: e.target.value }))}
                    placeholder="BQ-00001"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-description">Описание</Label>
                <Textarea
                  id="edit-description"
                  value={newProductData.description}
                  onChange={(e) => setNewProductData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Описание букета..."
                  rows={3}
                />
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-price">Базовая цена (₽)</Label>
                  <Input
                    id="edit-price"
                    type="number"
                    value={newProductData.basePrice}
                    onChange={(e) => setNewProductData(prev => ({ ...prev, basePrice: Number(e.target.value) }))}
                    placeholder="1500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-markup">Наценка (%)</Label>
                  <Input
                    id="edit-markup"
                    type="number"
                    value={newProductData.markupPercent}
                    onChange={(e) => setNewProductData(prev => ({ ...prev, markupPercent: Number(e.target.value) }))}
                    placeholder="50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-time">Время сборки (мин)</Label>
                  <Input
                    id="edit-time"
                    type="number"
                    value={newProductData.assemblyTimeMinutes}
                    onChange={(e) => setNewProductData(prev => ({ ...prev, assemblyTimeMinutes: Number(e.target.value) }))}
                    placeholder="30"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-complexity">Сложность</Label>
                  <Select value={newProductData.complexityLevel?.toString()} onValueChange={(value) => setNewProductData(prev => ({ ...prev, complexityLevel: Number(value) }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Выберите сложность" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Простая</SelectItem>
                      <SelectItem value="2">Средняя</SelectItem>
                      <SelectItem value="3">Сложная</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-season">Сезонность</Label>
                  <Select value={newProductData.season} onValueChange={(value) => setNewProductData(prev => ({ ...prev, season: value as Season }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Выберите сезон" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL_YEAR">Круглый год</SelectItem>
                      <SelectItem value="SPRING">Весна</SelectItem>
                      <SelectItem value="SUMMER">Лето</SelectItem>
                      <SelectItem value="AUTUMN">Осень</SelectItem>
                      <SelectItem value="WINTER">Зима</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="ingredients" className="space-y-4">
              <div className="space-y-2">
                <Label>Добавить ингредиент</Label>
                <div className="grid grid-cols-4 gap-2">
                  <Select value={selectedMaterialId} onValueChange={handleMaterialSelect}>
                    <SelectTrigger>
                      <SelectValue placeholder="Выберите материал" />
                    </SelectTrigger>
                    <SelectContent>
                      {materials.map((material) => (
                        <SelectItem key={material.id} value={material.id.toString()}>
                          {material.name} ({material.unit})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    placeholder="Кол-во"
                    value={newIngredient.quantity}
                    onChange={(e) => setNewIngredient(prev => ({ ...prev, quantity: Number(e.target.value) }))}
                  />
                  <Select value={newIngredient.ingredientType} onValueChange={(value) => setNewIngredient(prev => ({ ...prev, ingredientType: value as IngredientType }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(INGREDIENT_TYPE_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={handleAddIngredient}>Добавить</Button>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Состав букета</Label>
                <div className="border rounded-lg p-4 space-y-2 max-h-60 overflow-y-auto">
                  {newProductData.ingredients?.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">Ингредиенты не добавлены</p>
                  ) : (
                    newProductData.ingredients?.map((ingredient, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                        <div className="flex-1">
                          <span className="font-medium">{ingredient.materialName}</span>
                          <span className="text-sm text-muted-foreground ml-2">
                            {ingredient.quantity} {ingredient.measurementUnit} × {formatCurrency(ingredient.unitPrice || 0)}
                          </span>
                          <Badge variant="outline" className="ml-2">
                            {INGREDIENT_TYPE_LABELS[ingredient.ingredientType]}
                          </Badge>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => handleRemoveIngredient(index)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Себестоимость: </span>
                  {formatCurrency(calculateCostPrice())}
                </div>
                <div>
                  <span className="font-medium">Цена продажи: </span>
                  {formatCurrency(newProductData.basePrice)}
                </div>
              </div>
            </TabsContent>
          </Tabs>
          
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>Отмена</Button>
            <Button onClick={handleUpdateProduct} disabled={mutationLoading}>
              {mutationLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Edit className="h-4 w-4 mr-2" />}
              Сохранить изменения
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  )
}

