'use client'

import * as React from 'react'
import { useState, useEffect, useRef, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  List,
  LayoutGrid,
  Search,
  Folder,
  FolderPlus,
  UploadCloud,
  AlertCircle,
  Trash2,
  X,
} from 'lucide-react'
import { Breadcrumb, BreadcrumbItem } from '@/components/ui/breadcrumb'
import { Input } from '@/components/ui/input'
import { IconButton } from '@/components/ui/icon-button'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { FileRow, FileItem } from '@/components/ui/file-row'
import { FileCard } from '@/components/ui/file-card'
import { Skeleton } from '@/components/ui/skeleton'
import { UploadPanel, UploadItem } from '@/components/ui/upload-panel'
import { useToast } from '@/components/ui/toast'
import {
  DriveItem,
  resolveFileType,
  formatFileSize,
  formatDate,
} from '@/lib/drive/items'
import {
  createFolder,
  uploadFile,
  getSignedFileUrl,
  renameItem,
  toggleStarItem,
  moveItem,
  trashItem,
  restoreItem,
  permanentDeleteItem,
  emptyTrash,
  searchDriveItems,
} from '@/lib/drive/actions'
import { CreateFolderDialog } from '@/components/drive/CreateFolderDialog'
import { RenameDialog } from '@/components/drive/RenameDialog'
import { MoveDialog } from '@/components/drive/MoveDialog'
import { ShareDialog } from '@/components/drive/ShareDialog'
import { PreviewDialog } from '@/components/drive/PreviewDialog'
import { DeleteConfirmDialog } from '@/components/drive/DeleteConfirmDialog'

export type DriveViewKind = 'root' | 'folder' | 'shared' | 'starred' | 'trash'

interface DriveViewProps {
  items: DriveItem[]
  breadcrumbs: BreadcrumbItem[]
  currentFolderId?: string | null
  view?: DriveViewKind
  loading?: boolean
  error?: string | null
  emptyTitle?: string
  emptyDescription?: string
}

