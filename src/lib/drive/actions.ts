'use client'

import { createClient } from '@/lib/supabase/client'
import type { DriveItem } from '@/lib/drive/items'

export interface ActionResult<T = void> {
  data?: T
  error?: string
}

export interface ShareRecord {
  share_id: string
  item_id: string
  user_id: string
  email: string
  role: 'viewer' | 'editor'
  created_at: string
}

export interface FolderOption {
  id: string
  name: string
  parent_id: string | null
}

const STORAGE_BUCKET = 'drive'

function translateSupabaseError(message: string, fallback: string): string {
  if (!message) return fallback
  const lower = message.toLowerCase()
  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'Bu işlem için yetkiniz bulunmuyor.'
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Bağlantı kurulamadı. İnternet bağlantınızı kontrol edin.'
  }
  if (lower.includes('does not exist') || lower.includes('schema cache')) {
    return 'Veritabanı tablosu henüz hazır değil.'
  }
  return message
}

export async function createFolder(
  name: string,
  parentId: string | null
): Promise<ActionResult<DriveItem>> {
  const trimmed = name.trim()
  if (!trimmed) {
    return { error: 'Klasör adı boş olamaz.' }
  }

  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Oturumunuz sona erdi. Tekrar giriş yapın.' }
  }

  const { data, error } = await supabase
    .from('items')
    .insert({
      owner_id: user.id,
      parent_id: parentId,
      name: trimmed,
      kind: 'folder',
      size: 0,
    })
    .select('*')
    .single()

  if (error) {
    return { error: translateSupabaseError(error.message, 'Klasör oluşturulamadı.') }
  }

  return { data: data as DriveItem }
}

export async function uploadFile(
  file: File,
  parentId: string | null,
  onProgress?: (percent: number) => void
): Promise<ActionResult<DriveItem>> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Oturumunuz sona erdi. Tekrar giriş yapın.' }
  }

  const itemId = crypto.randomUUID()
  const storagePath = `${user.id}/${itemId}`
  const mimeType = file.type || 'application/octet-stream'

  let currentProgress = 12
  onProgress?.(currentProgress)
  const timer = setInterval(() => {
    currentProgress = Math.min(88, currentProgress + 14)
    onProgress?.(currentProgress)
  }, 180)

  try {
    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, file, {
        contentType: mimeType,
        upsert: false,
      })

    if (uploadError) {
      return {
        error: translateSupabaseError(
          uploadError.message,
          'Dosya yüklenemedi. Bağlantınızı kontrol edin.'
        ),
      }
    }

    onProgress?.(94)

    const { data, error: insertError } = await supabase
      .from('items')
      .insert({
        id: itemId,
        owner_id: user.id,
        parent_id: parentId,
        name: file.name,
        kind: 'file',
        mime_type: mimeType,
        size: file.size,
        storage_path: storagePath,
      })
      .select('*')
      .single()

    if (insertError) {
      // Veritabanı kaydı başarısız olursa Storage'daki yetim dosyayı temizle
      await supabase.storage.from(STORAGE_BUCKET).remove([storagePath])
      return {
        error: translateSupabaseError(
          insertError.message,
          'Dosya kaydı oluşturulamadı.'
        ),
      }
    }

    onProgress?.(100)
    return { data: data as DriveItem }
  } catch (err) {
    const message = err instanceof Error ? err.message : ''
    return {
      error: translateSupabaseError(
        message,
        'Dosya yüklenemedi. Bağlantınızı kontrol edin.'
      ),
    }
  } finally {
    clearInterval(timer)
  }
}

export async function getSignedFileUrl(
  storagePath: string,
  downloadFilename?: string
): Promise<ActionResult<string>> {
  const supabase = createClient()
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(
      storagePath,
      300,
      downloadFilename ? { download: downloadFilename } : undefined
    )

  if (error || !data?.signedUrl) {
    return {
      error: translateSupabaseError(
        error?.message || '',
        'Dosya bağlantısı oluşturulamadı.'
      ),
    }
  }

  return { data: data.signedUrl }
}

export async function renameItem(
  id: string,
  newName: string
): Promise<ActionResult<DriveItem>> {
  const trimmed = newName.trim()
  if (!trimmed) {
    return { error: 'Ad boş olamaz.' }
  }

  const supabase = createClient()
  const { data, error } = await supabase
    .from('items')
    .update({ name: trimmed })
    .eq('id', id)
    .select('*')
    .single()

  if (error) {
    return { error: translateSupabaseError(error.message, 'Yeniden adlandırılamadı.') }
  }

  return { data: data as DriveItem }
}

export async function toggleStarItem(
  id: string,
  starred: boolean
): Promise<ActionResult<DriveItem>> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('items')
    .update({ starred })
    .eq('id', id)
    .select('*')
    .single()

  if (error) {
    return { error: translateSupabaseError(error.message, 'Yıldız durumu güncellenemedi.') }
  }

  return { data: data as DriveItem }
}

export async function moveItem(
  id: string,
  newParentId: string | null
): Promise<ActionResult<DriveItem>> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('items')
    .update({ parent_id: newParentId })
    .eq('id', id)
    .select('*')
    .single()

  if (error) {
    return { error: translateSupabaseError(error.message, 'Öğe taşınamadı.') }
  }

  return { data: data as DriveItem }
}

export async function listUserFolders(): Promise<ActionResult<FolderOption[]>> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Oturumunuz sona erdi.' }
  }

  const { data, error } = await supabase
    .from('items')
    .select('id, name, parent_id')
    .eq('owner_id', user.id)
    .eq('kind', 'folder')
    .is('trashed_at', null)
    .order('name', { ascending: true })

  if (error) {
    return { error: translateSupabaseError(error.message, 'Klasörler yüklenemedi.') }
  }

  return { data: (data || []) as FolderOption[] }
}

