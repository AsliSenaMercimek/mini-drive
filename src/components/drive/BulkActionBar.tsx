'use client'

import * as React from 'react'
import { Star, FolderInput, Trash2, RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'

interface BulkActionBarProps {
  selectedCount: number
  isTrash?: boolean
  loading?: boolean
  onClearSelection: () => void
  onBulkStar?: () => void
  onBulkMove?: () => void
  onBulkTrash?: () => void
  onBulkRestore?: () => void
  onBulkPermanentDelete?: () => void
}

export function BulkActionBar({
  selectedCount,
  isTrash = false,
  loading = false,
  onClearSelection,
  onBulkStar,
  onBulkMove,
  onBulkTrash,
  onBulkRestore,
  onBulkPermanentDelete,
}: BulkActionBarProps) {
  if (selectedCount === 0) return null

  return (
    <div
      role="region"
      aria-label="Toplu işlemler"
      className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-border-default bg-bg-subtle/70 px-3 py-2"
    >
      <div className="flex items-center gap-2">
        <IconButton
          size="sm"
          variant="ghost"
          aria-label="Seçimi temizle"
          title="Seçimi temizle"
          onClick={onClearSelection}
          disabled={loading}
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
        </IconButton>
        <span className="text-xs font-medium text-text-primary">
          {selectedCount} öğe seçildi
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {isTrash ? (
          <>
            {onBulkRestore && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onBulkRestore}
                disabled={loading}
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Geri yükle</span>
              </Button>
            )}
            {onBulkPermanentDelete && (
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={onBulkPermanentDelete}
                disabled={loading}
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Kalıcı olarak sil</span>
              </Button>
            )}
          </>
        ) : (
          <>
            {onBulkStar && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onBulkStar}
                disabled={loading}
              >
                <Star className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Yıldızla</span>
              </Button>
            )}
            {onBulkMove && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onBulkMove}
                disabled={loading}
              >
                <FolderInput className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Taşı</span>
              </Button>
            )}
            {onBulkTrash && (
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={onBulkTrash}
                disabled={loading}
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Çöp kutusuna taşı</span>
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
