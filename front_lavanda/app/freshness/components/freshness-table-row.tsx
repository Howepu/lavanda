"use client"

import { memo, useCallback } from "react"
import Link from "next/link"
import { Trash2, Tag, Sparkles, History as HistoryIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { FreshnessCalendarDto } from "@/lib/api/types"

interface FreshnessTableRowProps {
  item: FreshnessCalendarDto
  traceLoading: boolean
  mutationLoading: boolean
  onLoadTrace: (id: number) => void
  onApplyDiscount: (id: number, name: string) => void
  onApplyMlDiscount: (id: number, name: string) => void
  onWriteOff: (id: number, name: string) => void
  getStatusColor: (status: string) => string
  getStatusText: (status: string) => string
}

const FreshnessTableRow = memo(function FreshnessTableRow({
  item,
  traceLoading,
  mutationLoading,
  onLoadTrace,
  onApplyDiscount,
  onApplyMlDiscount,
  onWriteOff,
  getStatusColor,
  getStatusText,
}: FreshnessTableRowProps) {
  const freshness = item.freshnessPercentage || 0
  const freshnessColor = freshness > 70 ? 'text-green-700' : freshness > 40 ? 'text-yellow-700' : freshness > 10 ? 'text-orange-700' : 'text-red-700'

  const handleLoadTrace = useCallback(() => {
    if (!item.id || traceLoading) return
    onLoadTrace(item.id)
  }, [item.id, traceLoading, onLoadTrace])

  const handleApplyDiscount = useCallback(() => {
    if (mutationLoading || !item.id) return
    onApplyDiscount(item.id, item.flowerName || '')
  }, [item.id, item.flowerName, mutationLoading, onApplyDiscount])

  const handleApplyMlDiscount = useCallback(() => {
    if (mutationLoading || !item.id) return
    onApplyMlDiscount(item.id, item.flowerName || '')
  }, [item.id, item.flowerName, mutationLoading, onApplyMlDiscount])

  const handleWriteOff = useCallback(() => {
    if (mutationLoading || !item.id) return
    onWriteOff(item.id, item.flowerName || '')
  }, [item.id, item.flowerName, mutationLoading, onWriteOff])

  return (
    <tr className="border-b last:border-0 hover:bg-muted/20">
      <td className="p-2 font-mono text-xs">
        <Link
          href={`/inventory/batch/${encodeURIComponent(item.batchNumber)}`}
          className="text-purple-700 hover:underline"
        >
          {item.batchNumber}
        </Link>
      </td>
      <td className="p-2">{item.quantity} шт</td>
      <td className="p-2">{new Date(item.deliveryDate).toLocaleDateString("ru-RU")}</td>
      <td className="p-2">{new Date(item.expiryDate).toLocaleDateString("ru-RU")}</td>
      <td className="p-2">
        <div className="flex items-center gap-2">
          <Progress value={freshness} className="h-1.5 w-16" />
          <span className={`font-bold ${freshnessColor}`}>{freshness}%</span>
        </div>
      </td>
      <td className="p-2">
        <Badge className={`${getStatusColor(item.freshnessStatus)} border text-xs`}>
          {getStatusText(item.freshnessStatus)}
        </Badge>
      </td>
      <td className="p-2">
        {(item.discountPercentage ?? 0) > 0
          ? <Badge className="bg-green-100 text-green-800 text-xs">−{item.discountPercentage}%</Badge>
          : <span className="text-gray-400">—</span>}
      </td>
      <td className="p-2">
        {item.freshnessStatus === "EXPIRED" ? (
          <div className="flex gap-1">
            <Button
              type="button"
              onClick={handleLoadTrace}
              disabled={traceLoading}
              size="sm"
              variant="outline"
              className="h-7 text-xs"
            >
              <HistoryIcon className="h-3 w-3 mr-1" />
              Трасса
            </Button>
            <Button
              type="button"
              onClick={handleWriteOff}
              disabled={mutationLoading}
              size="sm"
              variant="outline"
              className="h-7 text-xs text-red-700 border-red-300 hover:bg-red-100"
            >
              <Trash2 className="h-3 w-3 mr-1" />
              Списать
            </Button>
          </div>
        ) : (
          <div className="flex gap-1">
            <Button
              type="button"
              onClick={handleApplyDiscount}
              disabled={mutationLoading}
              size="sm"
              variant="outline"
              className="h-7 text-xs"
            >
              <Tag className="h-3 w-3 mr-1" />
              {item.recommendedDiscount || 0}%
            </Button>
            <Button
              type="button"
              onClick={handleApplyMlDiscount}
              disabled={mutationLoading}
              size="sm"
              className="h-7 text-xs bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white"
            >
              <Sparkles className="h-3 w-3 mr-1" />
              ML
            </Button>
            <Button
              type="button"
              onClick={handleLoadTrace}
              disabled={traceLoading}
              size="sm"
              variant="outline"
              className="h-7 text-xs"
            >
              <HistoryIcon className="h-3 w-3 mr-1" />
              Трасса
            </Button>
          </div>
        )}
      </td>
    </tr>
  )
})

export default FreshnessTableRow
