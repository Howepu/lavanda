"use client"

import React, { useMemo, useState } from "react"
import {
  Plus,
  Save,
  FlowerIcon,
  Pencil,
  Trash2,
  RefreshCw,
  Loader2,
  Package,
  X,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Layers3,
  AlertTriangle,
} from "lucide-react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { useBouquetTemplates, useBouquetTemplateMutations } from "@/hooks/use-bouquets"
import { useProductsPaged } from "@/hooks/use-inventory"
import {
  BouquetIngredientDto,
  BouquetTemplateDto,
  CreateBouquetIngredientRequest,
  CreateBouquetTemplateRequest,
  IngredientType,
  Season,
  recalculateBouquetCost,
} from "@/lib/api/bouquets"
import { ProductStatus } from "@/lib/api/types"
import { useToast } from "@/hooks/use-toast"

type MaterialOption = {
  id: number
  name: string
  articleNumber?: string
  categoryName?: string
  quantity: number
  price: number
  costPrice?: number
  status?: ProductStatus
  unit: string
}

type WizardStep = "basic" | "composition" | "pricing"

type CompositionPresetItem = {
  label: string
  keywords: string[]
  ingredientType: IngredientType
  quantity: number
  measurementUnit: string
  isSubstitutable?: boolean
  notes?: string
}

type CompositionPreset = {
  id: string
  title: string
  description: string
  items: CompositionPresetItem[]
}

type CompositionInsight = {
  kind: "warning" | "tip"
  title: string
  description: string
}

const INGREDIENT_TYPE_LABELS: Record<IngredientType, string> = {
  FLOWER: "Цветок",
  GREENERY: "Зелень",
  PACKAGING: "Упаковка",
  RIBBON: "Лента",
  ACCESSORY: "Аксессуар",
  OTHER: "Прочее",
}

const MOCK_MATERIALS: MaterialOption[] = [
  { id: 1, name: "Роза красная Эквадор", articleNumber: "FL-001", categoryName: "Цветы", quantity: 150, price: 120, unit: "шт" },
  { id: 2, name: "Эустома белая", articleNumber: "FL-002", categoryName: "Цветы", quantity: 45, price: 180, unit: "шт" },
  { id: 3, name: "Эвкалипт цинерия", articleNumber: "GR-001", categoryName: "Зелень", quantity: 80, price: 95, unit: "ветка" },
  { id: 4, name: "Упаковка крафт", articleNumber: "PK-001", categoryName: "Упаковка", quantity: 50, price: 85, unit: "лист" },
  { id: 5, name: "Лента атласная белая", articleNumber: "RB-001", categoryName: "Ленты", quantity: 200, price: 25, unit: "м" },
  { id: 6, name: "Гипсофила", articleNumber: "FL-003", categoryName: "Цветы", quantity: 30, price: 150, unit: "ветка" },
  { id: 7, name: "Тюльпан красный", articleNumber: "FL-004", categoryName: "Цветы", quantity: 100, price: 90, unit: "шт" },
]

const COMPOSITION_PRESETS: CompositionPreset[] = [
  {
    id: "romantic-classic",
    title: "Классическая романтика",
    description: "Розы, эвкалипт и аккуратная упаковка для универсального букета.",
    items: [
      { label: "Роза", keywords: ["роза"], ingredientType: "FLOWER", quantity: 7, measurementUnit: "шт", notes: "Основной акцент композиции" },
      { label: "Эвкалипт", keywords: ["эвкалипт", "рускус"], ingredientType: "GREENERY", quantity: 3, measurementUnit: "ветка", isSubstitutable: true },
      { label: "Упаковка", keywords: ["упаков"], ingredientType: "PACKAGING", quantity: 1, measurementUnit: "лист" },
      { label: "Лента", keywords: ["лента"], ingredientType: "RIBBON", quantity: 1, measurementUnit: "м" },
    ],
  },
  {
    id: "spring-breeze",
    title: "Весенний микс",
    description: "Тюльпаны с лёгкой зеленью и минималистичной упаковкой.",
    items: [
      { label: "Тюльпан", keywords: ["тюльпан"], ingredientType: "FLOWER", quantity: 9, measurementUnit: "шт", notes: "Ветвь весеннего акцента" },
      { label: "Эустома", keywords: ["эустома"], ingredientType: "FLOWER", quantity: 3, measurementUnit: "шт", isSubstitutable: true },
      { label: "Эвкалипт", keywords: ["эвкалипт"], ingredientType: "GREENERY", quantity: 2, measurementUnit: "ветка" },
      { label: "Упаковка", keywords: ["упаков"], ingredientType: "PACKAGING", quantity: 1, measurementUnit: "лист" },
    ],
  },
  {
    id: "delicate-cloud",
    title: "Нежное облако",
    description: "Лёгкая композиция из эустомы и гипсофилы для спокойной витрины.",
    items: [
      { label: "Эустома", keywords: ["эустома"], ingredientType: "FLOWER", quantity: 5, measurementUnit: "шт" },
      { label: "Гипсофила", keywords: ["гипсофила"], ingredientType: "FLOWER", quantity: 4, measurementUnit: "ветка", isSubstitutable: true },
      { label: "Эвкалипт", keywords: ["эвкалипт"], ingredientType: "GREENERY", quantity: 2, measurementUnit: "ветка" },
      { label: "Лента", keywords: ["лента"], ingredientType: "RIBBON", quantity: 1, measurementUnit: "м" },
    ],
  },
]

const STEP_META: Record<WizardStep, { title: string; description: string }> = {
  basic: {
    title: "Основные параметры",
    description: "Название, артикул, сложность и сезонность шаблона.",
  },
  composition: {
    title: "Состав и шаблоны",
    description: "Подберите композицию, скопируйте готовый рецепт и добавьте материалы.",
  },
  pricing: {
    title: "Цена и проверки",
    description: "Проверьте себестоимость, наценку и возможные конфликты состава.",
  },
}

const MATERIAL_STATUS_LABELS: Record<ProductStatus, string> = {
  AVAILABLE: "В наличии",
  LOW_STOCK: "Низкий остаток",
  OUT_OF_STOCK: "Нет в наличии",
  CRITICAL: "Критический остаток",
}

const SEASON_LABELS: Record<Season, string> = {
  SPRING: "Весна",
  SUMMER: "Лето",
  AUTUMN: "Осень",
  WINTER: "Зима",
  ALL_YEAR: "Круглый год",
}

