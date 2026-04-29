"use client"

import { useState, useEffect, useCallback } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Settings, User, Bell, Shield, Database, Globe, Palette, Save, RefreshCw, AlertTriangle, Check, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { getAllSettings, updateBatchSettings } from "@/lib/api/settings"

// ═══════════════════════════════════════════════════════════
// Настройки хранятся на сервере (PostgreSQL) через Settings API.
// localStorage используется только как fallback при недоступности API.
// ═══════════════════════════════════════════════════════════

const SETTINGS_CACHE_KEY = "lavanda_settings_cache"

interface AppSettings {
  companyName: string
  companyPhone: string
  companyAddress: string
  companyDescription: string
  autoConfirmOrders: boolean
  lowStockNotifications: boolean
  minStock: number
  deliveryTime: number
  twoFactorAuth: boolean
  autoBackup: boolean
  actionLogging: boolean
}

const DEFAULT_SETTINGS: AppSettings = {
  companyName: "LAVANDA",
  companyPhone: "+7 (3812) 21-80-91",
  companyAddress: "г. Омск, ул. Ленина, 1",
  companyDescription: "Доставка цветов в Омске. Круглосуточно",
  autoConfirmOrders: true,
  lowStockNotifications: true,
  minStock: 5,
  deliveryTime: 2,
  twoFactorAuth: false,
  autoBackup: true,
  actionLogging: true,
}

/** Преобразование плоского map (string→string) от API в типизированный объект */
function parseServerSettings(raw: Record<string, string>): AppSettings {
  return {
    companyName: raw["companyName"] ?? DEFAULT_SETTINGS.companyName,
    companyPhone: raw["companyPhone"] ?? DEFAULT_SETTINGS.companyPhone,
    companyAddress: raw["companyAddress"] ?? DEFAULT_SETTINGS.companyAddress,
    companyDescription: raw["companyDescription"] ?? DEFAULT_SETTINGS.companyDescription,
    autoConfirmOrders: raw["autoConfirmOrders"] === "true",
    lowStockNotifications: raw["lowStockNotifications"] === "true",
    minStock: Number(raw["minStock"] ?? DEFAULT_SETTINGS.minStock),
    deliveryTime: Number(raw["deliveryTime"] ?? DEFAULT_SETTINGS.deliveryTime),
    twoFactorAuth: raw["twoFactorAuth"] === "true",
    autoBackup: raw["autoBackup"] === "true",
    actionLogging: raw["actionLogging"] === "true",
  }
}

