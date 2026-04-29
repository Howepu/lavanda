"use client"

import { useState, useEffect, useCallback } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Shield, Activity, Filter, ChevronLeft, ChevronRight, BarChart3, Eye } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import * as auditApi from "@/lib/api/audit"
import type { AuditLogDto, AuditPage, AuditStats, AuditFilters } from "@/lib/api/audit"

// ═══ Цвета для действий ═══
const actionColors: Record<string, string> = {
  CREATE: "bg-green-500/10 text-green-700 border-green-200",
  UPDATE: "bg-blue-500/10 text-blue-700 border-blue-200",
  DELETE: "bg-red-500/10 text-red-700 border-red-200",
  STATUS_CHANGE: "bg-yellow-500/10 text-yellow-700 border-yellow-200",
  LOGIN: "bg-purple-500/10 text-purple-700 border-purple-200",
}

const actionLabels: Record<string, string> = {
  CREATE: "Создание",
  UPDATE: "Обновление",
  DELETE: "Удаление",
  STATUS_CHANGE: "Смена статуса",
  LOGIN: "Вход",
}

const entityLabels: Record<string, string> = {
  ORDER: "Заказ",
  PRODUCT: "Товар",
  BOUQUET: "Букет",
  EMPLOYEE: "Сотрудник",
  DISCOUNT: "Скидка",
  SETTINGS: "Настройки",
}

function formatDate(ts: string): string {
  return new Date(ts).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
}