const emptyIngredient = (): CreateBouquetIngredientRequest => ({
  materialId: 0,
  materialName: "",
  ingredientType: "FLOWER",
  quantity: 1,
  measurementUnit: "шт",
  unitPrice: 0,
  isSubstitutable: false,
})

const emptyForm = (): CreateBouquetTemplateRequest => ({
  name: "",
  articleNumber: "",
  description: "",
  basePrice: 0,
  markupPercent: 50,
  complexityLevel: 3,
  isSeasonal: false,
  assemblyTimeMinutes: 30,
  season: "ALL_YEAR",
  ingredients: [],
})

const formatCurrency = (value: number) => `${Math.round(value).toLocaleString("ru-RU")} ₽`

const MATERIAL_STATUS_PRIORITY: Record<ProductStatus, number> = {
  AVAILABLE: 0,
  LOW_STOCK: 1,
  CRITICAL: 2,
  OUT_OF_STOCK: 3,
}

const getMaterialSearchText = (material: MaterialOption) => {
  return `${material.name} ${material.articleNumber ?? ""} ${material.categoryName ?? ""}`.toLowerCase()
}

const getMaterialUnitPrice = (material: MaterialOption) => {
  return Number(material.costPrice ?? material.price ?? 0)
}

const findBestMaterialByKeywords = (materials: MaterialOption[], keywords: string[]) => {
  const normalizedKeywords = keywords.map((keyword) => keyword.toLowerCase())
  const matches = materials.filter((material) => {
    const searchText = getMaterialSearchText(material)
    return normalizedKeywords.some((keyword) => searchText.includes(keyword))
  })

  return matches.sort((left, right) => {
    const leftPriority = MATERIAL_STATUS_PRIORITY[left.status ?? "AVAILABLE"]
    const rightPriority = MATERIAL_STATUS_PRIORITY[right.status ?? "AVAILABLE"]
    return leftPriority - rightPriority || right.quantity - left.quantity
  })[0] ?? null
}

const resolvePresetIngredients = (preset: CompositionPreset, materials: MaterialOption[]) => {
  const ingredients: CreateBouquetIngredientRequest[] = []
  const unresolved: string[] = []

  preset.items.forEach((item) => {
    const material = findBestMaterialByKeywords(materials, item.keywords)

    if (!material) {
      unresolved.push(item.label)
      return
    }

    ingredients.push({
      materialId: material.id,
      materialName: material.name,
      materialArticle: material.articleNumber,
      ingredientType: item.ingredientType,
      quantity: item.quantity,
      measurementUnit: item.measurementUnit || material.unit || "шт",
      unitPrice: getMaterialUnitPrice(material),
      isSubstitutable: item.isSubstitutable ?? false,
      notes: item.notes,
    })
  })

  return { ingredients, unresolved }
}

const buildCompositionInsights = (ingredients: CreateBouquetIngredientRequest[], materials: MaterialOption[]): CompositionInsight[] => {
  if (ingredients.length === 0) {
    return [
      {
        kind: "tip",
        title: "Состав пока не выбран",
        description: "Добавьте хотя бы один материал, чтобы увидеть совместимость и расчёт цены.",
      },
    ]
  }

  const insights: CompositionInsight[] = []
  const typeCount = ingredients.reduce((accumulator, ingredient) => {
    accumulator[ingredient.ingredientType] = (accumulator[ingredient.ingredientType] ?? 0) + 1
    return accumulator
  }, {} as Record<IngredientType, number>)

  const duplicateMaterials = ingredients
    .map((ingredient) => ingredient.materialId)
    .filter((materialId, index, array) => array.indexOf(materialId) !== index)
  const uniqueDuplicateMaterials = Array.from(new Set(duplicateMaterials))

  if (uniqueDuplicateMaterials.length > 0) {
    const duplicateNames = ingredients
      .filter((ingredient) => uniqueDuplicateMaterials.includes(ingredient.materialId))
      .map((ingredient) => ingredient.materialName)
      .filter(Boolean)
    insights.push({
      kind: "warning",
      title: "Повторяющиеся позиции",
      description: `Материал${duplicateNames.length > 1 ? "ы" : ""} ${duplicateNames.join(", ")} добавлен${duplicateNames.length > 1 ? "ы" : ""} несколько раз. Лучше объединить количество в одной строке.`,
    })
  }

  const packagingCount = typeCount.PACKAGING ?? 0
  const ribbonCount = typeCount.RIBBON ?? 0
  const flowerCount = typeCount.FLOWER ?? 0
  const greeneryCount = typeCount.GREENERY ?? 0
  const decorativeCount = packagingCount + ribbonCount + (typeCount.ACCESSORY ?? 0)

  if (flowerCount === 0) {
    insights.push({
      kind: "warning",
      title: "Нет основного цветка",
      description: "В составе есть декор, но нет главного цветочного акцента. Для букета это выглядит как незавершённая композиция.",
    })
  }

  if (packagingCount > 1) {
    insights.push({
      kind: "warning",
      title: "Слишком много упаковки",
      description: "В шаблоне несколько упаковочных элементов. Обычно достаточно одного основного материала упаковки.",
    })
  }

  if (ribbonCount > 1) {
    insights.push({
      kind: "warning",
      title: "Слишком много ленты",
      description: "Несколько лент в одной композиции визуально спорят друг с другом. Лучше оставить один акцент.",
    })
  }

  if (decorativeCount > 4) {
    insights.push({
      kind: "tip",
      title: "Много декора",
      description: "Упаковки, лент и аксессуаров уже достаточно. Проверьте, не перегружает ли это композицию.",
    })
  }

  if (flowerCount > 0 && greeneryCount === 0) {
    insights.push({
      kind: "tip",
      title: "Можно добавить зелень",
      description: "Зелень помогает раскрыть объём букета и делает композицию более воздушной.",
    })
  }

  if (packagingCount === 0 && flowerCount >= 5) {
    insights.push({
      kind: "tip",
      title: "Подумайте об упаковке",
      description: "Для плотной цветочной композиции упаковка и лента помогут визуально собрать форму букета.",
    })
  }

  const availabilityIssues = ingredients
    .map((ingredient) => {
      const material = materials.find((item) => item.id === ingredient.materialId)
      if (!material) {
        return null
      }

      if ((material.status && material.status !== "AVAILABLE") || ingredient.quantity > material.quantity) {
        const statusText = material.status && material.status !== "AVAILABLE"
          ? MATERIAL_STATUS_LABELS[material.status]
          : null
        const shortageText = ingredient.quantity > material.quantity
          ? `Нужно ${ingredient.quantity}, на складе ${material.quantity}`
          : null

        return {
          name: ingredient.materialName,
          detail: [statusText, shortageText].filter(Boolean).join("; "),
        }
      }

      return null
    })
    .filter((item): item is { name: string; detail: string } => Boolean(item))

  if (availabilityIssues.length > 0) {
    insights.push({
      kind: "warning",
      title: "Проверьте остатки",
      description: availabilityIssues.map((item) => `${item.name}: ${item.detail}`).join(". "),
    })
  }

  return insights
}

