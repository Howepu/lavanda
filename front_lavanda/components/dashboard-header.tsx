"use client"

import { useState } from "react"
import { Bell, Search, Settings, User, Wifi, WifiOff, CheckCheck, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useWebSocket, WsNotification } from "@/hooks/use-websocket"

// ═══ Цвета по severity уведомлений ═══
const severityColors: Record<string, string> = {
  INFO: "bg-blue-500/10 text-blue-600 border-blue-200",
  SUCCESS: "bg-green-500/10 text-green-600 border-green-200",
  WARNING: "bg-yellow-500/10 text-yellow-700 border-yellow-200",
  ERROR: "bg-red-500/10 text-red-600 border-red-200",
}

const severityDot: Record<string, string> = {
  INFO: "bg-blue-500",
  SUCCESS: "bg-green-500",
  WARNING: "bg-yellow-500",
  ERROR: "bg-red-500",
}

function formatTimeAgo(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "только что"
  if (mins < 60) return `${mins} мин. назад`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} ч. назад`
  return `${Math.floor(hours / 24)} дн. назад`
}

export function DashboardHeader() {
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  // ═══ WebSocket real-time уведомления ═══
  const {
    connected,
    notifications,
    unreadCount,
    markAllRead,
    markAsRead,
    clearNotifications,
  } = useWebSocket()

  const handleNotifications = () => {
    setIsNotificationsOpen(true)
  }

  const handleSettings = () => {
    setIsSettingsOpen(true)
  }

  const handleLogout = () => {
    alert("Выход из системы")
  }

  return (
    <>
      <header className="border-b bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/50">
        <div className="flex h-16 items-center px-6 gap-4">
          <div className="flex-1 flex items-center gap-4">
            <div className="relative max-w-md flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input placeholder="Поиск по системе..." className="pl-10 bg-background" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* ═══ Индикатор WebSocket-подключения ═══ */}
            <div className="flex items-center gap-1 text-xs text-muted-foreground mr-2">
              {connected ? (
                <Wifi className="h-3.5 w-3.5 text-green-500" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-red-400" />
              )}
            </div>

            {/* ═══ Кнопка уведомлений с бейджем ═══ */}
            <Button variant="ghost" size="icon" className="relative" onClick={handleNotifications}>
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-[10px] font-bold"
                >
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Badge>
              )}
            </Button>

            <Button variant="ghost" size="icon" onClick={handleSettings}>
              <Settings className="h-5 w-5" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Мой аккаунт</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>Профиль</DropdownMenuItem>
                <DropdownMenuItem onClick={handleSettings}>Настройки</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>Выйти</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* ═══ Диалог уведомлений — WebSocket-driven ═══ */}
      <Dialog open={isNotificationsOpen} onOpenChange={setIsNotificationsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle>Уведомления</DialogTitle>
                <DialogDescription>
                  Real-time уведомления через WebSocket
                  {connected ? (
                    <span className="ml-2 text-green-600">● подключено</span>
                  ) : (
                    <span className="ml-2 text-red-400">● отключено</span>
                  )}
                </DialogDescription>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={markAllRead}
                  disabled={unreadCount === 0}
                  title="Прочитать все"
                >
                  <CheckCheck className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearNotifications}
                  disabled={notifications.length === 0}
                  title="Очистить"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </DialogHeader>

          <ScrollArea className="max-h-[400px]">
            <div className="space-y-2">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <Bell className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  <p>Нет уведомлений</p>
                  <p className="text-xs mt-1">
                    Новые уведомления появятся здесь в реальном времени
                  </p>
                </div>
              ) : (
                notifications.map((n: WsNotification) => (
                  <div
                    key={n.id}
                    onClick={() => markAsRead(n.id)}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      severityColors[n.severity] || severityColors.INFO
                    } ${!n.read ? "ring-1 ring-primary/30" : "opacity-70"}`}
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                          !n.read ? (severityDot[n.severity] || severityDot.INFO) : "bg-transparent"
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{n.title}</p>
                        <p className="text-xs mt-0.5 line-clamp-2">{n.message}</p>
                        <p className="text-[10px] mt-1 opacity-60">
                          {formatTimeAgo(n.timestamp)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Быстрые настройки</DialogTitle>
            <DialogDescription>Основные настройки системы</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span>Темная тема</span>
              <Button variant="outline" size="sm">
                Переключить
              </Button>
            </div>
            <div className="flex items-center justify-between">
              <span>Уведомления</span>
              <Button variant="outline" size="sm">
                Настроить
              </Button>
            </div>
            <div className="flex items-center justify-between">
              <span>Язык интерфейса</span>
              <Button variant="outline" size="sm">
                Русский
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
