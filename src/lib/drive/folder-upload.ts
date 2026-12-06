export interface UploadFileEntry {
  file: File
  /** Dosyanın klasör yolunu içeren göreli yolu (örn: "Proje/Alt/rapor.pdf"). Kök dosya ise sadece "rapor.pdf". */
  relativePath: string
}

interface WebkitFileSystemEntry {
  isFile: boolean
  isDirectory: boolean
  name: string
  file?: (
    success: (file: File) => void,
    error?: (err: DOMException) => void
  ) => void
  createReader?: () => {
    readEntries: (
      success: (entries: WebkitFileSystemEntry[]) => void,
      error?: (err: DOMException) => void
    ) => void
  }
}

function readAllDirectoryEntries(
  reader: NonNullable<WebkitFileSystemEntry['createReader']> extends () => infer R
    ? R
    : never
): Promise<WebkitFileSystemEntry[]> {
  return new Promise((resolve, reject) => {
    const results: WebkitFileSystemEntry[] = []
    function readNext() {
      reader.readEntries((batch) => {
        if (batch.length === 0) {
          resolve(results)
        } else {
          results.push(...batch)
          readNext()
        }
      }, reject)
    }
    readNext()
  })
}

async function traverseEntry(
  entry: WebkitFileSystemEntry,
  parentPath: string
): Promise<UploadFileEntry[]> {
  const currentPath = parentPath ? `${parentPath}/${entry.name}` : entry.name

  if (entry.isFile && entry.file) {
    const file = await new Promise<File>((resolve, reject) => {
      entry.file!(resolve, reject)
    })
    return [{ file, relativePath: currentPath }]
  }

  if (entry.isDirectory && entry.createReader) {
    const reader = entry.createReader()
    const children = await readAllDirectoryEntries(reader)
    const nested: UploadFileEntry[] = []
    for (const child of children) {
      const childFiles = await traverseEntry(child, currentPath)
      nested.push(...childFiles)
    }
    return nested
  }

  return []
}

/**
 * Drag & Drop DataTransfer içinden hem tekil dosyaları hem de iç içe klasörleri çıkarır.
 */
export async function extractDroppedEntries(
  dataTransfer: DataTransfer
): Promise<UploadFileEntry[]> {
  const items = Array.from(dataTransfer.items || [])
  const entries: WebkitFileSystemEntry[] = []

  for (const item of items) {
    const withWebkit = item as DataTransferItem & {
      webkitGetAsEntry?: () => WebkitFileSystemEntry | null
    }
    const entry = withWebkit.webkitGetAsEntry?.()
    if (entry) {
      entries.push(entry)
    }
  }

  if (entries.length > 0) {
    const allFiles: UploadFileEntry[] = []
    for (const entry of entries) {
      const extracted = await traverseEntry(entry, '')
      allFiles.push(...extracted)
    }
    return allFiles
  }

  // Fallback: normal FileList
  return Array.from(dataTransfer.files || []).map((file) => ({
    file,
    relativePath: file.webkitRelativePath || file.name,
  }))
}

/**
 * <input type="file" webkitdirectory /> sonucunu UploadFileEntry listesine çevirir.
 */
export function extractFileListEntries(fileList: FileList | File[]): UploadFileEntry[] {
  return Array.from(fileList).map((file) => ({
    file,
    relativePath: file.webkitRelativePath || file.name,
  }))
}

/**
 * Göreli yoldan üst klasör parçalarını döndürür.
 * Örn: "Proje/2026/rapor.pdf" -> ["Proje", "2026"]
 * Örn: "rapor.pdf" -> []
 */
export function getFolderSegments(relativePath: string): string[] {
  const parts = relativePath.split('/').filter(Boolean)
  if (parts.length <= 1) return []
  return parts.slice(0, -1)
}
