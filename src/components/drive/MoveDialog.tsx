'use client'

import * as React from 'react'
import { useState, useEffect, useMemo } from 'react'
import { Folder, HardDrive, Check, AlertCircle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { DriveItem } from '@/lib/drive/items'
import { listUserFolders, type FolderOption } from '@/lib/drive/actions'

interface MoveDialogProps {
  items: DriveItem[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (items: DriveItem[], targetParentId: string | null) => Promise<string | null>
}

export function MoveDialog({
  items,
  open,
  onOpenChange,
  onSubmit,
}: MoveDialogProps) {
  const initialParentId = items.length === 1 ? items[0].parent_id : null
  const [folders, setFolders] = useState<FolderOption[]>([])
  const [selectedParentId, setSelectedParentId] = useState<string | null>(
    initialParentId
  )
  const [fetching, setFetching] = useState(Boolean(open && items.length > 0))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || items.length === 0) return
    let cancelled = false

    listUserFolders().then((res) => {
      if (cancelled) return
      setFetching(false)
      if (res.error) {
        setError(res.error)
      } else {
        setFolders(res.data || [])
      }
    })

    return () => {
      cancelled = true
    }
  }, [open, items.length])

  // Taşınan klasörleri ve tüm alt klasörlerini hedef listesinden çıkar
  const availableFolders = useMemo(() => {
    if (items.length === 0) return []
    const folderIds = items.filter((i) => i.kind === 'folder').map((i) => i.id)
    if (folderIds.length === 0) return folders

    const excluded = new Set<string>(folderIds)
    let added = true
    while (added) {
      added = false
      for (const f of folders) {
        if (f.parent_id && excluded.has(f.parent_id) && !excluded.has(f.id)) {
          excluded.add(f.id)
          added = true
        }
      }
    }

    return folders.filter((f) => !excluded.has(f.id))
  }, [folders, items])

  async function handleConfirm() {
    if (items.length === 0) return
    if (items.length === 1 && selectedParentId === items[0].parent_id) {
      onOpenChange(false)
      return
    }

    setSaving(true)
    setError(null)
    const err = await onSubmit(items, selectedParentId)
    setSaving(false)

    if (err) {
      setError(err)
    } else {
      onOpenChange(false)
    }
  }

  const descriptionText =
    items.length === 1
      ? `"${items[0].name}" için hedef klasörü seçin.`
      : `${items.length} öğe için hedef klasörü seçin.`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Konum seç</DialogTitle>
          <DialogDescription>{descriptionText}</DialogDescription>
        </DialogHeader>

        <div className="py-2 space-y-2">
          {error && (
            <div className="flex items-start gap-2 p-2.5 rounded-[6px] border border-danger-border bg-danger-subtle text-danger text-xs">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{error}</span>
            </div>
          )}

          <div className="max-h-60 overflow-y-auto rounded-[8px] border border-border-default bg-bg-surface divide-y divide-border-subtle">
            {fetching ? (
              <div className="p-2 space-y-2">
                {[...Array(4)].map((_, idx) => (
                  <Skeleton key={idx} className="h-8 w-full rounded-[6px]" />
                ))}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedParentId(null)}
                  className={cn(
                    'w-full flex items-center justify-between px-3 py-2 text-xs text-left transition-colors',
                    selectedParentId === null
                      ? 'bg-accent-subtle text-accent font-medium'
                      : 'text-text-primary hover:bg-bg-subtle'
                  )}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <HardDrive className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">Drive&apos;ım (Kök dizin)</span>
                  </span>
                  {selectedParentId === null && (
                    <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  )}
                </button>

                {availableFolders.map((folder) => {
                  const isSelected = selectedParentId === folder.id
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => setSelectedParentId(folder.id)}
                      className={cn(
                        'w-full flex items-center justify-between px-3 py-2 text-xs text-left transition-colors',
                        isSelected
                          ? 'bg-accent-subtle text-accent font-medium'
                          : 'text-text-primary hover:bg-bg-subtle'
                      )}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Folder
                          className="h-3.5 w-3.5 shrink-0 text-accent fill-accent/15"
                          strokeWidth={1.75}
                        />
                        <span className="truncate">{folder.name}</span>
                      </span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      )}
                    </button>
                  )
                })}
              </>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            İptal
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleConfirm}
            loading={saving}
            disabled={fetching}
          >
            Buraya taşı
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