export default function AuditPage() {
  const [data, setData] = useState<AuditPage | null>(null)
  const [stats, setStats] = useState<AuditStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedLog, setSelectedLog] = useState<AuditLogDto | null>(null)

  const [filters, setFilters] = useState<AuditFilters>({
    page: 0,
    size: 15,
  })

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const [logsResult, statsResult] = await Promise.all([
        auditApi.getAuditLogs(filters),
        auditApi.getAuditStats(),
      ])
      setData(logsResult)
      setStats(statsResult)
    } catch (err) {
      console.error("Ошибка загрузки аудит-логов:", err)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return (
    <ProtectedRoute allowedRoles={["ADMIN"]}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 overflow-x-hidden px-4 py-4 space-y-4 sm:px-6 sm:py-6 sm:space-y-6">
            {/* ═══ Заголовок ═══ */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold flex items-center gap-2">
                  <Shield className="h-8 w-8" />
                  Журнал аудита
                </h1>
                <p className="text-muted-foreground">
                  Автоматическое логирование всех действий через Spring AOP
                </p>
              </div>
              <Button variant="outline" onClick={fetchData}>
                <Activity className="h-4 w-4 mr-2" />
                Обновить
              </Button>
            </div>

            {/* ═══ Статистика ═══ */}
            {stats && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <Card>
                  <CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold">{stats.total}</p>
                    <p className="text-xs text-muted-foreground">Всего записей</p>
                  </CardContent>
                </Card>
                {Object.entries(stats.byAction).map(([action, count]) => (
                  <Card key={action}>
                    <CardContent className="p-4 text-center">
                      <p className="text-2xl font-bold">{count}</p>
                      <p className="text-xs text-muted-foreground">
                        {actionLabels[action] || action}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* ═══ Фильтры ═══ */}
            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Filter className="h-4 w-4" />
                  Фильтры
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <Label className="text-xs">Тип сущности</Label>
                    <Select
                      value={filters.entityType || "all"}
                      onValueChange={(v) =>
                        setFilters((p) => ({ ...p, entityType: v === "all" ? null : v, page: 0 }))
                      }
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Все</SelectItem>
                        <SelectItem value="ORDER">Заказы</SelectItem>
                        <SelectItem value="PRODUCT">Товары</SelectItem>
                        <SelectItem value="BOUQUET">Букеты</SelectItem>
                        <SelectItem value="EMPLOYEE">Сотрудники</SelectItem>
                        <SelectItem value="SETTINGS">Настройки</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Действие</Label>
                    <Select
                      value={filters.action || "all"}
                      onValueChange={(v) =>
                        setFilters((p) => ({ ...p, action: v === "all" ? null : v, page: 0 }))
                      }
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Все</SelectItem>
                        <SelectItem value="CREATE">Создание</SelectItem>
                        <SelectItem value="UPDATE">Обновление</SelectItem>
                        <SelectItem value="DELETE">Удаление</SelectItem>
                        <SelectItem value="STATUS_CHANGE">Смена статуса</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Пользователь</Label>
                    <Input
                      placeholder="Имя пользователя"
                      value={filters.username || ""}
                      onChange={(e) =>
                        setFilters((p) => ({
                          ...p,
                          username: e.target.value || null,
                          page: 0,
                        }))
                      }
                    />
                  </div>
                  <div className="flex items-end">
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => setFilters({ page: 0, size: 15 })}
                    >
                      Сбросить
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* ═══ Таблица логов ═══ */}
            <Card>
              <CardContent className="p-0">
                <ScrollArea className="w-full">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[160px]">Дата и время</TableHead>
                        <TableHead>Действие</TableHead>
                        <TableHead>Сущность</TableHead>
                        <TableHead>ID</TableHead>
                        <TableHead>Пользователь</TableHead>
                        <TableHead>Сервис</TableHead>
                        <TableHead className="w-[60px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                            Загрузка...
                          </TableCell>
                        </TableRow>
                      ) : !data || data.content.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                            <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-30" />
                            Нет записей аудита
                          </TableCell>
                        </TableRow>
                      ) : (
                        data.content.map((log) => (
                          <TableRow key={log.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedLog(log)}>
                            <TableCell className="text-xs font-mono">
                              {formatDate(log.timestamp)}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={actionColors[log.action] || ""}
                              >
                                {actionLabels[log.action] || log.action}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm">
                              {entityLabels[log.entityType] || log.entityType}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {log.entityId}
                            </TableCell>
                            <TableCell className="text-sm">{log.username}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {log.serviceName}
                            </TableCell>
                            <TableCell>
                              <Button variant="ghost" size="icon" className="h-7 w-7">
                                <Eye className="h-3.5 w-3.5" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </ScrollArea>

                {/* ═══ Пагинация ═══ */}
                {data && data.totalPages > 1 && (
                  <div className="flex items-center justify-between p-4 border-t">
                    <p className="text-sm text-muted-foreground">
                      Стр. {data.number + 1} из {data.totalPages} ({data.totalElements} записей)
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={data.number === 0}
                        onClick={() => setFilters((p) => ({ ...p, page: (p.page ?? 0) - 1 }))}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={data.number >= data.totalPages - 1}
                        onClick={() => setFilters((p) => ({ ...p, page: (p.page ?? 0) + 1 }))}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </main>
        </div>
      </div>

      {/* ═══ Диалог с деталями лога ═══ */}
      <Dialog open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Детали аудит-записи #{selectedLog?.id}</DialogTitle>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium text-muted-foreground">Действие</p>
                  <Badge variant="outline" className={actionColors[selectedLog.action] || ""}>
                    {actionLabels[selectedLog.action] || selectedLog.action}
                  </Badge>
                </div>
                <div>
                  <p className="font-medium text-muted-foreground">Сущность</p>
                  <p>{entityLabels[selectedLog.entityType] || selectedLog.entityType} #{selectedLog.entityId}</p>
                </div>
                <div>
                  <p className="font-medium text-muted-foreground">Пользователь</p>
                  <p>{selectedLog.username}</p>
                </div>
                <div>
                  <p className="font-medium text-muted-foreground">Дата</p>
                  <p>{formatDate(selectedLog.timestamp)}</p>
                </div>
                <div>
                  <p className="font-medium text-muted-foreground">IP-адрес</p>
                  <p className="font-mono">{selectedLog.ipAddress || "—"}</p>
                </div>
                <div>
                  <p className="font-medium text-muted-foreground">Сервис</p>
                  <p>{selectedLog.serviceName}</p>
                </div>
              </div>
              {selectedLog.description && (
                <div>
                  <p className="font-medium text-muted-foreground text-sm mb-1">Описание</p>
                  <p className="text-sm">{selectedLog.description}</p>
                </div>
              )}
              {selectedLog.newValue && (
                <div>
                  <p className="font-medium text-muted-foreground text-sm mb-1">Новое значение</p>
                  <ScrollArea className="h-[200px]">
                    <pre className="text-xs bg-muted p-3 rounded-lg overflow-auto">
                      {(() => {
                        try {
                          return JSON.stringify(JSON.parse(selectedLog.newValue), null, 2)
                        } catch {
                          return selectedLog.newValue
                        }
                      })()}
                    </pre>
                  </ScrollArea>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  )
}
