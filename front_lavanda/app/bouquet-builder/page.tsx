"use client"

import { useState } from "react"
import {
  Plus,
  Minus,
  Save,
  Eye,
  Calculator,
  FlowerIcon,
  RotateCcw,
  Download,
  Pencil,
  Trash2,
  RefreshCw,
  Loader2,
  Package,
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
import { Slider } from "@/components/ui/slider"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { useBouquetTemplates, useBouquetTemplateMutations } from "@/hooks/use-bouquets"
import { BouquetTemplateDto, CreateBouquetTemplateRequest, recalculateBouquetCost } from "@/lib/api/bouquets"
import { useToast } from "@/hooks/use-toast"

const emptyForm = (): CreateBouquetTemplateRequest => ({
  name: "", articleNumber: "", description: "", basePrice: 0,
  markupPercent: 50, complexityLevel: 3, isSeasonal: false,
})

export default function BouquetBuilderPage() {
  const { toast } = useToast()
  const { data: templatesPage, loading, error, refetch } = useBouquetTemplates({ size: 100 })
  const { createTemplate, updateTemplate, deleteTemplate } = useBouquetTemplateMutations()

  const templates = templatesPage?.content ?? []

  const [editTarget, setEditTarget] = useState<BouquetTemplateDto | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [form, setForm] = useState<CreateBouquetTemplateRequest>(emptyForm())
  const [recalcLoading, setRecalcLoading] = useState<number | null>(null)
  const [recalcAllLoading, setRecalcAllLoading] = useState(false)

  const openCreate = () => { setForm(emptyForm()); setEditTarget(null); setIsFormOpen(true) }
  const openEdit = (t: BouquetTemplateDto) => {
    setForm({
      name: t.name, articleNumber: t.articleNumber ?? "", description: t.description ?? "",
      basePrice: t.basePrice, markupPercent: t.markupPercent,
      complexityLevel: t.complexityLevel, isSeasonal: t.isSeasonal, season: t.season,
    })
    setEditTarget(t)
    setIsFormOpen(true)
  }

  const handleSave = async () => {
    if (!form.name || form.basePrice <= 0) {
      toast({ title: "Заполните обязательные поля", variant: "destructive" }); return
    }
    const result = editTarget
      ? await updateTemplate(editTarget.id, form)
      : await createTemplate(form)
    if (result) {
      toast({ title: editTarget ? "Шаблон обновлён" : "Шаблон создан", description: result.name })
      setIsFormOpen(false); refetch()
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
    for (const t of templates) {
      try { await recalculateBouquetCost(t.id); updated++ } catch { /* skip */ }
    }
    setRecalcAllLoading(false)
    toast({ title: "Пересчёт завершён", description: `Обновлено ${updated} из ${templates.length}` })
    refetch()
  }

  const fmt = (v: number) => `${Math.round(v).toLocaleString("ru-RU")}₽`

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
    <div className="flex min-h-screen bg-background">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col">
        <DashboardHeader />
        <main className="flex-1 p-6 space-y-6">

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

          {loading && (
            <div className="flex items-center gap-2 text-muted-foreground py-12 justify-center">
              <Loader2 className="h-5 w-5 animate-spin" />Загрузка шаблонов...
            </div>
          )}

          {!loading && !error && templates.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <FlowerIcon className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>Шаблонов пока нет</p>
              <Button className="mt-4" onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Создать первый</Button>
            </div>
          )}

          {!loading && templates.length > 0 && (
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
          <Dialog open={isFormOpen} onOpenChange={(open) => { if (!open) setIsFormOpen(false) }}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>{editTarget ? "Изменить шаблон" : "Новый шаблон"}</DialogTitle>
                <DialogDescription>{editTarget?.name}</DialogDescription>
              </DialogHeader>
              <div className="space-y-3 py-2">
                <div className="space-y-1">
                  <Label>Название *</Label>
                  <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Романтический букет" />
                </div>
                <div className="space-y-1">
                  <Label>Артикул</Label>
                  <Input value={form.articleNumber ?? ""} onChange={e => setForm(f => ({ ...f, articleNumber: e.target.value }))} placeholder="BQ-001" />
                </div>
                <div className="space-y-1">
                  <Label>Описание</Label>
                  <Input value={form.description ?? ""} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Цена продажи (₽) *</Label>
                    <Input type="number" min={0} value={form.basePrice} onChange={e => setForm(f => ({ ...f, basePrice: Number(e.target.value) }))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Наценка (%)</Label>
                    <Input type="number" min={0} max={500} value={form.markupPercent ?? 50} onChange={e => setForm(f => ({ ...f, markupPercent: Number(e.target.value) }))} />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsFormOpen(false)}>Отмена</Button>
                <Button onClick={handleSave}><Save className="h-4 w-4 mr-2" />{editTarget ? "Сохранить" : "Создать"}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

        </main>
      </div>
    </div>
    </ProtectedRoute>
  )
}
