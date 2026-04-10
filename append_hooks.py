import json
import os

TYPES_PATH = r"d:\lavanda\front_lavanda\lib\api\types.ts"
ORDERS_API_PATH = r"d:\lavanda\front_lavanda\lib\api\orders.ts"
USE_ORDERS_PATH = r"d:\lavanda\front_lavanda\hooks\use-orders.ts"

types_append = """
export interface ShiftDto {
  id: number
  shiftStatus: 'OPEN' | 'CLOSED'
  openedAt: string
  closedAt: string | null
  cashierName: string | null
  totalSales: number
  totalOrders: number
  cashAmount: number
  cardAmount: number
}
"""

orders_append = """
// ==================== Shift API endpoints ====================
export async function getCurrentShift(): Promise<ShiftDto | null> {
  const response = await fetch(`${API_URL}/shifts/current`)
  if (response.status === 404) return null
  if (!response.ok) throw new Error('Failed to fetch current shift')
  return response.json()
}

export async function openShift(): Promise<ShiftDto> {
  const response = await fetch(`${API_URL}/shifts/open`, { method: 'POST' })
  if (!response.ok) throw new Error('Failed to open shift')
  return response.json()
}

export async function closeShift(): Promise<ShiftDto> {
  const response = await fetch(`${API_URL}/shifts/close`, { method: 'POST' })
  if (!response.ok) throw new Error('Failed to close shift')
  return response.json()
}

export async function getXReport(): Promise<ShiftDto> {
  const response = await fetch(`${API_URL}/shifts/x-report`)
  if (!response.ok) throw new Error('Failed to fetch X report')
  return response.json()
}
"""

use_orders_append = """
// ==================== Shift Hooks ====================
export function useCurrentShift() {
  const [data, setData] = useState<ShiftDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await ordersApi.getCurrentShift()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch current shift'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

export function useShiftMutations(onSuccess?: () => void) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const openShift = async () => {
    try {
      setLoading(true)
      const result = await ordersApi.openShift()
      onSuccess?.()
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to open shift'))
      return null
    } finally {
      setLoading(false)
    }
  }

  const closeShift = async () => {
    try {
      setLoading(true)
      const result = await ordersApi.closeShift()
      onSuccess?.()
      return result
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to close shift'))
      return null
    } finally {
      setLoading(false)
    }
  }

  return { loading, error, openShift, closeShift }
}
"""

with open(TYPES_PATH, "r", encoding="utf-8") as f:
    types_content = f.read()
if "interface ShiftDto" not in types_content:
    with open(TYPES_PATH, "a", encoding="utf-8") as f:
        f.write(types_append)

with open(ORDERS_API_PATH, "r", encoding="utf-8") as f:
    orders_content = f.read()
if "getCurrentShift" not in orders_content:
    with open(ORDERS_API_PATH, "a", encoding="utf-8") as f:
        f.write(orders_append)

with open(USE_ORDERS_PATH, "r", encoding="utf-8") as f:
    use_orders_content = f.read()

# Make sure ShiftDto is imported in use_orders.ts
if "ShiftDto" not in use_orders_content:
    use_orders_content = use_orders_content.replace(
        "import { OrderDto, Page, OrderStatus, OrderStatisticsDto, CreateOrderRequest, UpdateOrderStatusRequest } from '@/lib/api/types'",
        "import { OrderDto, Page, OrderStatus, OrderStatisticsDto, CreateOrderRequest, UpdateOrderStatusRequest, ShiftDto } from '@/lib/api/types'"
    )
    with open(USE_ORDERS_PATH, "w", encoding="utf-8") as f:
        f.write(use_orders_content)

if "useCurrentShift" not in use_orders_content:
    with open(USE_ORDERS_PATH, "a", encoding="utf-8") as f:
        f.write(use_orders_append)
