/**
 * Issue #4 Uçtan Uca RLS ve Paylaşım Testi:
 * İki farklı kullanıcı arasında klasör + alt dosya paylaşımı, viewer/editor yetki kontrolü ve erişim kaldırma.
 * Çalıştırma: node --env-file=.env.local scripts/test-rls-sharing.mjs
 */
import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

const USER_A = {
  email: process.env.TEST_USER_A_EMAIL || 'minidrive.test.user1@gmail.com',
  password: process.env.TEST_USER_A_PASSWORD || 'Password123*',
}
const USER_B = {
  email: process.env.TEST_USER_B_EMAIL || 'minidrive.test.user2@gmail.com',
  password: process.env.TEST_USER_B_PASSWORD || 'Password123*',
}

if (!url || !anonKey) {
  console.error('❌ NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY gerekli.')
  process.exit(1)
}

async function signIn(creds) {
  const client = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { data, error } = await client.auth.signInWithPassword(creds)
  if (error || !data.user) {
    throw new Error(`${creds.email} giriş hatası: ${error?.message}`)
  }
  return { client, user: data.user }
}

async function run() {
  console.log('🚀 Issue #4 Paylaşım ve RLS testleri başlıyor...\n')

  const { client: clientA, user: userA } = await signIn(USER_A)
  const { client: clientB } = await signIn(USER_B)

  // 1. Kullanıcı A kök klasör + alt dosya oluşturur
  const { data: folder, error: folderErr } = await clientA
    .from('items')
    .insert({ owner_id: userA.id, parent_id: null, name: `RLS Test Klasörü ${Date.now()}`, kind: 'folder' })
    .select('*')
    .single()
  assert.ifError(folderErr)

  const { data: childFile, error: fileErr } = await clientA
    .from('items')
    .insert({
      owner_id: userA.id,
      parent_id: folder.id,
      name: 'gizli-not.txt',
      kind: 'file',
      mime_type: 'text/plain',
      size: 128,
    })
    .select('*')
    .single()
  assert.ifError(fileErr)
  console.log('✅ Kullanıcı A klasör ve alt dosya oluşturdu.')

  try {
    // 2. Paylaşım öncesi Kullanıcı B erişememeli
    const { data: beforeShare } = await clientB.from('items').select('id').eq('id', childFile.id)
    assert.equal(beforeShare?.length || 0, 0, 'Paylaşım öncesi Kullanıcı B dosyayı görmemeli')
    console.log('✅ Paylaşım öncesi RLS izolasyonu doğrulandı.')

    // 3. Kullanıcı A klasörü viewer olarak Kullanıcı B ile paylaşır
    const { data: shareRes, error: shareErr } = await clientA.rpc('share_item', {
      p_item_id: folder.id,
      p_email: USER_B.email,
      p_role: 'viewer',
    })
    assert.ifError(shareErr)
    assert.equal(shareRes.role, 'viewer')

    // 4. Kullanıcı B alt dosyayı miras yoluyla okuyabilmeli
    const { data: inherited } = await clientB.from('items').select('id, name').eq('id', childFile.id)
    assert.equal(inherited?.length, 1, 'Kullanıcı B paylaşılan klasörün alt dosyasını görebilmeli')
    console.log('✅ Rekürsif klasör paylaşım mirası (viewer) doğrulandı.')

    // 5. Viewer rolü alt dosyayı yeniden adlandıramamalı
    const { data: blockedUpdate } = await clientB
      .from('items')
      .update({ name: 'izinsiz.txt' })
      .eq('id', childFile.id)
      .select('id')
    assert.equal(blockedUpdate?.length || 0, 0, 'Viewer düzenleme yapamamalı')
    console.log('✅ Viewer yazma koruması doğrulandı.')

    // 6. Rol editor'a yükseltilir -> Kullanıcı B yeniden adlandırabilmeli
    const { error: upgradeErr } = await clientA.rpc('share_item', {
      p_item_id: folder.id,
      p_email: USER_B.email,
      p_role: 'editor',
    })
    assert.ifError(upgradeErr)

    const { data: allowedUpdate, error: allowErr } = await clientB
      .from('items')
      .update({ name: 'duzenlendi.txt' })
      .eq('id', childFile.id)
      .select('name')
      .single()
    assert.ifError(allowErr)
    assert.equal(allowedUpdate.name, 'duzenlendi.txt')
    console.log('✅ Editor rolü düzenleme yetkisi doğrulandı.')

    // 7. list_shares kontrolü ve paylaşım kaldırma
    const { data: shareList, error: listErr } = await clientA.rpc('list_shares', {
      p_item_id: folder.id,
    })
    assert.ifError(listErr)
    assert.equal(shareList.length, 1)

    const { error: delShareErr } = await clientA
      .from('shares')
      .delete()
      .eq('id', shareList[0].share_id)
    assert.ifError(delShareErr)

    const { data: afterRevoke } = await clientB.from('items').select('id').eq('id', childFile.id)
    assert.equal(afterRevoke?.length || 0, 0, 'Paylaşım kaldırıldıktan sonra erişim kesilmeli')
    console.log('✅ Erişim kaldırma ve RLS iptali doğrulandı.')
  } finally {
    // Temizlik
    await clientA.from('items').delete().eq('id', folder.id)
  }

  console.log('\n🎉 Issue #4 TÜM PAYLAŞIM VE RLS TESTLERİ BAŞARIYLA GEÇTİ.')
}

run().catch((err) => {
  console.error('❌ Test hatası:', err.message)
  process.exit(1)
})
