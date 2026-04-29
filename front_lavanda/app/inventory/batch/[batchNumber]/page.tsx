"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Calendar, Download, Loader2, Package, Printer, QrCode, Tag } from "lucide-react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import { getBatchByNumber, getBatchQrUrl } from "@/lib/api/inventory"
import { getAuthHeaders } from "@/lib/api/config"
import type { FreshnessCalendarDto, FreshnessStatus } from "@/lib/api/types"

const statusTheme: Record<FreshnessStatus, string> = {
  FRESH: "bg-green-100 text-green-800 border-green-200",
  GOOD: "bg-blue-100 text-blue-800 border-blue-200",
  FAIR: "bg-yellow-100 text-yellow-800 border-yellow-200",
  POOR: "bg-orange-100 text-orange-800 border-orange-200",
  CRITICAL: "bg-red-100 text-red-800 border-red-200",
  EXPIRED: "bg-gray-200 text-gray-800 border-gray-300",
}

const statusText: Record<FreshnessStatus, string> = {
  FRESH: "Свежий",
  GOOD: "Хорошее",
  FAIR: "Внимание",
  POOR: "Плохое",
  CRITICAL: "Критическое",
  EXPIRED: "Просрочен",
}

function fmtDate(iso?: string) {
  if (!iso) return "—"
  try {
    return new Date(iso).toLocaleDateString("ru-RU")
  } catch {
    return iso
  }
}

