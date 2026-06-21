"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  BarChart3,
  Package,
  ShoppingCart,
  Users,
  DollarSign,
  Settings,
  Menu,
  X,
  Home,
  Percent,
  Globe,
  Receipt,
  Flower,
  Calendar,
  Warehouse,
  Truck,
  Leaf,
  TrendingUp,
  ClipboardCheck,
  LogOut,
  Shield,
  User,
  Bell,
  Briefcase,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/use-auth"

// Роли: ADMIN — всё, MANAGER — заказы/склад/сотрудники/аналитика, CASHIER — POS/заказы
export const navigation = [
  { name: "Главная", href: "/", icon: Home, roles: ["ADMIN", "MANAGER", "CASHIER", "FLORIST"] },
  { name: "Букеты (Товары)", href: "/products", icon: Flower, roles: ["ADMIN", "MANAGER"] },
  { name: "Сырьё (Склад)", href: "/inventory", icon: Leaf, roles: ["ADMIN", "MANAGER"] },
  { name: "Закупки", href: "/procurement", icon: Truck, roles: ["ADMIN", "MANAGER"] },
  { name: "Производство", href: "/production", icon: ClipboardCheck, roles: ["ADMIN", "MANAGER"] },
  { name: "Заказы", href: "/orders", icon: ShoppingCart, roles: ["ADMIN", "MANAGER", "CASHIER"] },
  { name: "Мои заказы", href: "/my-orders", icon: Briefcase, roles: ["FLORIST"] },
  { name: "Сотрудники", href: "/employees", icon: Users, roles: ["ADMIN", "MANAGER"] },
  { name: "Учётки", href: "/users", icon: User, roles: ["ADMIN"] },
  { name: "Финансы", href: "/finance", icon: DollarSign, roles: ["ADMIN"] },
  { name: "Скидки", href: "/discounts", icon: Percent, roles: ["ADMIN", "MANAGER"] },
  { name: "Конструктор букетов", href: "/bouquet-builder", icon: Package, roles: ["ADMIN", "MANAGER"] },
  { name: "Календарь свежести", href: "/freshness", icon: Calendar, roles: ["ADMIN", "MANAGER"] },
  { name: "Уведомления", href: "/notifications", icon: Bell, roles: ["ADMIN", "MANAGER"] },
  { name: "Касса", href: "/pos", icon: Receipt, roles: ["ADMIN", "MANAGER", "CASHIER"] },
  { name: "Аналитика", href: "/analytics", icon: BarChart3, roles: ["ADMIN", "MANAGER"] },
  { name: "Прогнозирование", href: "/forecast", icon: TrendingUp, roles: ["ADMIN", "MANAGER"] },
  { name: "Журнал аудита", href: "/audit", icon: Shield, roles: ["ADMIN"] },
  { name: "Настройки", href: "/settings", icon: Settings, roles: ["ADMIN"] },
]

export const roleLabels: Record<string, string> = {
  ADMIN: "Администратор",
  MANAGER: "Менеджер",
  CASHIER: "Кассир",
  FLORIST: "Флорист",
}

export const roleColors: Record<string, string> = {
  ADMIN: "text-purple-600 dark:text-purple-400",
  MANAGER: "text-blue-600 dark:text-blue-400",
  CASHIER: "text-green-600 dark:text-green-400",
  FLORIST: "text-pink-600 dark:text-pink-400",
}

export function DashboardSidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuth()

  const handleLogout = async () => {
    await logout()
    router.push('/login')
  }

  // Фильтруем навигацию по роли пользователя
  const filteredNavigation = navigation.filter(item =>
    !user?.role || item.roles.includes(user.role)
  )

  return (
    <aside
      className={cn(
        "hidden lg:flex bg-sidebar border-r border-sidebar-border transition-all duration-300 flex-col shrink-0 lg:sticky lg:top-0 lg:h-screen",
        isCollapsed ? "w-16" : "w-64",
      )}
    >
      <div className="flex h-16 items-center px-4 border-b border-sidebar-border">
        <Button variant="ghost" size="icon" onClick={() => setIsCollapsed(!isCollapsed)} className="mr-2">
          {isCollapsed ? <Menu className="h-5 w-5" /> : <X className="h-5 w-5" />}
        </Button>
        {!isCollapsed && (
          <div className="flex items-center gap-2">
            <span className="font-bold text-xl tracking-wide text-primary">LAVANDA</span>
          </div>
        )}
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {filteredNavigation.map((item) => {
          const isActive = pathname === item.href
          const content = (
            <Button
              variant={isActive ? "secondary" : "ghost"}
              className={cn("w-full justify-start gap-3", isCollapsed && "px-2")}
            >
              <item.icon className="h-5 w-5 flex-shrink-0" />
              {!isCollapsed && <span>{item.name}</span>}
            </Button>
          )

          if (item.href === "#") {
            return <div key={item.name}>{content}</div>
          }

          return (
            <Link key={item.name} href={item.href}>
              {content}
            </Link>
          )
        })}
      </nav>

      {/* Блок пользователя */}
      <div className="border-t border-sidebar-border p-4">
        {user && !isCollapsed && (
          <div className="mb-3 px-2">
            <div className="flex items-center gap-2 mb-1">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium truncate">{user.fullName}</span>
            </div>
            <div className="flex items-center gap-1.5 ml-6">
              <Shield className="h-3 w-3" />
              <span className={cn("text-xs font-medium", roleColors[user.role] || "text-muted-foreground")}>
                {roleLabels[user.role] || user.role}
              </span>
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          onClick={handleLogout}
          className={cn("w-full justify-start gap-3 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20", isCollapsed && "px-2")}
        >
          <LogOut className="h-5 w-5 flex-shrink-0" />
          {!isCollapsed && <span>Выход</span>}
        </Button>
      </div>
    </aside>
  )
}