const buildPricingInsights = (ingredients: CreateBouquetIngredientRequest[], costPrice: number, markupPercent: number, salePrice: number): CompositionInsight[] => {
  if (ingredients.length === 0) {
    return [
      {
        kind: "tip",
        title: "Добавьте состав для авторасчёта",
        description: "Когда появятся ингредиенты, себестоимость и цена продажи будут считаться автоматически.",
      },
    ]
  }

  const insights: CompositionInsight[] = []

  if (costPrice <= 0) {
    insights.push({
      kind: "warning",
      title: "Себестоимость не определена",
      description: "У части ингредиентов не задана цена. Проверьте выбранные материалы или уточните себестоимость вручную.",
    })
  }

  if (markupPercent < 20) {
    insights.push({
      kind: "tip",
      title: "Низкая наценка",
      description: "Наценка ниже 20% обычно оставляет слишком мало запаса на упаковку, трудозатраты и брак.",
    })
  }

  if (markupPercent > 120) {
    insights.push({
      kind: "tip",
      title: "Очень высокая наценка",
      description: "Проверьте, не слишком ли сильно цена отличается от себестоимости для выбранного сегмента.",
    })
  }

  const markupAmount = salePrice - costPrice
  if (markupAmount < 0) {
    insights.push({
      kind: "warning",
      title: "Цена ниже себестоимости",
      description: "Сейчас цена продажи ниже себестоимости. Для нового шаблона это лучше исправить до сохранения.",
    })
  }

  return insights
}

const getIngredientTypeByCategory = (categoryName?: string, materialName?: string): IngredientType => {
  const lowerName = `${categoryName ?? ""} ${materialName ?? ""}`.toLowerCase()
  if (lowerName.includes("цвет") || lowerName.includes("роз") || lowerName.includes("тюльпан")) return "FLOWER"
  if (lowerName.includes("зелен") || lowerName.includes("эвкалипт") || lowerName.includes("рускус")) return "GREENERY"
  if (lowerName.includes("упаков") || lowerName.includes("бумаг") || lowerName.includes("коробк")) return "PACKAGING"
  if (lowerName.includes("лент")) return "RIBBON"
  if (lowerName.includes("аксессуар") || lowerName.includes("топпер") || lowerName.includes("открытк")) return "ACCESSORY"
  return "OTHER"
}

const mapIngredientToRequest = (ingredient: BouquetIngredientDto): CreateBouquetIngredientRequest => ({
  materialId: ingredient.materialId,
  materialName: ingredient.materialName,
  materialArticle: ingredient.materialArticle,
  ingredientType: ingredient.ingredientType,
  quantity: ingredient.quantity,
  measurementUnit: ingredient.measurementUnit,
  unitPrice: ingredient.unitPrice,
  isSubstitutable: ingredient.isSubstitutable,
  notes: ingredient.notes,
})

