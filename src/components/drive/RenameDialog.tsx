'use client'

import * as React from 'react'
import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import type { DriveItem } from '@/lib/drive/items'

interface RenameDialogProps {
  item: DriveItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (item: DriveItem, newName: string) => Promise<string | null>
}

export function RenameDialog({
  item,
  open,
  onOpenChange,
  onSubmit,
}: RenameDialogProps) {
  const [name, setName] = useState(item?.name ?? '')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!item) return

    const trimmed = name.trim()
    if (!trimmed) {
      setError('Ad boş bırakılamaz.')
      return
    }

    if (trimmed === item.name) {
      onOpenChange(false)
      return
    }

    setLoading(true)
    setError(null)
    const err = await onSubmit(item, trimmed)
    setLoading(false)

    if (err) {
      setError(err)
    } else {
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Yeniden adlandır</DialogTitle>
            <DialogDescription>
              {item?.kind === 'folder' ? 'Klasör' : 'Dosya'} için yeni bir ad girin.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <Input
              autoFocus
              placeholder="Yeni ad"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (error) setError(null)
              }}
              error={Boolean(error)}
              disabled={loading}
            />
            {error && (
              <p className="mt-1.5 text-xs text-danger">{error}</p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              İptal
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={loading}>
              Kaydet
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
