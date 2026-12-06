'use client'

import * as React from 'react'
import { useState, useEffect } from 'react'
import { Download, AlertCircle, ExternalLink } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { FileIcon } from '@/components/ui/file-icon'
import { Skeleton } from '@/components/ui/skeleton'
import {
  type DriveItem,
  resolveFileType,
  formatFileSize,
  formatDate,
} from '@/lib/drive/items'
import { getSignedFileUrl } from '@/lib/drive/actions'

interface PreviewDialogProps {
  item: DriveItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onDownload: (item: DriveItem) => void
}

function getPreviewKind(item: DriveItem): 'image' | 'pdf' | 'video' | 'audio' | 'text' | 'unsupported' {
  const mime = (item.mime_type || '').toLowerCase()
  const ext = item.name.split('.').pop()?.toLowerCase() || ''

  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) {
    return 'image'
  }
  if (mime === 'application/pdf' || ext === 'pdf') {
    return 'pdf'
  }
  if (mime.startsWith('video/') || ['mp4', 'webm', 'mov'].includes(ext)) {
    return 'video'
  }
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'ogg'].includes(ext)) {
    return 'audio'
  }
  if (
    mime.startsWith('text/') ||
    mime === 'application/json' ||
    ['txt', 'md', 'json', 'ts', 'tsx', 'js', 'jsx', 'css', 'html', 'sql', 'csv', 'xml', 'yml', 'yaml'].includes(ext)
  ) {
    return 'text'
  }
  return 'unsupported'
}

export function PreviewDialog({
  item,
  open,
  onOpenChange,
  onDownload,
}: PreviewDialogProps) {
  const hasStoragePath = Boolean(item?.storage_path)
  const [url, setUrl] = useState<string | null>(null)
  const [textContent, setTextContent] = useState<string | null>(null)
  const [loading, setLoading] = useState(Boolean(open && item && hasStoragePath))
  const [error, setError] = useState<string | null>(
    open && item && !hasStoragePath
      ? 'Bu dosya için depolama kaydı bulunamadı.'
      : null
  )

  useEffect(() => {
    if (!open || !item || !item.storage_path) return

    let cancelled = false
    const kind = getPreviewKind(item)

    getSignedFileUrl(item.storage_path).then(async (res) => {
      if (cancelled) return
      if (res.error || !res.data) {
        setError(res.error || 'Önizleme yüklenemedi.')
        setLoading(false)
        return
      }

      setUrl(res.data)

      if (kind === 'text') {
        try {
          const textRes = await fetch(res.data)
          if (!textRes.ok) throw new Error('Dosya okunamadı.')
          const content = await textRes.text()
          if (!cancelled) {
            setTextContent(content.slice(0, 50000))
          }
        } catch {
          if (!cancelled) {
            setError('Metin içeriği okunamadı.')
          }
        }
      }

      if (!cancelled) setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [open, item])

  if (!item) return null

  const fileType = resolveFileType(item.kind, item.mime_type, item.name)
  const previewKind = getPreviewKind(item)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <div className="flex items-center gap-2 pr-6 min-w-0">
            <FileIcon type={fileType} size="sm" />
            <DialogTitle className="truncate">{item.name}</DialogTitle>
          </div>
          <DialogDescription>
            {formatFileSize(item.size)} · {formatDate(item.updated_at)}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-[260px] max-h-[65vh] rounded-[8px] border border-border-subtle bg-bg-subtle/40 overflow-hidden flex items-center justify-center">
          {loading && (
            <div className="w-full p-6 space-y-3">
              <Skeleton className="h-44 w-full rounded-[6px]" />
              <Skeleton className="h-4 w-1/3 rounded-[4px]" />
            </div>
          )}

          {!loading && error && (
            <div className="p-6 flex flex-col items-center text-center gap-2 max-w-sm">
              <AlertCircle className="h-5 w-5 text-text-tertiary" strokeWidth={1.75} />
              <p className="text-xs text-text-secondary">{error}</p>
            </div>
          )}

          {!loading && !error && url && previewKind === 'image' && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt={item.name}
              className="max-h-[62vh] max-w-full object-contain"
            />
          )}

          {!loading && !error && url && previewKind === 'pdf' && (
            <iframe
              src={url}
              title={item.name}
              className="w-full h-[62vh] border-0 bg-bg-surface"
            />
          )}

          {!loading && !error && url && previewKind === 'video' && (
            <video
              src={url}
              controls
              className="max-h-[62vh] max-w-full bg-black"
            />
          )}

          {!loading && !error && url && previewKind === 'audio' && (
            <div className="p-6 w-full max-w-md flex flex-col items-center gap-4">
              <FileIcon type="audio" size="lg" />
              <audio src={url} controls className="w-full" />
            </div>
          )}

          {!loading && !error && previewKind === 'text' && textContent !== null && (
            <pre className="w-full h-[55vh] overflow-auto p-4 text-xs font-mono text-text-primary bg-bg-surface whitespace-pre-wrap break-words">
              {textContent || '(Boş dosya)'}
            </pre>
          )}

          {!loading && !error && previewKind === 'unsupported' && (
            <div className="p-8 flex flex-col items-center text-center gap-3">
              <FileIcon type={fileType} size="lg" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-text-primary">
                  Bu dosya türü için önizleme desteklenmiyor
                </p>
                <p className="text-xs text-text-secondary">
                  Dosyayı cihazınıza indirerek görüntüleyebilirsiniz.
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          {url && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
            >
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Yeni sekmede aç</span>
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => onDownload(item)}
            disabled={!item.storage_path}
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>İndir</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
