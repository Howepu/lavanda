"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { useProducts, useProductsPaged } from "@/hooks/use-inventory"
import { Loader2 } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

// Fallback mock inventory data
const MOCK_INVENTORY = [
  { name: "Розы", current: 245, max: 300, percentage: 82 },
  { name: "Тюльпаны", current: 156, max: 200, percentage: 78 },
  { name: "Лилии", current: 89, max: 150, percentage: 59 },
  { name: "Хризантемы", current: 234, max: 250, percentage: 94 },
  { name: "Гвоздики", current: 67, max: 100, percentage: 67 },
]

export function InventoryOverview() {
  const { data: productsData, loading, error } = useProductsPaged({ page: 0, size: 10 })

  // Transform products to inventory format or use mock data
  const inventory = error || !productsData?.content ? MOCK_INVENTORY : productsData.content.slice(0, 5).map(product => {
    const current = product.quantity || 0
    const max = (product.quantity || 0) + 50 // Estimate max stock
    const percentage = max > 0 ? Math.round((current / max) * 100) : 0
    return {
      name: product.name,
      current,
      max,
      percentage,
    }
  })

  // Fallback to mock if no products
  const displayInventory = inventory.length > 0 ? inventory : MOCK_INVENTORY

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Остатки товаров</CardTitle>
        <Link href="/inventory">
          <Button variant="outline" size="sm">
            Все товары
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          displayInventory.map((item) => (
            <div key={item.name} className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{item.name}</span>
                <span className="text-muted-foreground">
                  {item.current}/{item.max}
                </span>
              </div>
              <Progress 
                value={item.percentage} 
                className={`h-2 ${item.percentage < 30 ? '[&>div]:bg-red-500' : item.percentage < 60 ? '[&>div]:bg-yellow-500' : ''}`} 
              />
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
