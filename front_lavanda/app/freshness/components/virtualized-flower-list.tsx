"use client"

import { memo, useState, useCallback, useMemo } from "react"
import FlowerGroupCard from "./flower-group-card"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"
import { FreshnessCalendarDto } from "@/lib/api/types"
import { MlDiscountResult } from "@/lib/api/freshness"

interface FlowerGroup {
  flowerId: number
  flowerName: string
  batches: FreshnessCalendarDto[]
  totalQty: number
  avgFreshness: number
  expiredCount: number
  criticalCount: number
}

interface VirtualizedFlowerListProps {
  groups: FlowerGroup[]
  traceLoading: boolean
  mutationLoading: boolean
  mlResults: Record<number, MlDiscountResult>
  onLoadTrace: (id: number) => void
  onApplyDiscount: (id: number, name: string) => void
  onApplyMlDiscount: (id: number, name: string) => void
  onWriteOff: (id: number, name: string) => void
  getStatusColor: (status: string) => string
  getStatusText: (status: string) => string
  getMlExplanation: (result: MlDiscountResult) => string
  itemsPerPage?: number
}

const VirtualizedFlowerList = memo(function VirtualizedFlowerList({
  groups,
  traceLoading,
  mutationLoading,
  mlResults,
  onLoadTrace,
  onApplyDiscount,
  onApplyMlDiscount,
  onWriteOff,
  getStatusColor,
  getStatusText,
  getMlExplanation,
  itemsPerPage = 10,
}: VirtualizedFlowerListProps) {
  const [visibleCount, setVisibleCount] = useState(itemsPerPage)

  const visibleGroups = useMemo(() => {
    return groups.slice(0, visibleCount)
  }, [groups, visibleCount])

  const hasMore = visibleCount < groups.length

  const loadMore = useCallback(() => {
    setVisibleCount(prev => Math.min(prev + itemsPerPage, groups.length))
  }, [groups.length, itemsPerPage])

  const handleLoadTrace = useCallback((id: number) => {
    onLoadTrace(id)
  }, [onLoadTrace])

  const handleApplyDiscount = useCallback((id: number, name: string) => {
    onApplyDiscount(id, name)
  }, [onApplyDiscount])

  const handleApplyMlDiscount = useCallback((id: number, name: string) => {
    onApplyMlDiscount(id, name)
  }, [onApplyMlDiscount])

  const handleWriteOff = useCallback((id: number, name: string) => {
    onWriteOff(id, name)
  }, [onWriteOff])

  if (groups.length === 0) {
    return (
      <Card className="bg-white/70 backdrop-blur-sm">
        <CardContent className="py-12 text-center text-gray-500">
          Нет данных для отображения. Измените фильтры или добавьте новые партии товаров.
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {visibleGroups.map((group) => (
        <FlowerGroupCard
          key={group.flowerId}
          group={group}
          traceLoading={traceLoading}
          mutationLoading={mutationLoading}
          mlResults={mlResults}
          onLoadTrace={handleLoadTrace}
          onApplyDiscount={handleApplyDiscount}
          onApplyMlDiscount={handleApplyMlDiscount}
          onWriteOff={handleWriteOff}
          getStatusColor={getStatusColor}
          getStatusText={getStatusText}
          getMlExplanation={getMlExplanation}
        />
      ))}

      {hasMore && (
        <div className="flex justify-center py-4">
          <Button
            onClick={loadMore}
            variant="outline"
            className="gap-2"
          >
            {mutationLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            Показать ещё ({groups.length - visibleCount} осталось)
          </Button>
        </div>
      )}

      <div className="text-center text-xs text-gray-400">
        Показано {visibleGroups.length} из {groups.length} позиций
      </div>
    </div>
  )
})

export default VirtualizedFlowerList
