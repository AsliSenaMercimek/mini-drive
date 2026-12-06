'use client'

import * as React from 'react'
import { useState, useEffect } from 'react'
import { Mail, Trash2, AlertCircle, Users } from 'lucide-react'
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
import { IconButton } from '@/components/ui/icon-button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/toast'
import type { DriveItem } from '@/lib/drive/items'
import {
  listShares,
  shareItem,
  updateShareRole,
  removeShare,
  type ShareRecord,
} from '@/lib/drive/actions'

interface ShareDialogProps {
  item: DriveItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ShareDialog({ item, open, onOpenChange }: ShareDialogProps) {
  const { toast } = useToast()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'viewer' | 'editor'>('viewer')
  const [shares, setShares] = useState<ShareRecord[]>([])
  const [loadingList, setLoadingList] = useState(Boolean(open && item))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [listError, setListError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !item) return
    let cancelled = false

    listShares(item.id).then((res) => {
      if (cancelled) return
      setLoadingList(false)
      if (res.error) {
        setListError(res.error)
        setShares([])
      } else {
        setShares(res.data || [])
      }
    })

    return () => {
      cancelled = true
    }
  }, [open, item])

  async function handleAddShare(e: React.FormEvent) {
    e.preventDefault()
    if (!item) return

    const trimmed = email.trim()
    if (!trimmed) {
      setError('E-posta adresi girin.')
      return
    }

    setSubmitting(true)
    setError(null)
    const res = await shareItem(item.id, trimmed, role)
    setSubmitting(false)

    if (res.error) {
      setError(res.error)
      return
    }

    if (res.data) {
      setShares((prev) => {
        const exists = prev.some((s) => s.share_id === res.data!.share_id)
        if (exists) {
          return prev.map((s) =>
            s.share_id === res.data!.share_id ? res.data! : s
          )
        }
        return [res.data!, ...prev]
      })
      setEmail('')
      toast({
        title: 'Paylaşım eklendi',
        description: `${res.data.email} ile paylaşıldı.`,
        variant: 'success',
      })
    }
  }

  async function handleRoleChange(shareId: string, nextRole: 'viewer' | 'editor') {
    const prev = shares
    setShares((curr) =>
      curr.map((s) => (s.share_id === shareId ? { ...s, role: nextRole } : s))
    )

    const res = await updateShareRole(shareId, nextRole)
    if (res.error) {
      setShares(prev)
      toast({
        title: 'Yetki güncellenemedi',
        description: res.error,
        variant: 'error',
      })
    } else {
      toast({
        title: 'Yetki güncellendi',
        variant: 'success',
      })
    }
  }

  async function handleRemove(shareId: string) {
    const prev = shares
    setShares((curr) => curr.filter((s) => s.share_id !== shareId))

    const res = await removeShare(shareId)
    if (res.error) {
      setShares(prev)
      toast({
        title: 'Paylaşım kaldırılamadı',
        description: res.error,
        variant: 'error',
      })
    } else {
      toast({
        title: 'Erişim kaldırıldı',
        variant: 'default',
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Paylaş</DialogTitle>
          <DialogDescription>
            {item ? `"${item.name}" için erişim yetkilerini yönetin.` : ''}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleAddShare} className="space-y-3 pt-1">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-start gap-2">
            <div className="flex-1 min-w-0">
              <Input
                type="email"
                placeholder="kullanici@ornek.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError(null)
                }}
                prefixIcon={<Mail className="h-3.5 w-3.5" strokeWidth={1.75} />}
                error={Boolean(error)}
                disabled={submitting}
              />
              {error && (
                <p className="mt-1.5 text-xs text-danger">{error}</p>
              )}
            </div>

            <div className="w-full sm:w-28 shrink-0">
              <Select
                value={role}
                onValueChange={(v) => setRole(v as 'viewer' | 'editor')}
                disabled={submitting}
              >
                <SelectTrigger aria-label="Yetki seçin">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="viewer">Görüntüleyici</SelectItem>
                  <SelectItem value="editor">Düzenleyici</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="sm" loading={submitting}>
              Paylaş
            </Button>
          </div>
        </form>

        {/* Mevcut paylaşımlar */}
        <div className="space-y-2 pt-2 border-t border-border-subtle">
          <p className="text-xs font-medium text-text-secondary">
            Erişimi olan kişiler
          </p>

          {loadingList && (
            <div className="space-y-2">
              <Skeleton className="h-9 w-full rounded-[6px]" />
              <Skeleton className="h-9 w-full rounded-[6px]" />
            </div>
          )}

          {!loadingList && listError && (
            <div className="flex items-start gap-2 p-2.5 rounded-[6px] border border-danger-border bg-danger-subtle text-danger text-xs">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{listError}</span>
            </div>
          )}

          {!loadingList && !listError && shares.length === 0 && (
            <div className="flex items-center gap-2 py-4 justify-center text-xs text-text-tertiary">
              <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Henüz kimseyle paylaşılmadı</span>
            </div>
          )}

          {!loadingList && !listError && shares.length > 0 && (
            <div className="max-h-52 overflow-y-auto divide-y divide-border-subtle rounded-[8px] border border-border-subtle">
              {shares.map((share) => (
                <div
                  key={share.share_id}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 bg-bg-surface"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar size="sm">
                      <AvatarFallback>{share.email.slice(0, 2)}</AvatarFallback>
                    </Avatar>
                    <span className="text-xs text-text-primary truncate">
                      {share.email}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="w-28">
                      <Select
                        value={share.role}
                        onValueChange={(val) =>
                          handleRoleChange(share.share_id, val as 'viewer' | 'editor')
                        }
                      >
                        <SelectTrigger className="h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="viewer">Görüntüleyici</SelectItem>
                          <SelectItem value="editor">Düzenleyici</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <IconButton
                      size="sm"
                      variant="ghost"
                      aria-label="Erişimi kaldır"
                      title="Erişimi kaldır"
                      onClick={() => handleRemove(share.share_id)}
                      className="text-text-tertiary hover:text-danger hover:bg-danger-subtle"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </IconButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Kapat
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
