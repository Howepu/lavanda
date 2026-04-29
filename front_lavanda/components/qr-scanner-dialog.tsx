"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Camera, CheckCircle2, Keyboard, QrCode, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"

interface QrScannerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Извлекает номер партии из отсканированного текста.
 * Поддерживает два формата:
 *  1. Полный URL: https://host/inventory/batch/FC-XXX → «FC-XXX»
 *  2. Чистый номер партии: «FC-XXX» — возвращается как есть
 */
function parseScannedPayload(payload: string): string | null {
  const trimmed = payload.trim()
  if (!trimmed) return null

  // Попытка распарсить как URL
  try {
    const url = new URL(trimmed)
    const match = url.pathname.match(/\/inventory\/batch\/([^/?#]+)/i)
    if (match) return decodeURIComponent(match[1])
  } catch {
    // Не URL — считаем чистым номером
  }

  // Fallback: чистый номер партии (буквы, цифры, дефисы)
  if (/^[A-Z0-9\-_]+$/i.test(trimmed)) return trimmed

  return null
}

export function QrScannerDialog({ open, onOpenChange }: QrScannerDialogProps) {
  const router = useRouter()
  const { toast } = useToast()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const controlsRef = useRef<{ stop: () => void } | null>(null)
  const [mode, setMode] = useState<"camera" | "manual">("camera")
  const [manualValue, setManualValue] = useState("")
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState(false)

  const handleResult = (text: string) => {
    const batchNumber = parseScannedPayload(text)
    if (!batchNumber) {
      toast({
        title: "Не удалось распознать",
        description: "В QR-коде нет идентификатора партии.",
        variant: "destructive",
      })
      return
    }

    controlsRef.current?.stop()
    controlsRef.current = null
    setIsScanning(false)

    toast({
      title: "Партия найдена",
      description: batchNumber,
    })
    onOpenChange(false)
    router.push(`/inventory/batch/${encodeURIComponent(batchNumber)}`)
  }

  // Запуск камеры при открытии в режиме "camera"
  useEffect(() => {
    if (!open || mode !== "camera") {
      controlsRef.current?.stop()
      controlsRef.current = null
      setIsScanning(false)
      return
    }

    let cancelled = false
    setCameraError(null)
    setIsScanning(true)

    // Динамический импорт, чтобы zxing не попал в SSR-бандл
    import("@zxing/browser")
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .then(({ BrowserMultiFormatReader }: any) => {
        if (cancelled || !videoRef.current) return
        const reader = new BrowserMultiFormatReader()
        return reader
          .decodeFromVideoDevice(
            undefined,
            videoRef.current,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (result: any, _err: any, controls: any) => {
              if (cancelled) {
                controls.stop()
                return
              }
              if (!controlsRef.current) {
                controlsRef.current = controls
              }
              if (result) {
                handleResult(result.getText())
              }
            }
          )
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .then((controls: any) => {
            if (cancelled) {
              controls.stop()
              return
            }
            controlsRef.current = controls
          })
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err)
        setCameraError(msg)
        setIsScanning(false)
      })

    return () => {
      cancelled = true
      controlsRef.current?.stop()
      controlsRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode])

  const submitManual = () => {
    const batchNumber = parseScannedPayload(manualValue)
    if (!batchNumber) {
      toast({
        title: "Неверный номер",
        description: "Партия должна содержать только буквы, цифры и дефисы.",
        variant: "destructive",
      })
      return
    }
    onOpenChange(false)
    router.push(`/inventory/batch/${encodeURIComponent(batchNumber)}`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5" />
            Сканирование партии
          </DialogTitle>
          <DialogDescription>
            Наведите камеру на QR-код партии либо введите номер вручную.
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          <Button
            variant={mode === "camera" ? "default" : "outline"}
            size="sm"
            onClick={() => setMode("camera")}
            className="flex-1"
          >
            <Camera className="mr-2 h-4 w-4" />
            Камера
          </Button>
          <Button
            variant={mode === "manual" ? "default" : "outline"}
            size="sm"
            onClick={() => setMode("manual")}
            className="flex-1"
          >
            <Keyboard className="mr-2 h-4 w-4" />
            Вручную
          </Button>
        </div>

        {mode === "camera" ? (
          <div className="space-y-2">
            <div className="relative overflow-hidden rounded-lg border bg-black">
              <video
                ref={videoRef}
                className="h-64 w-full object-cover"
                autoPlay
                playsInline
                muted
              />
              {isScanning && !cameraError && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-40 w-40 rounded-lg border-2 border-white/60" />
                </div>
              )}
            </div>
            {cameraError && (
              <div className="flex items-start gap-2 rounded-md bg-red-50 p-3 text-sm text-red-700">
                <X className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <div>
                  <p className="font-medium">Нет доступа к камере</p>
                  <p className="text-xs">{cameraError}. Переключитесь на ручной ввод.</p>
                </div>
              </div>
            )}
            {!cameraError && (
              <p className="text-center text-xs text-muted-foreground">
                <CheckCircle2 className="mr-1 inline h-3 w-3" />
                Сканирование активно — результат обработается автоматически.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <Input
              placeholder="FC-CUR-20260405-042"
              value={manualValue}
              onChange={(e) => setManualValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitManual()}
              autoFocus
            />
            <Button onClick={submitManual} className="w-full">
              Открыть партию
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