/** Преобразование типизированного объекта обратно в string→string для API */
function serializeSettings(s: AppSettings): Record<string, string> {
  return {
    companyName: s.companyName,
    companyPhone: s.companyPhone,
    companyAddress: s.companyAddress,
    companyDescription: s.companyDescription,
    autoConfirmOrders: String(s.autoConfirmOrders),
    lowStockNotifications: String(s.lowStockNotifications),
    minStock: String(s.minStock),
    deliveryTime: String(s.deliveryTime),
    twoFactorAuth: String(s.twoFactorAuth),
    autoBackup: String(s.autoBackup),
    actionLogging: String(s.actionLogging),
  }
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  // Загрузка настроек с сервера при монтировании
  const loadSettings = useCallback(async () => {
    setLoading(true)
    try {
      const raw = await getAllSettings()
      const parsed = parseServerSettings(raw)
      setSettings(parsed)
      // Кеш в localStorage на случай оффлайна
      localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(raw))
    } catch {
      // Fallback: попробовать загрузить из кеша localStorage
      try {
        const cached = localStorage.getItem(SETTINGS_CACHE_KEY)
        if (cached) {
          setSettings(parseServerSettings(JSON.parse(cached)))
          toast({ title: "Загружены кешированные настройки", description: "Сервер недоступен, показаны последние сохранённые данные", variant: "destructive" })
        }
      } catch {
        // ignore
      }
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadSettings()
  }, [loadSettings])

  const updateSettingLocal = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const payload = serializeSettings(settings)
      await updateBatchSettings(payload)
      // Обновить кеш
      localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(payload))
      setSaved(true)
      toast({ title: "Настройки сохранены", description: "Все изменения успешно сохранены на сервере" })
      setTimeout(() => setSaved(false), 3000)
    } catch {
      toast({ title: "Ошибка сохранения", description: "Не удалось сохранить настройки на сервере", variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  const integrations = [
    {
      name: "Сайт компании",
      description: "Интеграция с основным сайтом для синхронизации товаров",
      status: "Подключено",
      lastSync: "2024-01-15 14:30",
    },
    {
      name: "Кассовое приложение",
      description: "Подключение к POS-системе для обработки платежей",
      status: "Подключено",
      lastSync: "2024-01-15 14:25",
    },
    {
      name: "SMS-уведомления",
      description: "Отправка SMS клиентам о статусе заказов",
      status: "Настройка",
      lastSync: "Не синхронизировано",
    },
    {
      name: "Email-рассылка",
      description: "Автоматические email-уведомления и маркетинг",
      status: "Отключено",
      lastSync: "Не синхронизировано",
    },
  ]

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Подключено":
        return "bg-green-100 text-green-800"
      case "Настройка":
        return "bg-yellow-100 text-yellow-800"
      case "Отключено":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <ProtectedRoute allowedRoles={["ADMIN"]}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 overflow-x-hidden px-4 py-4 space-y-4 sm:px-6 sm:py-6 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-balance">Настройки системы</h1>
                <p className="text-muted-foreground">Конфигурация ERP-системы и интеграций</p>
              </div>
              <Button className="bg-primary hover:bg-primary/90" onClick={handleSave} disabled={saving || loading}>
                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : saved ? <Check className="w-4 h-4 mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                {saving ? "Сохранение..." : saved ? "Сохранено" : "Сохранить изменения"}
              </Button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <span className="ml-3 text-muted-foreground">Загрузка настроек...</span>
              </div>
            ) : (
              <Tabs defaultValue="general">
              <TabsList className="grid w-full grid-cols-6">
                <TabsTrigger value="general" className="flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  Общие
                </TabsTrigger>
                <TabsTrigger value="users" className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Пользователи
                </TabsTrigger>
                <TabsTrigger value="notifications" className="flex items-center gap-2">
                  <Bell className="w-4 h-4" />
                  Уведомления
                </TabsTrigger>
                <TabsTrigger value="security" className="flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  Безопасность
                </TabsTrigger>
                <TabsTrigger value="integrations" className="flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  Интеграции
                </TabsTrigger>
                <TabsTrigger value="appearance" className="flex items-center gap-2">
                  <Palette className="w-4 h-4" />
                  Внешний вид
                </TabsTrigger>
              </TabsList>

              {/* Общие настройки */}
              <TabsContent value="general" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Основные настройки</CardTitle>
                    <CardDescription>Базовая конфигурация системы</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="company-name">Название компании</Label>
                        <Input
                          id="company-name"
                          value={settings.companyName}
                          onChange={(e) => updateSettingLocal("companyName", e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="company-phone">Телефон</Label>
                        <Input
                          id="company-phone"
                          value={settings.companyPhone}
                          onChange={(e) => updateSettingLocal("companyPhone", e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="company-address">Адрес</Label>
                      <Input
                        id="company-address"
                        value={settings.companyAddress}
                        onChange={(e) => updateSettingLocal("companyAddress", e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="company-description">Описание</Label>
                      <Textarea
                        id="company-description"
                        value={settings.companyDescription}
                        onChange={(e) => updateSettingLocal("companyDescription", e.target.value)}
                        rows={3}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Настройки заказов</CardTitle>
                    <CardDescription>Конфигурация обработки заказов</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Автоматическое подтверждение заказов</Label>
                        <p className="text-sm text-muted-foreground">
                          Заказы будут автоматически переводиться в статус &quot;Подтвержден&quot;
                        </p>
                      </div>
                      <Switch
                        checked={settings.autoConfirmOrders}
                        onCheckedChange={(v) => updateSettingLocal("autoConfirmOrders", v)}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Уведомления о низких остатках</Label>
                        <p className="text-sm text-muted-foreground">
                          Предупреждения при критически низких остатках товаров
                        </p>
                      </div>
                      <Switch
                        checked={settings.lowStockNotifications}
                        onCheckedChange={(v) => updateSettingLocal("lowStockNotifications", v)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="min-stock">Минимальный остаток</Label>
                        <Input
                          id="min-stock"
                          type="number"
                          value={settings.minStock}
                          onChange={(e) => updateSettingLocal("minStock", Number(e.target.value))}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="delivery-time">Время доставки (часы)</Label>
                        <Input
                          id="delivery-time"
                          type="number"
                          value={settings.deliveryTime}
                          onChange={(e) => updateSettingLocal("deliveryTime", Number(e.target.value))}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Интеграции */}
              <TabsContent value="integrations" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Активные интеграции</CardTitle>
                    <CardDescription>Управление подключенными сервисами и системами</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {integrations.map((integration, index) => (
                        <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center gap-4">
                            <div className="p-2 bg-primary/10 rounded-lg">
                              <Database className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                              <h4 className="font-medium">{integration.name}</h4>
                              <p className="text-sm text-muted-foreground">{integration.description}</p>
                              <p className="text-xs text-muted-foreground mt-1">
                                Последняя синхронизация: {integration.lastSync}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge className={getStatusColor(integration.status)}>{integration.status}</Badge>
                            <Button variant="outline" size="sm">
                              <RefreshCw className="w-4 h-4 mr-2" />
                              Синхронизировать
                            </Button>
                            <Button variant="outline" size="sm">
                              Настроить
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Добавить интеграцию</CardTitle>
                    <CardDescription>Подключение новых сервисов к системе</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Button variant="outline" className="h-20 flex flex-col gap-2 bg-transparent">
                        <Globe className="w-6 h-6" />
                        <span>Интернет-магазин</span>
                      </Button>
                      <Button variant="outline" className="h-20 flex flex-col gap-2 bg-transparent">
                        <Bell className="w-6 h-6" />
                        <span>Push-уведомления</span>
                      </Button>
                      <Button variant="outline" className="h-20 flex flex-col gap-2 bg-transparent">
                        <Database className="w-6 h-6" />
                        <span>Внешняя CRM</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Безопасность */}
              <TabsContent value="security" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Настройки безопасности</CardTitle>
                    <CardDescription>Управление доступом и защитой данных</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Двухфакторная аутентификация</Label>
                        <p className="text-sm text-muted-foreground">Дополнительная защита учетных записей</p>
                      </div>
                      <Switch
                        checked={settings.twoFactorAuth}
                        onCheckedChange={(v) => updateSettingLocal("twoFactorAuth", v)}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Автоматическое резервное копирование</Label>
                        <p className="text-sm text-muted-foreground">Ежедневное создание резервных копий данных</p>
                      </div>
                      <Switch
                        checked={settings.autoBackup}
                        onCheckedChange={(v) => updateSettingLocal("autoBackup", v)}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Логирование действий пользователей</Label>
                        <p className="text-sm text-muted-foreground">Ведение журнала всех действий в системе</p>
                      </div>
                      <Switch
                        checked={settings.actionLogging}
                        onCheckedChange={(v) => updateSettingLocal("actionLogging", v)}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-yellow-500" />
                      Системные предупреждения
                    </CardTitle>
                    <CardDescription>Важные уведомления о безопасности</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <p className="text-sm text-yellow-800">
                          Рекомендуется обновить пароли администраторов (последнее обновление: 3 месяца назад)
                        </p>
                      </div>
                      <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                        <p className="text-sm text-green-800">
                          Резервное копирование выполнено успешно (15.01.2024 в 03:00)
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Пользователи */}
              <TabsContent value="users" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Управление пользователями</CardTitle>
                    <CardDescription>Настройка ролей и прав доступа</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">Управление пользователями осуществляется через страницу Сотрудники.</p>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Уведомления */}
              <TabsContent value="notifications" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Настройки уведомлений</CardTitle>
                    <CardDescription>Конфигурация системы оповещений</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Уведомления о новых заказах</Label>
                        <p className="text-sm text-muted-foreground">Звуковое/визуальное оповещение при создании заказа</p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Уведомления об изменении статуса</Label>
                        <p className="text-sm text-muted-foreground">Оповещение о смене статусов заказов</p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Ежедневная сводка</Label>
                        <p className="text-sm text-muted-foreground">Отправка ежедневного отчёта на email</p>
                      </div>
                      <Switch />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Внешний вид */}
              <TabsContent value="appearance" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Настройки внешнего вида</CardTitle>
                    <CardDescription>Персонализация интерфейса системы</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Переключение тёмной/светлой темы доступно через иконку в панели заголовка.
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
            )}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