export async function trashItem(id: string): Promise<ActionResult> {
  const supabase = createClient()
  const { error } = await supabase
    .from('items')
    .update({ trashed_at: new Date().toISOString() })
    .eq('id', id)

  if (error) {
    return { error: translateSupabaseError(error.message, 'Çöp kutusuna taşınamadı.') }
  }

  return {}
}

export async function restoreItem(id: string): Promise<ActionResult> {
  const supabase = createClient()
  const { error } = await supabase
    .from('items')
    .update({ trashed_at: null })
    .eq('id', id)

  if (error) {
    return { error: translateSupabaseError(error.message, 'Öğe geri yüklenemedi.') }
  }

  return {}
}

export async function permanentDeleteItem(item: DriveItem): Promise<ActionResult> {
  const supabase = createClient()
  const pathsToRemove: string[] = []

  if (item.kind === 'folder') {
    const { data: descendants, error: rpcError } = await supabase.rpc(
      'descendant_paths',
      { p_folder_id: item.id }
    )
    if (!rpcError && Array.isArray(descendants)) {
      for (const row of descendants as { storage_path: string | null }[]) {
        if (row.storage_path) pathsToRemove.push(row.storage_path)
      }
    }
  } else if (item.storage_path) {
    pathsToRemove.push(item.storage_path)
  }

  if (pathsToRemove.length > 0) {
    await supabase.storage.from(STORAGE_BUCKET).remove(pathsToRemove)
  }

  const { error } = await supabase.from('items').delete().eq('id', item.id)

  if (error) {
    return { error: translateSupabaseError(error.message, 'Öğe kalıcı olarak silinemedi.') }
  }

  return {}
}

export async function emptyTrash(trashedItems: DriveItem[]): Promise<ActionResult> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Oturumunuz sona erdi.' }
  }

  const pathsToRemove: string[] = []

  for (const item of trashedItems) {
    if (item.kind === 'folder') {
      const { data: descendants } = await supabase.rpc('descendant_paths', {
        p_folder_id: item.id,
      })
      if (Array.isArray(descendants)) {
        for (const row of descendants as { storage_path: string | null }[]) {
          if (row.storage_path) pathsToRemove.push(row.storage_path)
        }
      }
    } else if (item.storage_path) {
      pathsToRemove.push(item.storage_path)
    }
  }

  if (pathsToRemove.length > 0) {
    await supabase.storage.from(STORAGE_BUCKET).remove(pathsToRemove)
  }

  const { error } = await supabase
    .from('items')
    .delete()
    .eq('owner_id', user.id)
    .not('trashed_at', 'is', null)

  if (error) {
    return { error: translateSupabaseError(error.message, 'Çöp kutusu boşaltılamadı.') }
  }

  return {}
}

export async function listShares(
  itemId: string
): Promise<ActionResult<ShareRecord[]>> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc('list_shares', {
    p_item_id: itemId,
  })

  if (error) {
    return {
      error: translateSupabaseError(error.message, 'Paylaşımlar yüklenemedi.'),
    }
  }

  return { data: (data || []) as ShareRecord[] }
}

export async function shareItem(
  itemId: string,
  email: string,
  role: 'viewer' | 'editor'
): Promise<ActionResult<ShareRecord>> {
  const trimmed = email.trim().toLowerCase()
  if (!trimmed || !trimmed.includes('@')) {
    return { error: 'Geçerli bir e-posta adresi girin.' }
  }

  const supabase = createClient()
  const { data, error } = await supabase.rpc('share_item', {
    p_item_id: itemId,
    p_email: trimmed,
    p_role: role,
  })

  if (error) {
    return {
      error: translateSupabaseError(error.message, 'Öğe paylaşılamadı.'),
    }
  }

  const result = data as {
    share_id: string
    item_id: string
    user_id: string
    email: string
    role: 'viewer' | 'editor'
  }

  return {
    data: {
      share_id: result.share_id,
      item_id: result.item_id,
      user_id: result.user_id,
      email: result.email,
      role: result.role,
      created_at: new Date().toISOString(),
    },
  }
}

export async function updateShareRole(
  shareId: string,
  role: 'viewer' | 'editor'
): Promise<ActionResult> {
  const supabase = createClient()
  const { error } = await supabase
    .from('shares')
    .update({ role })
    .eq('id', shareId)

  if (error) {
    return {
      error: translateSupabaseError(error.message, 'Yetki güncellenemedi.'),
    }
  }

  return {}
}

export async function removeShare(shareId: string): Promise<ActionResult> {
  const supabase = createClient()
  const { error } = await supabase.from('shares').delete().eq('id', shareId)

  if (error) {
    return {
      error: translateSupabaseError(error.message, 'Paylaşım kaldırılamadı.'),
    }
  }

  return {}
}

export async function searchDriveItems(
  query: string
): Promise<ActionResult<DriveItem[]>> {
  const trimmed = query.trim()
  if (!trimmed) return { data: [] }

  const supabase = createClient()
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .is('trashed_at', null)
    .ilike('name', `%${trimmed}%`)
    .order('kind', { ascending: false })
    .order('name', { ascending: true })
    .limit(50)

  if (error) {
    return {
      error: translateSupabaseError(error.message, 'Arama yapılamadı.'),
    }
  }

  return { data: (data || []) as DriveItem[] }
}
