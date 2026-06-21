"use client"

import { memo } from "react"
import { Brain } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import FreshnessTableRow from "./freshness-table-row"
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

interface FlowerGroupCardProps {
  group: FlowerGroup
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
}

const FlowerGroupCard = memo(function FlowerGroupCard({
  group,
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
}: FlowerGroupCardProps) {
  const batchesWithMl = group.batches.filter(b => mlResults[b.id!])

  return (
    <Card className="bg-white/70 backdrop-blur-sm border-purple-100 hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">{group.flowerName}</CardTitle>
            <CardDescription>
              {group.batches.length} {group.batches.length === 1 ? 'партия' : group.batches.length < 5 ? 'партии' : 'партий'} • {group.totalQty} шт всего
              {group.expiredCount > 0 && <span className="text-red-600 ml-2">• {group.expiredCount} проср.</span>}
              {group.criticalCount > 0 && <span className="text-orange-600 ml-2">• {group.criticalCount} крит.</span>}
            </CardDescription>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500">Средняя свежесть</div>
            <div className={`text-2xl font-bold ${group.avgFreshness > 70 ? 'text-green-600' : group.avgFreshness > 40 ? 'text-yellow-600' : group.avgFreshness > 10 ? 'text-orange-600' : 'text-red-600'}`}>
              {group.avgFreshness}%
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-md border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="text-left p-2 font-medium">Партия</th>
                <th className="text-left p-2 font-medium">Кол-во</th>
                <th className="text-left p-2 font-medium">Поступление</th>
                <th className="text-left p-2 font-medium">Годен до</th>
                <th className="text-left p-2 font-medium">Свежесть</th>
                <th className="text-left p-2 font-medium">Статус</th>
                <th className="text-left p-2 font-medium">Скидка</th>
                <th className="text-left p-2 font-medium">Действия</th>
              </tr>
            </thead>
            <tbody>
              {group.batches.map((item) => (
                <FreshnessTableRow
                  key={item.id || item.batchNumber}
                  item={item}
                  traceLoading={traceLoading}
                  mutationLoading={mutationLoading}
                  onLoadTrace={onLoadTrace}
                  onApplyDiscount={onApplyDiscount}
                  onApplyMlDiscount={onApplyMlDiscount}
                  onWriteOff={onWriteOff}
                  getStatusColor={getStatusColor}
                  getStatusText={getStatusText}
                />
              ))}
            </tbody>
          </table>
        </div>

        {batchesWithMl.length > 0 && (
          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg p-3 space-y-1">
            <div className="flex items-center gap-2 mb-1">
              <Brain className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-800">Результаты ML-модели</span>
            </div>
            <div className="text-xs text-purple-700/80">
              Показываем raw прогноз модели, policy floor и разницу с правилами.
            </div>
            {batchesWithMl.map(b => (
              <div key={b.id} className="bg-white/70 rounded-md p-2 text-xs space-y-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-gray-500">{b.batchNumber}:</span>
                  <span className="font-semibold text-purple-700">ML {mlResults[b.id!].optimal_discount}%</span>
                  <span className="text-gray-400">Правила {mlResults[b.id!].rule_based_discount}%</span>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-purple-300 text-purple-600">
                    {mlResults[b.id!].model_name}
                  </Badge>
                </div>
                <div className="text-[11px] text-purple-700/80">
                  {getMlExplanation(mlResults[b.id!])}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
})

export default FlowerGroupCard