export default function BouquetBuilderPage() {
  const { toast } = useToast()
  
  // Отладка - убедимся что на правильной странице
  // React.useEffect(() => {
  //   alert('BOUQUET BUILDER PAGE LOADED!')
  // }, [])
  const { data: templatesPage, loading, error, refetch } = useBouquetTemplates({ size: 100 })
  const { createTemplate, updateTemplate, deleteTemplate, loading: mutationLoading } = useBouquetTemplateMutations()
  const { data: materialsPage, loading: materialsLoading, error: materialsError } = useProductsPaged({ size: 200, sort: "name,asc" })

  const templates = useMemo(() => templatesPage?.content ?? [], [templatesPage?.content])
  const materials: MaterialOption[] = useMemo(() => {
    const pagedMaterials = materialsPage?.content ?? []

    if (materialsError || pagedMaterials.length === 0) {
      return MOCK_MATERIALS
    }

    return pagedMaterials.map((material) => ({
      id: material.id,
      name: material.name,
      articleNumber: material.articleNumber,
      categoryName: material.categoryName,
      quantity: material.quantity,
      price: material.price,
      costPrice: material.costPrice,
      status: material.status,
      unit: material.unit,
    }))
  }, [materialsError, materialsPage?.content])
  const stepOrder: WizardStep[] = ["basic", "composition", "pricing"]

  const [editTarget, setEditTarget] = useState<BouquetTemplateDto | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<WizardStep>("basic")
  const [form, setForm] = useState<CreateBouquetTemplateRequest>(emptyForm())
  const [selectedMaterialId, setSelectedMaterialId] = useState("")
  const [newIngredient, setNewIngredient] = useState<CreateBouquetIngredientRequest>(emptyIngredient())
  const [recalcLoading, setRecalcLoading] = useState<number | null>(null)
  const [recalcAllLoading, setRecalcAllLoading] = useState(false)

  const currentIngredients = useMemo(() => form.ingredients ?? [], [form.ingredients])
  const currentMarkupPercent = Number(form.markupPercent ?? 50)
  const recalcBasePrice = (ingredients: CreateBouquetIngredientRequest[], markupPercent: number) => {
    const costPrice = ingredients.reduce((sum, ingredient) => sum + (ingredient.quantity * (ingredient.unitPrice || 0)), 0)
    return Math.round(costPrice * (1 + markupPercent / 100))
  }

  const currentCostPrice = useMemo(
    () => currentIngredients.reduce((sum, ingredient) => sum + (ingredient.quantity * (ingredient.unitPrice || 0)), 0),
    [currentIngredients],
  )

  const currentSalePrice = useMemo(
    () => currentIngredients.length > 0
      ? recalcBasePrice(currentIngredients, currentMarkupPercent)
      : Number(form.basePrice ?? 0),
    [currentIngredients, currentMarkupPercent, form.basePrice],
  )
  const currentMarkupAmount = useMemo(() => Math.max(currentSalePrice - currentCostPrice, 0), [currentSalePrice, currentCostPrice])
  const compositionInsights = useMemo(
    () => isFormOpen ? buildCompositionInsights(currentIngredients, materials) : [],
    [currentIngredients, isFormOpen, materials],
  )
  const pricingInsights = useMemo(
    () => isFormOpen ? buildPricingInsights(currentIngredients, currentCostPrice, currentMarkupPercent, currentSalePrice) : [],
    [currentIngredients, currentCostPrice, currentMarkupPercent, currentSalePrice, isFormOpen],
  )
  const stepProgress = ((stepOrder.indexOf(activeTab) + 1) / stepOrder.length) * 100

  const resetIngredientForm = () => {
    setSelectedMaterialId("")
    setNewIngredient(emptyIngredient())
  }

  const handleStepChange = (value: string) => {
    const nextStep = value as WizardStep
    if (nextStep === "pricing" && currentIngredients.length === 0 && !editTarget) {
      toast({
        title: "Добавьте состав",
        description: "Для нового шаблона сначала выберите хотя бы один ингредиент",
        variant: "destructive",
      })
      return
    }

    setActiveTab(nextStep)
  }

  const handleNextStep = () => {
    if (activeTab === "basic") {
      if (!form.name.trim()) {
        toast({ title: "Заполните название", description: "Укажите название шаблона", variant: "destructive" })
        return
      }

      setActiveTab("composition")
      return
    }

    if (activeTab === "composition") {
      if (currentIngredients.length === 0 && !editTarget) {
        toast({ title: "Добавьте состав", description: "Для нового шаблона выберите хотя бы один ингредиент", variant: "destructive" })
        return
      }

      setActiveTab("pricing")
    }
  }

  const handlePrevStep = () => {
    if (activeTab === "pricing") {
      setActiveTab("composition")
      return
    }

    if (activeTab === "composition") {
      setActiveTab("basic")
    }
  }

  const openCreate = () => {
    console.log('openCreate called')
    setForm(emptyForm())
    setEditTarget(null)
    resetIngredientForm()
    setActiveTab("basic")
    setIsFormOpen(true)
  }

  const openEdit = (t: BouquetTemplateDto) => {
    console.log('openEdit called with:', t.name)
    setForm({
      name: t.name,
      articleNumber: t.articleNumber ?? "",
      description: t.description ?? "",
      basePrice: Number(t.basePrice ?? 0),
      markupPercent: Number(t.markupPercent ?? 50),
      assemblyTimeMinutes: t.assemblyTimeMinutes ?? 30,
      complexityLevel: t.complexityLevel,
      isSeasonal: t.isSeasonal,
      season: t.season,
      ingredients: t.ingredients?.map(mapIngredientToRequest) ?? [],
    })
    setEditTarget(t)
    resetIngredientForm()
    setActiveTab("basic")
    setIsFormOpen(true)
    console.log('isFormOpen set to true for editing:', t.name)
  }

  const handleMarkupChange = (value: string) => {
    const markupPercent = Number(value)
    setForm((prev) => ({
      ...prev,
      markupPercent,
      basePrice: prev.ingredients && prev.ingredients.length > 0
        ? recalcBasePrice(prev.ingredients, markupPercent)
        : prev.basePrice,
    }))
  }

  const handleMaterialSelect = (materialId: string) => {
    setSelectedMaterialId(materialId)
    const material = materials.find((item) => item.id === Number(materialId))
    if (!material) {
      return
    }

    setNewIngredient((prev) => ({
      ...prev,
      materialId: material.id,
      materialName: material.name,
      materialArticle: material.articleNumber,
      ingredientType: getIngredientTypeByCategory(material.categoryName, material.name),
      measurementUnit: material.unit || "шт",
      unitPrice: Number(material.costPrice ?? material.price ?? 0),
      isSubstitutable: false,
    }))
  }

  const applyPresetComposition = (preset: CompositionPreset) => {
    const resolved = resolvePresetIngredients(preset, materials)

    if (resolved.unresolved.length > 0) {
      toast({
        title: "Не все позиции найдены",
        description: `Для пресета "${preset.title}" не найдены материалы: ${resolved.unresolved.join(", ")}`,
        variant: "destructive",
      })
      return
    }

    setForm((current) => {
      const nextMarkup = Number(current.markupPercent ?? 50)
      return {
        ...current,
        name: current.name.trim() ? current.name : preset.title,
        description: current.description || preset.description,
        ingredients: resolved.ingredients,
        basePrice: resolved.ingredients.length > 0
          ? recalcBasePrice(resolved.ingredients, nextMarkup)
          : current.basePrice,
      }
    })
    resetIngredientForm()
    setActiveTab("composition")
    toast({ title: "Состав подставлен", description: preset.title })
  }

  const applyTemplateComposition = (template: BouquetTemplateDto) => {
    const copiedIngredients = template.ingredients?.map(mapIngredientToRequest) ?? []

    setForm((current) => {
      const nextMarkup = Number(template.markupPercent ?? current.markupPercent ?? 50)
      return {
        ...current,
        name: current.name.trim() ? current.name : template.name,
        description: current.description || template.description || "",
        markupPercent: nextMarkup,
        assemblyTimeMinutes: template.assemblyTimeMinutes ?? current.assemblyTimeMinutes,
        complexityLevel: template.complexityLevel ?? current.complexityLevel,
        isSeasonal: template.isSeasonal,
        season: template.season ?? current.season,
        ingredients: copiedIngredients,
        basePrice: copiedIngredients.length > 0 ? recalcBasePrice(copiedIngredients, nextMarkup) : current.basePrice,
      }
    })

    resetIngredientForm()
    setActiveTab("composition")
    toast({ title: "Состав скопирован", description: template.name })
  }

  const handleAddIngredient = () => {
    if (!newIngredient.materialName || newIngredient.quantity <= 0) {
      toast({ title: "Ошибка", description: "Выберите материал и укажите количество", variant: "destructive" })
      return
    }

    const ingredient: CreateBouquetIngredientRequest = {
      ...newIngredient,
      materialId: newIngredient.materialId || Date.now(),
    }

    const updatedIngredients = [...currentIngredients, ingredient]
    setForm((prev) => ({
      ...prev,
      ingredients: updatedIngredients,
      basePrice: recalcBasePrice(updatedIngredients, Number(prev.markupPercent ?? 50)),
    }))

    resetIngredientForm()
  }

  const handleRemoveIngredient = (index: number) => {
    const updatedIngredients = currentIngredients.filter((_, currentIndex) => currentIndex !== index)
    setForm((prev) => ({
      ...prev,
      ingredients: updatedIngredients,
      basePrice: updatedIngredients.length > 0
        ? recalcBasePrice(updatedIngredients, Number(prev.markupPercent ?? 50))
        : 0,
    }))
  }

  const templateCompositionSources = useMemo(
    () => isFormOpen
      ? templates
        .filter((template) => (template.ingredients?.length ?? 0) > 0)
        .slice(0, 6)
      : [],
    [isFormOpen, templates],
  )

  const starterPresetViews = useMemo(
    () => isFormOpen
      ? COMPOSITION_PRESETS.map((preset) => ({
        preset,
        resolved: resolvePresetIngredients(preset, materials),
      }))
      : [],
    [isFormOpen, materials],
  )

  const handleSave = async () => {
    const nextBasePrice = currentIngredients.length > 0
      ? recalcBasePrice(currentIngredients, Number(form.markupPercent ?? 50))
      : Number(form.basePrice)

    if (!form.name.trim()) {
      toast({ title: "Заполните обязательные поля", description: "Укажите название шаблона", variant: "destructive" })
      return
    }

    if (nextBasePrice <= 0) {
      toast({ title: "Заполните обязательные поля", description: "Укажите цену продажи", variant: "destructive" })
      return
    }

    if (!editTarget && currentIngredients.length === 0) {
      toast({ title: "Добавьте состав", description: "Для нового шаблона выберите хотя бы один ингредиент", variant: "destructive" })
      return
    }

    const payload: CreateBouquetTemplateRequest = {
      ...form,
      basePrice: nextBasePrice,
      ingredients: currentIngredients,
    }

    const result = editTarget
      ? await updateTemplate(editTarget.id, payload)
      : await createTemplate(payload)

    if (result) {
      toast({ title: editTarget ? "Шаблон обновлён" : "Шаблон создан", description: result.name })
      setIsFormOpen(false)
      setEditTarget(null)
      setForm(emptyForm())
      resetIngredientForm()
      refetch()
    } else {
      toast({ title: "Ошибка сохранения", variant: "destructive" })
    }
  }

  const handleDelete = async (t: BouquetTemplateDto) => {
    if (!confirm(`Удалить шаблон "${t.name}"?`)) return
    const ok = await deleteTemplate(t.id)
    if (ok) { toast({ title: "Шаблон удалён" }); refetch() }
    else toast({ title: "Ошибка удаления", variant: "destructive" })
  }

  const handleRecalc = async (t: BouquetTemplateDto) => {
    setRecalcLoading(t.id)
    try {
      const result = await recalculateBouquetCost(t.id)
      toast({ title: "Цена пересчитана", description: `${t.name}: ${Math.round(result.originalBasePrice)}₽ → ${Math.round(result.newBasePrice)}₽` })
      refetch()
    } catch { toast({ title: "Ошибка пересчёта", variant: "destructive" }) }
    finally { setRecalcLoading(null) }
  }

  const handleRecalcAll = async () => {
    setRecalcAllLoading(true)
    let updated = 0
    try {
      for (const t of templates) {
        try {
          await recalculateBouquetCost(t.id)
          updated++
        } catch {
          /* skip */
        }
      }
    } finally {
      setRecalcAllLoading(false)
    }
    toast({ title: "Пересчёт завершён", description: `Обновлено ${updated} из ${templates.length}` })
    refetch()
  }

  const fmt = (v: number) => `${Math.round(v).toLocaleString("ru-RU")}₽`
  const selectedMaterial = useMemo(
    () => selectedMaterialId ? materials.find((item) => item.id === Number(selectedMaterialId)) ?? null : null,
    [materials, selectedMaterialId],
  )
  const currentStepIndex = Math.max(stepOrder.indexOf(activeTab), 0)
  const isLastStep = activeTab === "pricing"

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
    <div className="flex min-h-screen bg-background">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col">
        <DashboardHeader />
        <main className="flex-1 overflow-x-hidden px-4 py-4 space-y-4 sm:px-6 sm:py-6 sm:space-y-6">

          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Шаблоны букетов</h1>
              <p className="text-muted-foreground">Управление шаблонами и ценами</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleRecalcAll} disabled={recalcAllLoading || loading}>
                {recalcAllLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
                Пересчитать все цены
              </Button>
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4 mr-2" />Новый шаблон
              </Button>
            </div>
          </div>

          {loading && templates.length === 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Card key={index} className="flex flex-col gap-4 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-2 min-w-0 flex-1">
                      <Skeleton className="h-5 w-40" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-6 w-16 shrink-0" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-3 w-3/4" />
                    <Skeleton className="h-3 w-5/6" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                  <div className="space-y-2 border-t pt-3">
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-3 w-36" />
                  </div>
                </Card>
              ))}
            </div>
          ) : !loading && !error && templates.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <FlowerIcon className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>Шаблонов пока нет</p>
              <Button className="mt-4" onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Создать первый</Button>
            </div>
          ) : null}

          {templates.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map((t) => (
                <Card key={t.id} className="flex flex-col">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base truncate">{t.name}</CardTitle>
                        {t.articleNumber && <p className="text-xs text-muted-foreground">{t.articleNumber}</p>}
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" title="Изменить" onClick={() => openEdit(t)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-red-500 hover:text-red-600" title="Удалить" onClick={() => handleDelete(t)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 space-y-3">
                    {t.description && <p className="text-xs text-muted-foreground">{t.description}</p>}

                    {t.ingredients && t.ingredients.length > 0 ? (
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-muted-foreground">Состав:</p>
                        {t.ingredients.map((ing) => (
                          <div key={ing.id} className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-1.5">
                              <Package className="h-3 w-3 text-muted-foreground shrink-0" />
                              <span className="truncate">{ing.materialName}</span>
                              <span className="text-muted-foreground shrink-0">× {ing.quantity}</span>
                            </div>
                            <span className="text-muted-foreground shrink-0 ml-2">{fmt(ing.unitPrice)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground italic">Состав не указан</p>
                    )}

                    <div className="border-t pt-2 space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Себестоимость:</span>
                        <span>{fmt(t.costPrice ?? 0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Наценка:</span>
                        <span>{t.markupPercent}%</span>
                      </div>
                      <div className="flex justify-between font-bold">
                        <span>Цена продажи:</span>
                        <span className="text-green-700">{fmt(t.basePrice)}</span>
                      </div>
                    </div>

                    <Button variant="outline" size="sm" className="w-full h-7 text-xs" onClick={() => handleRecalc(t)} disabled={recalcLoading === t.id}>
                      {recalcLoading === t.id ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <RefreshCw className="h-3 w-3 mr-1" />}
                      Пересчитать цену
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Create/Edit Dialog */}
          <Dialog
            open={isFormOpen}
            onOpenChange={(open) => {
              setIsFormOpen(open)
              if (!open) {
                setEditTarget(null)
                setForm(emptyForm())
                resetIngredientForm()
                setActiveTab("basic")
              }
            }}
          >
            <DialogContent
              className="max-h-[94vh] overflow-hidden rounded-2xl p-0 shadow-2xl"
              style={{ width: "min(98vw, 1920px)", maxWidth: "min(98vw, 1920px)" }}
            >
              <div className="flex h-[min(90vh,920px)] flex-col">
                <div className="border-b bg-gradient-to-br from-background via-background to-muted/30 px-5 py-5 sm:px-6">
                  <DialogHeader className="text-left">
                    <DialogTitle>{editTarget ? "Изменить шаблон" : "Новый шаблон"}</DialogTitle>
                    <DialogDescription className="max-w-3xl">
                      {editTarget
                        ? "Пройдите шаги мастера, чтобы обновить состав и цену шаблона"
                        : "Создайте шаблон по шагам: параметры, состав и автоподсчёт цены"}
                    </DialogDescription>
                  </DialogHeader>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 sm:px-6 sm:py-5">
              <Tabs value={activeTab} onValueChange={handleStepChange} className="w-full space-y-5 min-w-0">
                <div className="rounded-2xl border bg-muted/30 p-4 space-y-4 min-w-0 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Шаг {currentStepIndex + 1} из {stepOrder.length}</p>
                    <p className="text-xs text-muted-foreground">{STEP_META[activeTab].description}</p>
                  </div>
                  <Badge variant="outline">{currentIngredients.length} ингредиент{currentIngredients.length === 1 ? "" : "ов"}</Badge>
                </div>
                <Progress value={stepProgress} className="h-2" />
                <TabsList className="grid w-full grid-cols-3 gap-1">
                  <TabsTrigger value="basic" className="h-auto min-w-0 whitespace-normal px-2 py-2 text-xs leading-tight sm:text-sm">
                    1. Основное
                  </TabsTrigger>
                  <TabsTrigger value="composition" className="h-auto min-w-0 whitespace-normal px-2 py-2 text-xs leading-tight sm:text-sm">
                    2. Состав
                  </TabsTrigger>
                  <TabsTrigger value="pricing" className="h-auto min-w-0 whitespace-normal px-2 py-2 text-xs leading-tight sm:text-sm">
                    3. Цена
                  </TabsTrigger>
                </TabsList>
                </div>
                <TabsContent value="basic" className="mt-4 space-y-4 min-w-0">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">Паспорт шаблона</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="space-y-1">
                          <Label>Название *</Label>
                          <Input
                            value={form.name}
                            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                            placeholder="Романтический букет"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Артикул</Label>
                          <Input
                            value={form.articleNumber ?? ""}
                            onChange={(event) => setForm((current) => ({ ...current, articleNumber: event.target.value }))}
                            placeholder="BQ-001"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <Label>Описание</Label>
                        <Textarea
                          value={form.description ?? ""}
                          onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                          placeholder="Краткое описание шаблона и его назначения"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div className="space-y-1">
                          <Label>Сложность</Label>
                          <Input
                            type="number"
                            min={1}
                            max={5}
                            value={form.complexityLevel ?? 3}
                            onChange={(event) =>
                              setForm((current) => ({ ...current, complexityLevel: Number(event.target.value) }))
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Время сборки (мин)</Label>
                          <Input
                            type="number"
                            min={5}
                            step={5}
                            value={form.assemblyTimeMinutes ?? 30}
                            onChange={(event) =>
                              setForm((current) => ({ ...current, assemblyTimeMinutes: Number(event.target.value) }))
                            }
                          />
                        </div>
                        <div className="space-y-2 rounded-lg border p-3">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <Label className="text-sm font-medium">Сезонный шаблон</Label>
                              <p className="text-xs text-muted-foreground">Отметьте, если букет рассчитан на конкретный сезон</p>
                            </div>
                            <Checkbox
                              checked={form.isSeasonal ?? false}
                              onCheckedChange={(checked) =>
                                setForm((current) => ({
                                  ...current,
                                  isSeasonal: checked === true,
                                }))
                              }
                            />
                          </div>
                          <Select
                            value={form.season ?? "ALL_YEAR"}
                            disabled={!form.isSeasonal}
                            onValueChange={(value) =>
                              setForm((current) => ({ ...current, season: value as Season }))
                            }
                          >
                            <SelectTrigger className="w-full min-w-0 whitespace-normal">
                              <SelectValue placeholder="Выберите сезон" />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.entries(SEASON_LABELS).map(([value, label]) => (
                                <SelectItem key={value} value={value}>
                                  {label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="composition" className="mt-4 space-y-4 min-w-0">
                  <div className="grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1.1fr)_minmax(420px,0.9fr)] min-w-0">
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <Sparkles className="h-4 w-4" />
                          Шаблоны составов
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4 min-w-0">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium">Быстрые пресеты</p>
                            <p className="text-xs text-muted-foreground">Рецепты под типовые композиции</p>
                          </div>
                          <div className="grid gap-3 md:grid-cols-2 min-w-0">
                            {starterPresetViews.map(({ preset, resolved }) => (
                              <div key={preset.id} className="rounded-lg border bg-muted/20 p-3 space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <p className="font-medium">{preset.title}</p>
                                    <p className="text-xs text-muted-foreground">{preset.description}</p>
                                  </div>
                                  <Badge variant="outline">
                                    {resolved.ingredients.length}/{preset.items.length}
                                  </Badge>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {preset.items.map((item) => (
                                    <Badge key={`${preset.id}-${item.label}`} variant="secondary" className="text-[11px]">
                                      {item.label}
                                    </Badge>
                                  ))}
                                </div>
                                {resolved.unresolved.length > 0 ? (
                                  <p className="text-xs text-amber-700">
                                    Не найдены: {resolved.unresolved.join(", ")}
                                  </p>
                                ) : (
                                  <p className="text-xs text-muted-foreground">
                                    Готово к подстановке с текущего склада.
                                  </p>
                                )}
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="w-full"
                                  onClick={() => applyPresetComposition(preset)}
                                  disabled={resolved.unresolved.length > 0}
                                >
                                  Использовать пресет
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium">Шаблоны из каталога</p>
                            <p className="text-xs text-muted-foreground">Скопируйте любой готовый букет как основу</p>
                          </div>
                          {templateCompositionSources.length > 0 ? (
                            <div className="space-y-2 min-w-0">
                              {templateCompositionSources.map((template) => (
                                <div key={template.id} className="rounded-lg border p-3 space-y-2">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <p className="font-medium truncate">{template.name}</p>
                                      {template.description && (
                                        <p className="text-xs text-muted-foreground line-clamp-2">{template.description}</p>
                                      )}
                                    </div>
                                    <Badge variant="outline">{template.ingredients?.length ?? 0} поз.</Badge>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
                                    <span>Себестоимость: {formatCurrency(template.costPrice ?? 0)}</span>
                                    <span>Цена: {formatCurrency(template.basePrice)}</span>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="w-full"
                                    onClick={() => applyTemplateComposition(template)}
                                  >
                                    Скопировать состав
                                  </Button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                              Пока нет сохранённых шаблонов, которые можно использовать как источник состава.
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="min-w-0 2xl:sticky 2xl:top-4">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <Layers3 className="h-4 w-4" />
                          Сборка состава
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4 min-w-0">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 min-w-0">
                          <div className="space-y-2">
                            <Label>Материал *</Label>
                            <Select value={selectedMaterialId} onValueChange={handleMaterialSelect}>
                              <SelectTrigger className="w-full min-w-0 whitespace-normal">
                                <SelectValue placeholder={materialsLoading ? "Загрузка..." : "Выберите материал"} />
                              </SelectTrigger>
                              <SelectContent>
                                {materials.map((material) => (
                                  <SelectItem key={material.id} value={material.id.toString()}>
                                    <div className="flex w-full items-center justify-between gap-3">
                                      <span className="truncate">{material.name}</span>
                                      <span className="whitespace-nowrap text-xs text-muted-foreground">
                                        {material.quantity} {material.unit} • {formatCurrency(getMaterialUnitPrice(material))}
                                      </span>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label>Тип ингредиента</Label>
                            <Select
                              value={newIngredient.ingredientType}
                              onValueChange={(value) =>
                                setNewIngredient((current) => ({ ...current, ingredientType: value as IngredientType }))
                              }
                            >
                              <SelectTrigger className="w-full min-w-0 whitespace-normal">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {Object.entries(INGREDIENT_TYPE_LABELS).map(([value, label]) => (
                                  <SelectItem key={value} value={value}>
                                    {label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {newIngredient.materialName && (
                          <div className="rounded-lg border bg-muted/40 p-3 text-sm space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-medium">{newIngredient.materialName}</p>
                              {selectedMaterial?.status && (
                                <Badge variant="outline">{MATERIAL_STATUS_LABELS[selectedMaterial.status]}</Badge>
                              )}
                            </div>
                            <p className="text-muted-foreground">
                              {newIngredient.materialArticle ? `${newIngredient.materialArticle} • ` : ""}
                              {formatCurrency(newIngredient.unitPrice || 0)} за {newIngredient.measurementUnit}
                            </p>
                            {selectedMaterial && (
                              <p className="text-xs text-muted-foreground">
                                Остаток: {selectedMaterial.quantity} {selectedMaterial.unit}
                              </p>
                            )}
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 min-w-0">
                          <div className="space-y-2">
                            <Label>Количество *</Label>
                            <Input
                              type="number"
                              min={0.1}
                              step={0.1}
                              value={newIngredient.quantity}
                              onChange={(event) =>
                                setNewIngredient((current) => ({ ...current, quantity: Number(event.target.value) }))
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Единица измерения</Label>
                            <Input
                              value={newIngredient.measurementUnit ?? ""}
                              onChange={(event) =>
                                setNewIngredient((current) => ({ ...current, measurementUnit: event.target.value }))
                              }
                              placeholder="шт, м, ветка"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div className="space-y-2">
                            <Label>Цена за единицу</Label>
                            <Input
                              type="number"
                              min={0}
                              value={newIngredient.unitPrice ?? 0}
                              onChange={(event) =>
                                setNewIngredient((current) => ({ ...current, unitPrice: Number(event.target.value) }))
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Примечание</Label>
                            <Input
                              value={newIngredient.notes ?? ""}
                              onChange={(event) =>
                                setNewIngredient((current) => ({ ...current, notes: event.target.value }))
                              }
                              placeholder="Например: заменить при отсутствии"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                          <div>
                            <Label className="text-sm font-medium">Можно заменить при отсутствии</Label>
                            <p className="text-xs text-muted-foreground">Помогает показать, что этот компонент допускает аналог</p>
                          </div>
                          <Checkbox
                            checked={newIngredient.isSubstitutable ?? false}
                            onCheckedChange={(checked) =>
                              setNewIngredient((current) => ({ ...current, isSubstitutable: checked === true }))
                            }
                          />
                        </div>

                        <div className="flex justify-end">
                          <Button type="button" onClick={handleAddIngredient} disabled={!newIngredient.materialName}>
                            <Plus className="h-4 w-4 mr-1" />
                            Добавить в состав
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="grid grid-cols-1 gap-4 min-w-0">
                    {currentIngredients.length > 0 ? (
                      <Card className="w-full">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base flex items-center justify-between gap-3">
                            <span>Текущий состав</span>
                            <span className="text-sm font-normal text-muted-foreground">
                              Себестоимость: {formatCurrency(currentCostPrice)}
                            </span>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          {currentIngredients.map((ingredient, index) => {
                            const ingredientMaterial = materials.find((item) => item.id === ingredient.materialId)
                            const ingredientLineTotal = (ingredient.quantity || 0) * (ingredient.unitPrice || 0)
                            const isOutOfStock = ingredientMaterial && ingredient.quantity > ingredientMaterial.quantity
                            return (
                              <div
                                key={`${ingredient.materialId}-${index}`}
                                className="flex items-start justify-between gap-3 rounded-lg border bg-muted/30 p-3"
                              >
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Badge variant="outline">{INGREDIENT_TYPE_LABELS[ingredient.ingredientType]}</Badge>
                                    {ingredient.isSubstitutable && <Badge variant="secondary">Заменяемый</Badge>}
                                    {isOutOfStock && <Badge variant="destructive">Не хватает на складе</Badge>}
                                    <span className="font-medium">{ingredient.materialName}</span>
                                  </div>
                                  <p className="text-sm text-muted-foreground">
                                    {ingredient.quantity} {ingredient.measurementUnit} × {formatCurrency(ingredient.unitPrice || 0)} = {formatCurrency(ingredientLineTotal)}
                                  </p>
                                  {ingredient.notes && <p className="text-xs text-muted-foreground">{ingredient.notes}</p>}
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  onClick={() => handleRemoveIngredient(index)}
                                >
                                  <X className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            )
                          })}
                        </CardContent>
                      </Card>
                    ) : (
                      <Card>
                        <CardContent className="py-8 text-center text-muted-foreground">
                          <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
                          <p>Состав пока не выбран</p>
                          <p className="text-sm">Выберите материалы со склада или примените готовый шаблон</p>
                        </CardContent>
                      </Card>
                    )}

                    <div className="space-y-4 w-full">
                      {compositionInsights.map((insight, index) => (
                        <Alert key={`${insight.title}-${index}`} variant={insight.kind === "warning" ? "destructive" : "default"}>
                          {insight.kind === "warning" ? (
                            <AlertTriangle className="h-4 w-4" />
                          ) : (
                            <Sparkles className="h-4 w-4" />
                          )}
                          <AlertTitle>{insight.title}</AlertTitle>
                          <AlertDescription>{insight.description}</AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="pricing" className="mt-4 space-y-4 min-w-0">
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_0.95fr] min-w-0">
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base">Цена и наценка</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div className="space-y-2">
                            <Label>Наценка (%)</Label>
                            <Input
                              type="number"
                              min={0}
                              max={500}
                              value={form.markupPercent ?? 50}
                              onChange={(event) => handleMarkupChange(event.target.value)}
                            />
                            <div className="flex flex-wrap gap-2">
                              {[20, 35, 50, 75, 100].map((markup) => (
                                <Button
                                  key={markup}
                                  type="button"
                                  variant={Number(form.markupPercent ?? 50) === markup ? "default" : "outline"}
                                  size="sm"
                                  onClick={() => handleMarkupChange(markup.toString())}
                                >
                                  {markup}%
                                </Button>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-2">
                            <Label>Цена продажи (₽) *</Label>
                            <Input
                              type="number"
                              min={0}
                              value={currentSalePrice}
                              readOnly={currentIngredients.length > 0}
                              onChange={(event) => {
                                if (currentIngredients.length === 0) {
                                  setForm((current) => ({ ...current, basePrice: Number(event.target.value) }))
                                }
                              }}
                              className={currentIngredients.length > 0 ? "bg-muted" : ""}
                            />
                            <p className="text-xs text-muted-foreground">
                              {currentIngredients.length > 0
                                ? "Цена пересчитывается автоматически по составу и наценке"
                                : "Без состава цена остаётся ручной"}
                            </p>
                          </div>
                        </div>

                        <div className="rounded-lg border bg-muted/30 p-4">
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <div>
                              <p className="text-sm text-muted-foreground">Себестоимость</p>
                              <p className="text-lg font-bold">{formatCurrency(currentCostPrice)}</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Сумма наценки</p>
                              <p className="text-lg font-bold">{formatCurrency(currentMarkupAmount)}</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Цена продажи</p>
                              <p className="text-lg font-bold text-green-700">{formatCurrency(currentSalePrice)}</p>
                            </div>
                          </div>
                          {currentIngredients.length > 0 && (
                            <div className="mt-4 space-y-2">
                              <Progress value={currentSalePrice > 0 ? Math.min((currentCostPrice / currentSalePrice) * 100, 100) : 0} />
                              <p className="text-xs text-muted-foreground">
                                Формула: себестоимость + наценка = цена продажи. При изменении состава расчёт пересчитывается автоматически.
                              </p>
                            </div>
                          )}
                        </div>

                        {currentIngredients.length === 0 && (
                          <Alert>
                            <Sparkles className="h-4 w-4" />
                            <AlertTitle>Пока нет состава</AlertTitle>
                            <AlertDescription>
                              Добавьте ингредиенты, чтобы цена собиралась автоматически из себестоимости и наценки.
                            </AlertDescription>
                          </Alert>
                        )}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base">Контроль качества</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {pricingInsights.map((insight, index) => (
                          <Alert key={`${insight.title}-${index}`} variant={insight.kind === "warning" ? "destructive" : "default"}>
                            {insight.kind === "warning" ? (
                              <AlertTriangle className="h-4 w-4" />
                            ) : (
                              <Sparkles className="h-4 w-4" />
                            )}
                            <AlertTitle>{insight.title}</AlertTitle>
                            <AlertDescription>{insight.description}</AlertDescription>
                          </Alert>
                        ))}

                        <div className="rounded-lg border bg-muted/30 p-4 text-sm space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Себестоимость</span>
                            <span>{formatCurrency(currentCostPrice)}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Наценка</span>
                            <span>{Number(form.markupPercent ?? 50)}%</span>
                          </div>
                          <div className="flex items-center justify-between font-medium">
                            <span>Итоговая цена</span>
                            <span className="text-green-700">{formatCurrency(currentSalePrice)}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>
              </Tabs>
                </div>

              <div className="border-t bg-muted/20 px-4 py-4 sm:px-6">
                <DialogFooter className="mt-0 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    type="button"
                    onClick={handlePrevStep}
                    disabled={activeTab === "basic"}
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Назад
                  </Button>
                  {activeTab !== "pricing" && (
                    <Button type="button" onClick={handleNextStep}>
                      Далее
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => {
                      setIsFormOpen(false)
                      setEditTarget(null)
                      setForm(emptyForm())
                      resetIngredientForm()
                    }}
                  >
                    Отмена
                  </Button>
                  {activeTab === "pricing" && (
                    <Button type="button" onClick={handleSave} disabled={mutationLoading}>
                      {mutationLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                      {editTarget ? "Сохранить" : "Создать"}
                    </Button>
                  )}
                </div>
                </DialogFooter>
              </div>
            </div>
          </DialogContent>
          </Dialog>

        </main>
      </div>
    </div>
    </ProtectedRoute>
  )
}