export default function BatchDetailPage() {
  const params = useParams<{ batchNumber: string }>()
  const router = useRouter()
  const { toast } = useToast()

  const rawBatchNumber = typeof params?.batchNumber === "string"
    ? decodeURIComponent(params.batchNumber)
    : ""

  const [batch, setBatch] = useState<FreshnessCalendarDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [qrImageUrl, setQrImageUrl] = useState<string | null>(null)
  const [qrLoading, setQrLoading] = useState(false)
  const [qrError, setQrError] = useState<string | null>(null)
  const qrUrl = rawBatchNumber ? getBatchQrUrl(rawBatchNumber, 512) : ""

  useEffect(() => {
    if (!rawBatchNumber) return
    setLoading(true)
    setError(null)
    getBatchByNumber(rawBatchNumber)
      .then((data) => setBatch(data))
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Партия не найдена")
      })
      .finally(() => setLoading(false))
  }, [rawBatchNumber])

  useEffect(() => {
    if (!rawBatchNumber) return

    let cancelled = false
    let objectUrl: string | null = null
    const controller = new AbortController()

    setQrLoading(true)
    setQrError(null)

    const loadQr = async () => {
      try {
        const res = await fetch(qrUrl, {
          method: "GET",
          headers: {
            ...getAuthHeaders(),
          },
          signal: controller.signal,
        })

        if (!res.ok) {
          throw new Error(`QR API ${res.status}`)
        }

        const blob = await res.blob()
        objectUrl = URL.createObjectURL(blob)

        if (!cancelled) {
          setQrImageUrl(objectUrl)
        }
      } catch (err) {
        if (!cancelled) {
          setQrImageUrl(null)
          setQrError(err instanceof Error ? err.message : "Не удалось загрузить QR")
        }
      } finally {
        if (!cancelled) {
          setQrLoading(false)
        }
      }
    }

    void loadQr()

    return () => {
      cancelled = true
      controller.abort()
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [qrUrl, rawBatchNumber])

  const availableQty = batch
    ? Math.max(0, (batch.quantity ?? 0) - (batch.reservedQuantity ?? 0))
    : 0

  const handlePrint = () => {
    // Печать сосредоточена на блоке с классом "print-area" (правила в <style>)
    window.print()
  }

  const handleDownloadQr = async () => {
    if (qrImageUrl) {
      const link = document.createElement("a")
      link.href = qrImageUrl
      link.download = `${rawBatchNumber}.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      return
    }

    try {
      const res = await fetch(qrUrl, { headers: { ...getAuthHeaders() } })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const blob = await res.blob()
      const link = document.createElement("a")
      const url = URL.createObjectURL(blob)
      link.href = url
      link.download = `${rawBatchNumber}.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch (err) {
      toast({
        title: "Не удалось скачать QR",
        description: err instanceof Error ? err.message : String(err),
        variant: "destructive",
      })
    }
  }

  return (
    <ProtectedRoute>
      <style jsx global>{`
        @media print {
          body * { visibility: hidden; }
          .print-area, .print-area * { visibility: visible; }
          .print-area { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="flex min-h-screen">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />

          <main className="flex-1 p-6 space-y-6">
            <div className="flex items-center justify-between no-print">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="sm" onClick={() => router.back()}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Назад
                </Button>
                <div>
                  <h1 className="text-2xl font-bold">Партия {rawBatchNumber}</h1>
                  <p className="text-sm text-muted-foreground">
                    Карточка партии с QR-этикеткой для печати
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleDownloadQr} disabled={!batch}>
                  <Download className="mr-2 h-4 w-4" />
                  Скачать QR
                </Button>
                <Button size="sm" onClick={handlePrint} disabled={!batch}>
                  <Printer className="mr-2 h-4 w-4" />
                  Печать этикетки
                </Button>
              </div>
            </div>

            {loading && (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            )}

            {error && !loading && (
              <Card>
                <CardHeader>
                  <CardTitle>Партия не найдена</CardTitle>
                  <CardDescription>
                    Номер {rawBatchNumber} не найден в системе. Проверьте QR-код.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={() => router.push("/freshness")}>
                    Перейти к календарю свежести
                  </Button>
                </CardContent>
              </Card>
            )}

            {batch && !loading && (
              <div className="grid gap-6 lg:grid-cols-3">
                {/* Печатная этикетка: левая колонка */}
                <Card className="lg:col-span-1 print-area">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2">
                      <QrCode className="h-5 w-5" />
                      QR-этикетка
                    </CardTitle>
                    <CardDescription>
                      Сканируйте для быстрого доступа к партии
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-center bg-white p-2">
                      {qrLoading && (
                        <div className="flex h-64 w-64 items-center justify-center text-muted-foreground">
                          <Loader2 className="h-5 w-5 animate-spin" />
                        </div>
                      )}

                      {!qrLoading && qrImageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={qrImageUrl}
                          alt={`QR код партии ${rawBatchNumber}`}
                          className="h-64 w-64 object-contain"
                        />
                      )}

                      {!qrLoading && !qrImageUrl && (
                        <div className="flex h-64 w-64 items-center justify-center p-4 text-center text-sm text-red-600">
                          {qrError ? `QR не загрузился: ${qrError}` : "QR не загрузился"}
                        </div>
                      )}
                    </div>
                    <div className="text-center">
                      <p className="font-mono text-sm font-semibold">{rawBatchNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        {batch.flowerName ?? "—"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Годен до: {fmtDate(batch.expiryDate)}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Данные партии: правые 2 колонки */}
                <Card className="lg:col-span-2 no-print">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Package className="h-5 w-5" />
                        {batch.flowerName ?? "Партия"}
                      </span>
                      <Badge className={statusTheme[batch.freshnessStatus]} variant="outline">
                        {statusText[batch.freshnessStatus]}
                      </Badge>
                    </CardTitle>
                    <CardDescription>Карточка партии {batch.batchNumber}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground">Всего в партии</p>
                        <p className="text-2xl font-bold">{batch.quantity}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Доступно сейчас</p>
                        <p className="text-2xl font-bold">{availableQty}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Зарезервировано</p>
                        <p className="text-lg font-semibold">{batch.reservedQuantity ?? 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Скидка</p>
                        <p className="text-lg font-semibold">
                          {batch.discountPercentage ?? 0}%
                        </p>
                      </div>
                    </div>

                    <Separator />

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs text-muted-foreground">Поставка</p>
                          <p>{fmtDate(batch.deliveryDate)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs text-muted-foreground">Срок годности</p>
                          <p>{fmtDate(batch.expiryDate)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Tag className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs text-muted-foreground">Свежесть</p>
                          <p>{batch.freshnessPercentage ?? "—"}%</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Tag className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs text-muted-foreground">Дней осталось</p>
                          <p>{batch.daysRemaining ?? "—"}</p>
                        </div>
                      </div>
                    </div>

                    {batch.notes && (
                      <>
                        <Separator />
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Примечания</p>
                          <p className="text-sm whitespace-pre-wrap">{batch.notes}</p>
                        </div>
                      </>
                    )}

                    <div className="flex gap-2 pt-2">
                      <Button variant="outline" size="sm" asChild>
                        <a href="/freshness">К календарю свежести</a>
                      </Button>
                      {batch.flowerId && (
                        <Button variant="outline" size="sm" asChild>
                          <a href={`/inventory?flower=${batch.flowerId}`}>
                            Другие партии этого сорта
                          </a>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
