'use client'

import * as React from 'react'
import { Download, Share2, Star } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FileIcon } from '@/components/ui/file-icon'
import {
  type DriveItem,
  resolveFileType,
  formatFileSize,
  formatDate,
} from '@/lib/drive/items'

interface ItemDetailsDialogProps {
  item: DriveItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onShare: (item: DriveItem) => void
  onDownload: (item: DriveItem) => void
}

const FILE_TYPE_LABELS: Record<string, string> = {
  folder: 'Klasör',
  document: 'Belge',
  pdf: 'PDF belgesi',
  spreadsheet: 'Hesap tablosu',
  image: 'Görsel',
  video: 'Video',
  audio: 'Ses dosyası',
  code: 'Kod dosyası',
  archive: 'Arşiv',
}

export function ItemDetailsDialog({
  item,
  open,
  onOpenChange,
  onShare,
  onDownload,
}: ItemDetailsDialogProps) {
  if (!item) return null

  const fileType = resolveFileType(item.kind, item.mime_type, item.name)
  const typeLabel = FILE_TYPE_LABELS[fileType] || 'Dosya'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 pr-6 min-w-0">
            <FileIcon type={fileType} size="sm" />
            <DialogTitle className="truncate">{item.name}</DialogTitle>
          </div>
          <DialogDescription>Öğe bilgileri ve meta veriler.</DialogDescription>
        </DialogHeader>

        <div className="py-2 space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant={item.kind === 'folder' ? 'accent' : 'default'}>
              {typeLabel}
            </Badge>
            {item.starred && (
              <Badge variant="warning" className="gap-1">
                <Star className="h-3 w-3 fill-current" strokeWidth={1.75} />
                <span>Yıldızlı</span>
              </Badge>
            )}
          </div>

          <dl className="divide-y divide-border-subtle rounded-[8px] border border-border-subtle bg-bg-surface text-xs">
            <div className="flex items-center justify-between px-3 py-2.5 gap-4">
              <dt className="text-text-tertiary">Tür</dt>
              <dd className="text-text-primary font-medium truncate">
                {item.kind === 'folder'
                  ? 'Klasör'
                  : item.mime_type || typeLabel}
              </dd>
            </div>

            {item.kind === 'file' && (
              <div className="flex items-center justify-between px-3 py-2.5 gap-4">
                <dt className="text-text-tertiary">Boyut</dt>
                <dd className="text-text-primary font-mono">
                  {formatFileSize(item.size)}
                </dd>
              </div>
            )}

            <div className="flex items-center justify-between px-3 py-2.5 gap-4">
              <dt className="text-text-tertiary">Oluşturulma</dt>
              <dd className="text-text-primary">{formatDate(item.created_at)}</dd>
            </div>

            <div className="flex items-center justify-between px-3 py-2.5 gap-4">
              <dt className="text-text-tertiary">Son değişiklik</dt>
              <dd className="text-text-primary">{formatDate(item.updated_at)}</dd>
            </div>
          </dl>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              onOpenChange(false)
              onShare(item)
            }}
          >
            <Share2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Paylaş</span>
          </Button>

          {item.kind === 'file' && (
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
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
