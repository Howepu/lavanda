"use client"

import type { ReactNode } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { cn } from "@/lib/utils"

interface DashboardShellProps {
  children: ReactNode
  allowedRoles?: string[]
  className?: string
}

export function DashboardShell({ children, allowedRoles, className }: DashboardShellProps) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <div className="min-h-[100dvh] bg-background lg:flex">
        <DashboardSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <DashboardHeader />
          <main
            className={cn(
              "min-w-0 flex-1 overflow-x-hidden px-3 py-4 space-y-4 sm:px-6 sm:py-6 sm:space-y-6",
              className,
            )}
          >
            {children}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}

export default DashboardShell