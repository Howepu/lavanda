"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Bell, CheckCheck, Menu, Search, Settings, Trash2, User, Wifi, WifiOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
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
import { useAuth } from "@/hooks/use-auth"
import { cn } from "@/lib/utils"
import { navigation, roleColors, roleLabels } from "@/components/dashboard-sidebar"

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
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuth()

  const {
    connected,
    notifications,
    unreadCount,
    markAllRead,
    markAsRead,
    clearNotifications,
  } = useWebSocket()

  const filteredNavigation = navigation.filter((item) => !user?.role || item.roles.includes(user.role))

  const handleNotifications = () => {
    setIsNotificationsOpen(true)
  }

  const handleSettings = () => {
    setIsSettingsOpen(true)
  }

  const handleLogout = async () => {
    await logout()
    router.push("/login")
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-card/80 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 lg:hidden"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Открыть меню"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <div className="flex flex-col leading-tight lg:hidden">
              <span className="text-sm font-bold tracking-wide text-primary">LAVANDA</span>
              <span className="text-[11px] text-muted-foreground">ERP</span>
            </div>

            <div className="relative hidden min-w-0 max-w-md flex-1 md:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transform text-muted-foreground" />
              <Input placeholder="Поиск по системе..." className="bg-background pl-10" />
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <div className="mr-2 hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
              {connected ? (
                <Wifi className="h-3.5 w-3.5 text-green-500" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-red-400" />
              )}
            </div>

            <Button variant="ghost" size="icon" className="relative" onClick={handleNotifications}>
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center p-0 text-[10px] font-bold"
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

      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetContent side="left" className="w-[min(88vw,340px)] p-0">
          <div className="flex h-full flex-col">
            <SheetHeader className="border-b px-4 py-4 text-left">
              <SheetTitle className="text-lg">LAVANDA</SheetTitle>
              <SheetDescription>Меню и навигация</SheetDescription>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto px-3 py-3">
              <div className="space-y-1">
                {filteredNavigation.map((item) => {
                  const isActive = pathname === item.href

                  return (
                    <Button
                      key={item.name}
                      asChild
                      variant={isActive ? "secondary" : "ghost"}
                      className="h-10 w-full justify-start gap-3 px-3"
                    >
                      <Link href={item.href} onClick={() => setIsMobileMenuOpen(false)}>
                        <item.icon className="h-4 w-4 shrink-0" />
                        <span>{item.name}</span>
                      </Link>
                    </Button>
                  )
                })}
              </div>
            </div>

            {user && (
              <div className="border-t px-4 py-4">
                <div className="mb-3 space-y-1">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="truncate text-sm font-medium">{user.fullName}</span>
                  </div>
                  <div className="flex items-center gap-1.5 pl-6">
                    <span className={cn("text-xs font-medium", roleColors[user.role] || "text-muted-foreground")}>
                      {roleLabels[user.role] || user.role}
                    </span>
                  </div>
                </div>

                <Button
                  variant="ghost"
                  className="w-full justify-start gap-3 text-red-500 hover:text-red-600"
                  onClick={handleLogout}
                >
                  <User className="h-4 w-4 opacity-0" />
                  <span>Выйти</span>
                </Button>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={isNotificationsOpen} onOpenChange={setIsNotificationsOpen}>
        <DialogContent className="w-[min(92vw,36rem)] max-w-lg">
          <DialogHeader>
            <div className="flex items-center justify-between gap-3">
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
                <Button variant="ghost" size="sm" onClick={markAllRead} disabled={unreadCount === 0} title="Прочитать все">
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
                  <Bell className="mx-auto mb-2 h-8 w-8 opacity-30" />
                  <p>Нет уведомлений</p>
                  <p className="mt-1 text-xs">Новые уведомления появятся здесь в реальном времени</p>
                </div>
              ) : (
                notifications.map((n: WsNotification) => (
                  <div
                    key={n.id}
                    onClick={() => markAsRead(n.id)}
                    className={`cursor-pointer rounded-lg border p-3 transition-colors ${severityColors[n.severity] || severityColors.INFO} ${!n.read ? "ring-1 ring-primary/30" : "opacity-70"}`}
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${!n.read ? (severityDot[n.severity] || severityDot.INFO) : "bg-transparent"}`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{n.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs">{n.message}</p>
                        <p className="mt-1 text-[10px] opacity-60">{formatTimeAgo(n.timestamp)}</p>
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
        <DialogContent className="w-[min(92vw,32rem)]">
          <DialogHeader>
            <DialogTitle>Быстрые настройки</DialogTitle>
            <DialogDescription>Основные настройки системы</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span>Темная тема</span>
              <Button variant="outline" size="sm">
                Переключить
              </Button>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span>Уведомления</span>
              <Button variant="outline" size="sm">
                Настроить
              </Button>
            </div>
            <div className="flex items-center justify-between gap-3">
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