export function DriveView({
  items,
  breadcrumbs,
  currentFolderId = null,
  view = 'root',
  loading = false,
  error = null,
  emptyTitle = 'Bu klasörde henüz dosya yok',
  emptyDescription = 'Dosya yüklemek için aşağıdaki butonu kullanabilirsiniz.',
}: DriveViewProps) {
  const router = useRouter()
  const { toast } = useToast()

  const [prevItems, setPrevItems] = useState<DriveItem[]>(items)
  const [localItems, setLocalItems] = useState<DriveItem[]>(items)
  if (items !== prevItems) {
    setPrevItems(items)
    setLocalItems(items)
  }

  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [globalResults, setGlobalResults] = useState<DriveItem[] | null>(null)
  const [searchingGlobal, setSearchingGlobal] = useState(false)

  // Drag & Drop + Upload state
  const [isDragging, setIsDragging] = useState(false)
  const dragCounterRef = useRef(0)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadItems, setUploadItems] = useState<UploadItem[]>([])

  // Dialog states
  const [createFolderOpen, setCreateFolderOpen] = useState(false)
  const [renameTarget, setRenameTarget] = useState<DriveItem | null>(null)
  const [moveTarget, setMoveTarget] = useState<DriveItem | null>(null)
  const [shareTarget, setShareTarget] = useState<DriveItem | null>(null)
  const [previewTarget, setPreviewTarget] = useState<DriveItem | null>(null)
  const [trashTarget, setTrashTarget] = useState<DriveItem | null>(null)
  const [permDeleteTarget, setPermDeleteTarget] = useState<DriveItem | null>(null)
  const [emptyTrashOpen, setEmptyTrashOpen] = useState(false)

  const isTrash = view === 'trash'
  const canUpload = view === 'root' || view === 'folder'

  function handleSearchChange(nextValue: string) {
    setSearchQuery(nextValue)
    if (nextValue.trim().length < 2 || isTrash) {
      setGlobalResults(null)
      setSearchingGlobal(false)
    }
  }

  // Debounced sunucu araması (2+ karakterde tüm Drive'da arama)
  useEffect(() => {
    const trimmed = searchQuery.trim()
    if (trimmed.length < 2 || isTrash) return

    let cancelled = false
    const timer = setTimeout(() => {
      setSearchingGlobal(true)
      searchDriveItems(trimmed).then((res) => {
        if (cancelled) return
        setSearchingGlobal(false)
        if (!res.error && res.data) {
          setGlobalResults(res.data)
        } else {
          setGlobalResults(null)
        }
      })
    }, 280)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [searchQuery, isTrash])

  // Aktif gösterilecek kaynak liste (global arama varsa onu, yoksa yerel filtreyi kullan)
  const displayedDriveItems = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase()
    const source =
      trimmed.length >= 2 && globalResults !== null
        ? globalResults
        : localItems.filter((item) =>
            trimmed ? item.name.toLowerCase().includes(trimmed) : true
          )

    return [...source].sort((a, b) => {
      if (a.kind === 'folder' && b.kind !== 'folder') return -1
      if (a.kind !== 'folder' && b.kind === 'folder') return 1
      return a.name.localeCompare(b.name, 'tr', { sensitivity: 'base' })
    })
  }, [localItems, globalResults, searchQuery])

  const itemById = useMemo(() => {
    const map = new Map<string, DriveItem>()
    for (const item of displayedDriveItems) {
      map.set(item.id, item)
    }
    return map
  }, [displayedDriveItems])

  const fileItems: FileItem[] = useMemo(
    () =>
      displayedDriveItems.map((item) => ({
        id: item.id,
        name: item.name,
        type: resolveFileType(item.kind, item.mime_type, item.name),
        updatedAt: formatDate(item.updated_at),
        size: item.kind === 'folder' ? undefined : formatFileSize(item.size),
        isFolder: item.kind === 'folder',
        starred: item.starred,
      })),
    [displayedDriveItems]
  )

  // ---------------------------------------------------------------------------
  // DOSYA YÜKLEME (Buton + Sürükle-Bırak)
  // ---------------------------------------------------------------------------

  async function handleFilesUpload(fileList: FileList | File[]) {
    const files = Array.from(fileList)
    if (files.length === 0) return

    const batchEntries: { tempId: string; file: File }[] = files.map((file) => ({
      tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
    }))

    setUploadItems((prev) => [
      ...batchEntries.map(({ tempId, file }) => ({
        id: tempId,
        name: file.name,
        type: resolveFileType('file', file.type, file.name),
        progress: 5,
        status: 'uploading' as const,
        size: formatFileSize(file.size),
      })),
      ...prev,
    ])

    let successCount = 0

    for (const { tempId, file } of batchEntries) {
      const res = await uploadFile(file, currentFolderId, (percent) => {
        setUploadItems((prev) =>
          prev.map((u) => (u.id === tempId ? { ...u, progress: percent } : u))
        )
      })

      if (res.error || !res.data) {
        setUploadItems((prev) =>
          prev.map((u) =>
            u.id === tempId
              ? {
                  ...u,
                  status: 'error',
                  errorMessage:
                    res.error || 'Dosya yüklenemedi. Bağlantınızı kontrol edin.',
                }
              : u
          )
        )
      } else {
        successCount += 1
        setUploadItems((prev) =>
          prev.map((u) =>
            u.id === tempId ? { ...u, progress: 100, status: 'completed' } : u
          )
        )
        setLocalItems((prev) => [res.data!, ...prev])
      }
    }

    if (successCount > 0) {
      toast({
        title: 'Yükleme tamamlandı',
        description:
          successCount === 1
            ? '1 dosya yüklendi.'
            : `${successCount} dosya yüklendi.`,
        variant: 'success',
      })
      router.refresh()
    }
  }

  function handleDragEnter(e: React.DragEvent) {
    if (!canUpload) return
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current += 1
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true)
    }
  }

  function handleDragOver(e: React.DragEvent) {
    if (!canUpload) return
    e.preventDefault()
    e.stopPropagation()
  }

  function handleDragLeave(e: React.DragEvent) {
    if (!canUpload) return
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current -= 1
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0
      setIsDragging(false)
    }
  }

  function handleDrop(e: React.DragEvent) {
    if (!canUpload) return
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current = 0
    setIsDragging(false)

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleFilesUpload(e.dataTransfer.files)
    }
  }

  // ---------------------------------------------------------------------------
  // ÖĞE İŞLEMLERİ
  // ---------------------------------------------------------------------------

  function handleOpen(file: FileItem) {
    if (isTrash) return
    if (file.isFolder) {
      router.push(`/drive/folder/${file.id}`)
      return
    }
    const item = itemById.get(file.id)
    if (item) {
      setPreviewTarget(item)
    }
  }

  async function handleDownloadItem(item: DriveItem) {
    if (item.kind === 'folder') return
    if (!item.storage_path) {
      toast({
        title: 'Dosya indirilemedi',
        description: 'Bu dosya için depolama kaydı bulunamadı.',
        variant: 'error',
      })
      return
    }

    const res = await getSignedFileUrl(item.storage_path, item.name)
    if (res.error || !res.data) {
      toast({
        title: 'Dosya indirilemedi',
        description: res.error || 'Bağlantınızı kontrol edin.',
        variant: 'error',
      })
      return
    }

    const a = document.createElement('a')
    a.href = res.data
    a.download = item.name
    a.rel = 'noopener noreferrer'
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  async function handleCreateFolder(name: string): Promise<string | null> {
    const res = await createFolder(name, currentFolderId)
    if (res.error || !res.data) {
      return res.error || 'Klasör oluşturulamadı.'
    }
    setLocalItems((prev) => [res.data!, ...prev])
    toast({
      title: 'Klasör oluşturuldu',
      description: `"${res.data.name}" eklendi.`,
      variant: 'success',
    })
    router.refresh()
    return null
  }

  async function handleRename(
    item: DriveItem,
    newName: string
  ): Promise<string | null> {
    const res = await renameItem(item.id, newName)
    if (res.error || !res.data) {
      return res.error || 'Yeniden adlandırılamadı.'
    }
    setLocalItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, name: newName } : i))
    )
    toast({
      title: 'Ad güncellendi',
      variant: 'success',
    })
    router.refresh()
    return null
  }

  async function handleToggleStar(file: FileItem) {
    const item = itemById.get(file.id)
    if (!item) return

    const nextStarred = !item.starred
    setLocalItems((prev) => {
      if (view === 'starred' && !nextStarred) {
        return prev.filter((i) => i.id !== item.id)
      }
      return prev.map((i) =>
        i.id === item.id ? { ...i, starred: nextStarred } : i
      )
    })

    const res = await toggleStarItem(item.id, nextStarred)
    if (res.error) {
      setLocalItems(items)
      toast({
        title: 'İşlem tamamlanamadı',
        description: res.error,
        variant: 'error',
      })
      return
    }

    toast({
      title: nextStarred ? 'Yıldızlılara eklendi' : 'Yıldız kaldırıldı',
      variant: 'default',
    })
    router.refresh()
  }

  async function handleMove(
    item: DriveItem,
    targetParentId: string | null
  ): Promise<string | null> {
    const res = await moveItem(item.id, targetParentId)
    if (res.error) {
      return res.error
    }

    if (targetParentId !== currentFolderId) {
      setLocalItems((prev) => prev.filter((i) => i.id !== item.id))
    }

    toast({
      title: 'Öğe taşındı',
      description: `"${item.name}" yeni konumuna taşındı.`,
      variant: 'success',
    })
    router.refresh()
    return null
  }

  async function handleConfirmTrash() {
    if (!trashTarget) return
    const target = trashTarget
    const res = await trashItem(target.id)
    if (res.error) {
      toast({
        title: 'Çöp kutusuna taşınamadı',
        description: res.error,
        variant: 'error',
      })
      return
    }
    setLocalItems((prev) => prev.filter((i) => i.id !== target.id))
    if (selectedId === target.id) setSelectedId(null)
    toast({
      title: 'Çöp kutusuna taşındı',
      description: `"${target.name}" çöp kutusuna taşındı.`,
      variant: 'default',
    })
    router.refresh()
  }

  async function handleRestore(file: FileItem) {
    const item = itemById.get(file.id)
    if (!item) return

    const res = await restoreItem(item.id)
    if (res.error) {
      toast({
        title: 'Geri yüklenemedi',
        description: res.error,
        variant: 'error',
      })
      return
    }

    setLocalItems((prev) => prev.filter((i) => i.id !== item.id))
    toast({
      title: 'Öğe geri yüklendi',
      description: `"${item.name}" eski konumuna geri yüklendi.`,
      variant: 'success',
    })
    router.refresh()
  }

  async function handleConfirmPermanentDelete() {
    if (!permDeleteTarget) return
    const target = permDeleteTarget
    const res = await permanentDeleteItem(target)
    if (res.error) {
      toast({
        title: 'Silinemedi',
        description: res.error,
        variant: 'error',
      })
      return
    }
    setLocalItems((prev) => prev.filter((i) => i.id !== target.id))
    if (selectedId === target.id) setSelectedId(null)
    toast({
      title: 'Kalıcı olarak silindi',
      variant: 'default',
    })
    router.refresh()
  }

  async function handleConfirmEmptyTrash() {
    const res = await emptyTrash(localItems)
    if (res.error) {
      toast({
        title: 'Çöp kutusu boşaltılamadı',
        description: res.error,
        variant: 'error',
      })
      return
    }
    setLocalItems([])
    setSelectedId(null)
    toast({
      title: 'Çöp kutusu boşaltıldı',
      variant: 'default',
    })
    router.refresh()
  }

  const isSearching = searchQuery.trim().length > 0

  return (
    <div
      className="relative flex-1 flex flex-col min-w-0 h-full p-4 sm:p-6 overflow-y-auto"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Gizli Dosya Seçici */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleFilesUpload(e.target.files)
            e.target.value = ''
          }
        }}
      />

      {/* Sürükle-Bırak Katmanı */}
      {isDragging && canUpload && (
        <div className="pointer-events-none absolute inset-3 z-30 flex flex-col items-center justify-center gap-2 rounded-[8px] border-2 border-dashed border-accent bg-accent-subtle/80 text-accent">
          <UploadCloud className="h-7 w-7" strokeWidth={1.75} />
          <p className="text-sm font-medium">
            Yüklemek için dosyaları buraya bırakın
          </p>
        </div>
      )}

      {/* Üst Tek Satırlık Araç Çubuğu (Toolbar) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-border-subtle shrink-0">
        {/* Sol: Breadcrumb */}
        <div className="min-w-0 flex items-center gap-2">
          <Breadcrumb
            items={breadcrumbs}
            onItemClick={(item) => {
              if (item.href) router.push(item.href)
            }}
          />
          {isSearching && globalResults !== null && (
            <span className="text-[11px] text-text-tertiary shrink-0">
              · Tüm Drive sonuçları
            </span>
          )}
        </div>

        {/* Sağ: Arama Kutusu, Aksiyonlar & Görünüm Geçişi */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="w-full sm:w-52 relative">
            <Input
              placeholder="Dosyalarda ara..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              prefixIcon={<Search className="h-3.5 w-3.5" strokeWidth={1.75} />}
              suffixIcon={
                searchQuery ? (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    aria-label="Aramayı temizle"
                    className="pointer-events-auto text-text-tertiary hover:text-text-primary"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                ) : undefined
              }
            />
          </div>

          {canUpload && (
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setCreateFolderOpen(true)}
              >
                <FolderPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Yeni klasör</span>
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadCloud className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Dosya yükle</span>
              </Button>
            </div>
          )}

          {isTrash && localItems.length > 0 && (
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => setEmptyTrashOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Çöp kutusunu boşalt</span>
            </Button>
          )}

          <div className="flex items-center border border-border-default rounded-[6px] p-0.5 bg-bg-surface">
            <IconButton
              size="sm"
              variant={viewMode === 'list' ? 'secondary' : 'ghost'}
              onClick={() => setViewMode('list')}
              aria-label="Liste görünümü"
              title="Liste görünümü"
              className={
                viewMode === 'list' ? 'bg-bg-active text-text-primary' : ''
              }
            >
              <List className="h-3.5 w-3.5" strokeWidth={1.75} />
            </IconButton>
            <IconButton
              size="sm"
              variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
              onClick={() => setViewMode('grid')}
              aria-label="Izgara görünümü"
              title="Izgara görünümü"
              className={
                viewMode === 'grid' ? 'bg-bg-active text-text-primary' : ''
              }
            >
              <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} />
            </IconButton>
          </div>
        </div>
      </div>

      {/* İçerik Alanı */}
      <div className="flex-1 pt-4 min-h-0 flex flex-col">
        {/* Yükleniyor Durumu (Skeleton) */}
        {(loading || searchingGlobal) && (
          <div className="space-y-2 py-2">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 h-[38px] px-3 border-b border-border-subtle"
              >
                <Skeleton className="h-4 w-4 rounded-[4px]" />
                <Skeleton className="h-4 flex-1 rounded-[4px]" />
                <Skeleton className="h-4 w-24 rounded-[4px] hidden sm:block" />
                <Skeleton className="h-4 w-16 rounded-[4px] hidden md:block" />
              </div>
            ))}
          </div>
        )}

        {/* Hata Durumu */}
        {!loading && !searchingGlobal && error && (
          <div className="flex-1 flex items-center justify-center py-12">
            <div className="max-w-md w-full p-4 rounded-[8px] border border-danger-border bg-danger-subtle text-danger flex items-start gap-3">
              <AlertCircle
                className="h-4 w-4 shrink-0 mt-0.5"
                strokeWidth={1.75}
              />
              <div className="text-xs">
                <p className="font-medium">Veriler yüklenirken bir sorun oluştu</p>
                <p className="mt-0.5 text-danger/80">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Boş Durum (EmptyState) */}
        {!loading && !searchingGlobal && !error && fileItems.length === 0 && (
          <div className="flex-1 flex items-center justify-center py-12">
            {isSearching ? (
              <EmptyState
                icon={
                  <Search
                    className="h-5 w-5 text-text-tertiary"
                    strokeWidth={1.75}
                  />
                }
                title="Sonuç bulunamadı"
                description="Farklı bir anahtar kelime ile tekrar deneyin."
                className="w-full max-w-sm"
              />
            ) : (
              <EmptyState
                icon={
                  <Folder
                    className="h-5 w-5 text-text-tertiary"
                    strokeWidth={1.75}
                  />
                }
                title={emptyTitle}
                description={emptyDescription}
                action={
                  canUpload ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <UploadCloud className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Dosya yükle</span>
                    </Button>
                  ) : undefined
                }
                className="w-full max-w-sm"
              />
            )}
          </div>
        )}

        {/* Dolu Liste / Izgara Durumu */}
        {!loading && !searchingGlobal && !error && fileItems.length > 0 && (
          <>
            {viewMode === 'list' ? (
              <div className="flex flex-col min-w-0">
                {/* Tablo Başlık Satırı */}
                <div className="flex items-center h-8 px-3 gap-3 text-[11px] font-medium text-text-tertiary border-b border-border-subtle select-none">
                  <div className="w-4 shrink-0" />
                  <div className="w-5 shrink-0" />
                  <div className="flex-1 min-w-0">Ad</div>
                  <div className="w-28 shrink-0 hidden sm:block">
                    Değiştirilme
                  </div>
                  <div className="w-20 shrink-0 text-right hidden md:block">
                    Boyut
                  </div>
                  <div className="w-24 shrink-0" />
                </div>

                {/* Satırlar */}
                <div className="divide-y-0" role="table">
                  {fileItems.map((file) => {
                    const raw = itemById.get(file.id)
                    return (
                      <FileRow
                        key={file.id}
                        file={file}
                        selected={selectedId === file.id}
                        isTrash={isTrash}
                        onSelect={(sel) => setSelectedId(sel ? file.id : null)}
                        onOpen={handleOpen}
                        onDownload={() => raw && void handleDownloadItem(raw)}
                        onShare={() => raw && setShareTarget(raw)}
                        onRename={() => raw && setRenameTarget(raw)}
                        onToggleStar={handleToggleStar}
                        onMove={() => raw && setMoveTarget(raw)}
                        onDelete={() => raw && setTrashTarget(raw)}
                        onRestore={handleRestore}
                        onPermanentDelete={() => raw && setPermDeleteTarget(raw)}
                      />
                    )
                  })}
                </div>
              </div>
            ) : (
              /* Izgara Görünümü */
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 pt-2">
                {fileItems.map((file) => {
                  const raw = itemById.get(file.id)
                  return (
                    <FileCard
                      key={file.id}
                      file={file}
                      selected={selectedId === file.id}
                      isTrash={isTrash}
                      onSelect={(sel) => setSelectedId(sel ? file.id : null)}
                      onOpen={handleOpen}
                      onDownload={() => raw && void handleDownloadItem(raw)}
                      onShare={() => raw && setShareTarget(raw)}
                      onRename={() => raw && setRenameTarget(raw)}
                      onToggleStar={handleToggleStar}
                      onMove={() => raw && setMoveTarget(raw)}
                      onDelete={() => raw && setTrashTarget(raw)}
                      onRestore={handleRestore}
                      onPermanentDelete={() => raw && setPermDeleteTarget(raw)}
                    />
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Yüzen Yükleme Paneli */}
      <UploadPanel
        items={uploadItems}
        onClose={() => setUploadItems([])}
      />

      {/* Modallar */}
      <CreateFolderDialog
        open={createFolderOpen}
        onOpenChange={setCreateFolderOpen}
        onSubmit={handleCreateFolder}
      />

      <RenameDialog
        key={renameTarget?.id ?? 'rename'}
        item={renameTarget}
        open={renameTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null)
        }}
        onSubmit={handleRename}
      />

      <MoveDialog
        key={moveTarget?.id ?? 'move'}
        item={moveTarget}
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open) setMoveTarget(null)
        }}
        onSubmit={handleMove}
      />

      <ShareDialog
        key={shareTarget?.id ?? 'share'}
        item={shareTarget}
        open={shareTarget !== null}
        onOpenChange={(open) => {
          if (!open) setShareTarget(null)
        }}
      />

      <PreviewDialog
        key={previewTarget?.id ?? 'preview'}
        item={previewTarget}
        open={previewTarget !== null}
        onOpenChange={(open) => {
          if (!open) setPreviewTarget(null)
        }}
        onDownload={(item) => void handleDownloadItem(item)}
      />

      <DeleteConfirmDialog
        open={trashTarget !== null}
        onOpenChange={(open) => {
          if (!open) setTrashTarget(null)
        }}
        title="Çöp kutusuna taşı"
        description={
          trashTarget
            ? `"${trashTarget.name}" çöp kutusuna taşınacak.`
            : 'Bu öğe çöp kutusuna taşınacak.'
        }
        confirmLabel="Çöp kutusuna taşı"
        destructive
        onConfirm={handleConfirmTrash}
      />

      <DeleteConfirmDialog
        open={permDeleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setPermDeleteTarget(null)
        }}
        title="Kalıcı olarak sil"
        description={
          permDeleteTarget
            ? `"${permDeleteTarget.name}" kalıcı olarak silinecek. Bu işlem geri alınamaz.`
            : 'Bu öğe kalıcı olarak silinecek. Bu işlem geri alınamaz.'
        }
        confirmLabel="Kalıcı olarak sil"
        destructive
        onConfirm={handleConfirmPermanentDelete}
      />

      <DeleteConfirmDialog
        open={emptyTrashOpen}
        onOpenChange={setEmptyTrashOpen}
        title="Çöp kutusunu boşalt"
        description="Çöp kutusundaki tüm dosya ve klasörler kalıcı olarak silinecek. Bu işlem geri alınamaz."
        confirmLabel="Boşalt"
        destructive
        onConfirm={handleConfirmEmptyTrash}
      />
    </div>
  )
}
