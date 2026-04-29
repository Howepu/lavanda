"use client"

import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2, RefreshCw, Bell, Mail, Send, Smartphone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useNotifications } from "@/hooks/use-notifications"
import { NotificationChannel, NotificationStatus } from "@/lib/api/notifications"

const STATUS_LABELS: Record<string, string> = {
  'PENDING': 'В очереди',
  'SENT': 'Отправлено',
  'FAILED': 'Ошибка',
}

const CHANNEL_ICONS: Record<string, any> = {
  'EMAIL': Mail,
  'TELEGRAM': Send,
  'SMS': Smartphone,
}

export default function NotificationsPage() {
  const {
    data,
    loading,
    page, setPage,
    channel, setChannel,
    status, setStatus,
    refetch
  } = useNotifications(0, 20)

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          <DashboardHeader />
          <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
            <div className="mx-auto max-w-6xl space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Уведомления</h1>
                  <p className="text-muted-foreground mt-1">История рассылки событий системы</p>
                </div>
                <Button onClick={refetch} variant="outline" className="gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Обновить
                </Button>
              </div>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FilterIcon className="h-5 w-5" /> Фильтры
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-4">
                  <Select value={channel || "ALL"} onValueChange={(v) => setChannel(v === "ALL" ? undefined : v as NotificationChannel)}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Все каналы" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Все каналы</SelectItem>
                      <SelectItem value="EMAIL">Email</SelectItem>
                      <SelectItem value="TELEGRAM">Telegram</SelectItem>
                      <SelectItem value="SMS">SMS</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Select value={status || "ALL"} onValueChange={(v) => setStatus(v === "ALL" ? undefined : v as NotificationStatus)}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Любой статус" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Любой статус</SelectItem>
                      <SelectItem value="PENDING">В очереди</SelectItem>
                      <SelectItem value="SENT">Отправлено</SelectItem>
                      <SelectItem value="FAILED">Провалено</SelectItem>
                    </SelectContent>
                  </Select>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-0">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center p-12 text-muted-foreground">
                      <Loader2 className="h-8 w-8 animate-spin mb-4" />
                      <p>Загрузка уведомлений...</p>
                    </div>
                  ) : !data || data.content.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-muted-foreground">
                      <Bell className="h-12 w-12 mb-4 opacity-20" />
                      <p>Нет уведомлений по заданным критериям.</p>
                    </div>
                  ) : (
                    <div className="divide-y">
                      {data.content.map((item) => {
                        const Icon = CHANNEL_ICONS[item.channel] || Bell
                        return (
                          <div key={item.id} className="p-4 sm:p-6 hover:bg-muted/50 transition-colors flex flex-col md:flex-row gap-4">
                            <div className="mt-1">
                              <div className="bg-primary/10 p-2 rounded-full text-primary">
                                <Icon className="h-5 w-5" />
                              </div>
                            </div>
                            <div className="flex-1 space-y-2">
                              <div className="flex items-start justify-between">
                                <div>
                                  <h3 className="font-semibold text-lg leading-none">{item.subject}</h3>
                                  <p className="text-sm text-muted-foreground mt-1">
                                    Отправлено на <strong>{item.recipient}</strong> • Канал: {item.channel}
                                  </p>
                                </div>
                                <Badge 
                                  variant={item.status === 'SENT' ? 'default' : item.status === 'FAILED' ? 'destructive' : 'secondary'}
                                  className="ml-2 whitespace-nowrap"
                                >
                                  {STATUS_LABELS[item.status] || item.status}
                                </Badge>
                              </div>
                              <div className="bg-muted p-3 text-sm rounded-md whitespace-pre-wrap font-mono relative">
                                {item.body}
                                {item.status === 'FAILED' && item.errorMessage && (
                                  <p className="text-destructive mt-3 text-xs border-t border-destructive/20 pt-2">
                                    <strong>Ошибка:</strong> {item.errorMessage} (Попыток: {item.attempts})
                                  </p>
                                )}
                              </div>
                              <div className="text-xs text-muted-foreground flex gap-4">
                                <span>Событие: {item.eventId}</span>
                                <span>Создано: {new Date(item.createdAt).toLocaleString('ru-RU')}</span>
                                {item.sentAt && <span>Отправлено: {new Date(item.sentAt).toLocaleString('ru-RU')}</span>}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {data && data.content.length > 0 && (
                     <div className="p-4 flex items-center justify-between border-t border-border">
                       <span className="text-sm text-muted-foreground">
                         Страница {page + 1}
                       </span>
                       <div className="flex gap-2">
                         <Button 
                           variant="outline" 
                           disabled={page === 0} 
                           onClick={() => setPage(p => Math.max(0, p - 1))}
                         >
                           Назад
                         </Button>
                         <Button 
                           variant="outline" 
                           disabled={data.content.length < 20} 
                           onClick={() => setPage(p => p + 1)}
                         >
                           Вперед
                         </Button>
                       </div>
                     </div>
                  )}
                </CardContent>
              </Card>
              
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}

function FilterIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  )
}
