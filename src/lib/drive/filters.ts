import { DriveItem, resolveFileType } from '@/lib/drive/items'

export type SortField = 'name' | 'updated_at' | 'size'
export type SortDirection = 'asc' | 'desc'

export type FileTypeFilter =
  | 'all'
  | 'folder'
  | 'image'
  | 'pdf'
  | 'document'
  | 'spreadsheet'
  | 'code'
  | 'media'
  | 'archive'

export const FILE_TYPE_FILTER_OPTIONS: { value: FileTypeFilter; label: string }[] = [
  { value: 'all', label: 'Tüm türler' },
  { value: 'folder', label: 'Klasörler' },
  { value: 'image', label: 'Görseller' },
  { value: 'pdf', label: 'PDF' },
  { value: 'document', label: 'Belgeler' },
  { value: 'spreadsheet', label: 'Tablolar' },
  { value: 'code', label: 'Kod dosyaları' },
  { value: 'media', label: 'Video ve ses' },
  { value: 'archive', label: 'Arşivler' },
]

export function matchesTypeFilter(item: DriveItem, filter: FileTypeFilter): boolean {
  if (filter === 'all') return true
  const resolved = resolveFileType(item.kind, item.mime_type, item.name)
  if (filter === 'media') {
    return resolved === 'video' || resolved === 'audio'
  }
  return resolved === filter
}

export function sortDriveItems(
  items: DriveItem[],
  field: SortField,
  direction: SortDirection
): DriveItem[] {
  const dir = direction === 'asc' ? 1 : -1

  return [...items].sort((a, b) => {
    // Klasörler her zaman dosyaların üstünde kalır
    if (a.kind === 'folder' && b.kind !== 'folder') return -1
    if (a.kind !== 'folder' && b.kind === 'folder') return 1

    if (field === 'updated_at') {
      const timeA = new Date(a.updated_at).getTime() || 0
      const timeB = new Date(b.updated_at).getTime() || 0
      if (timeA !== timeB) return (timeA - timeB) * dir
      return a.name.localeCompare(b.name, 'tr', { sensitivity: 'base' })
    }

    if (field === 'size') {
      const sizeA = a.size ?? 0
      const sizeB = b.size ?? 0
      if (sizeA !== sizeB) return (sizeA - sizeB) * dir
      return a.name.localeCompare(b.name, 'tr', { sensitivity: 'base' })
    }

    return a.name.localeCompare(b.name, 'tr', { sensitivity: 'base' }) * dir
  })
}
