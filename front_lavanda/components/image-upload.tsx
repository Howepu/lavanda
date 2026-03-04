"use client"

import { useState, useRef, useCallback } from "react"
import { Upload, X, ImageIcon, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useFileUpload } from "@/hooks/use-file-upload"

/**
 * Компонент загрузки изображений в MinIO.
 * Drag-and-drop + клик для выбора файла.
 * Отображает превью и позволяет удалять загруженное изображение.
 */

interface ImageUploadProps {
  /** Текущий URL изображения (objectName или полный URL) */
  value?: string | null
  /** Callback при загрузке (возвращает objectName) */
  onChange: (objectName: string | null) => void
  /** Подпапка в MinIO */
  folder?: string
  /** CSS класс */
  className?: string
  /** Отключен */
  disabled?: boolean
}

export function ImageUpload({
  value,
  onChange,
  folder = "products",
  className = "",
  disabled = false,
}: ImageUploadProps) {
  const [dragOver, setDragOver] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const { upload, uploading, remove } = useFileUpload()

  const imageUrl = value
    ? value.startsWith("http")
      ? value
      : `http://localhost:9000/lavanda-images/${value}`
    : preview

  const handleFile = useCallback(
    async (file: File) => {
      // Показать превью сразу
      const reader = new FileReader()
      reader.onload = (e) => setPreview(e.target?.result as string)
      reader.readAsDataURL(file)

      const result = await upload(file, folder)
      if (result) {
        onChange(result.objectName)
        setPreview(null) // URL придёт через value
      }
    },
    [upload, folder, onChange]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      if (disabled || uploading) return
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile, disabled, uploading]
  )

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  const handleRemove = useCallback(async () => {
    if (value) {
      await remove(value)
    }
    onChange(null)
    setPreview(null)
  }, [value, remove, onChange])

  return (
    <div className={className}>
      {imageUrl ? (
        /* ═══ Превью загруженного изображения ═══ */
        <div className="relative group rounded-lg border overflow-hidden">
          <img
            src={imageUrl}
            alt="Изображение товара"
            className="w-full h-48 object-cover"
          />
          {!disabled && (
            <Button
              variant="destructive"
              size="icon"
              className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={handleRemove}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
          {uploading && (
            <div className="absolute inset-0 bg-background/50 flex items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          )}
        </div>
      ) : (
        /* ═══ Зона загрузки (drag & drop) ═══ */
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !disabled && !uploading && inputRef.current?.click()}
          className={`
            border-2 border-dashed rounded-lg p-6 text-center cursor-pointer
            transition-colors h-48 flex flex-col items-center justify-center
            ${dragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50"}
            ${disabled ? "opacity-50 cursor-not-allowed" : ""}
          `}
        >
          {uploading ? (
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
          ) : (
            <ImageIcon className="h-8 w-8 text-muted-foreground mb-2" />
          )}
          <p className="text-sm text-muted-foreground">
            {uploading
              ? "Загрузка..."
              : "Перетащите изображение или нажмите для выбора"}
          </p>
          <p className="text-xs text-muted-foreground/60 mt-1">
            JPEG, PNG, WebP • до 10 MB
          </p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleInputChange}
        disabled={disabled || uploading}
      />
    </div>
  )
}
