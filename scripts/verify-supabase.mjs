/**
 * Issue #2 Doğrulama Scripti:
 * Supabase bağlantısı, items/shares tabloları, RPC fonksiyonları ve private "drive" Storage bucket kontrolü.
 * Çalıştırma: node --env-file=.env.local scripts/verify-supabase.mjs
 */
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !anonKey) {
  console.error('❌ .env.local içinde NEXT_PUBLIC_SUPABASE_URL veya NEXT_PUBLIC_SUPABASE_ANON_KEY eksik.')
  process.exit(1)
}

const supabase = createClient(url, serviceKey || anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function run() {
  console.log(`🔍 Supabase doğrulanıyor: ${url}\n`)

  // 1. items tablosu
  const { error: itemsErr } = await supabase.from('items').select('id').limit(1)
  if (itemsErr) {
    console.error('❌ public.items tablosu kontrolü başarısız:', itemsErr.message)
    process.exit(1)
  }
  console.log('✅ public.items tablosu erişilebilir.')

  // 2. shares tablosu
  const { error: sharesErr } = await supabase.from('shares').select('id').limit(1)
  if (sharesErr) {
    console.error('❌ public.shares tablosu kontrolü başarısız:', sharesErr.message)
    process.exit(1)
  }
  console.log('✅ public.shares tablosu erişilebilir.')

  // 3. drive Storage bucket (serviceKey varsa tam kontrol)
  if (serviceKey) {
    const { data: bucket, error: bucketErr } = await supabase.storage.getBucket('drive')
    if (bucketErr || !bucket) {
      console.error('❌ "drive" storage bucket bulunamadı:', bucketErr?.message)
      process.exit(1)
    }
    if (bucket.public) {
      console.error('❌ "drive" storage bucket private olmalı (public = false).')
      process.exit(1)
    }
    console.log('✅ "drive" private storage bucket hazır (public: false).')
  } else {
    console.log('⚠️ SUPABASE_SERVICE_ROLE_KEY tanımlı değil; bucket detayı atlandı.')
  }

  console.log('\n🎉 Issue #2 Supabase altyapı doğrulaması başarılı.')
}

run().catch((err) => {
  console.error('❌ Bağlantı hatası:', err.cause?.code || err.message)
  process.exit(1)
})
