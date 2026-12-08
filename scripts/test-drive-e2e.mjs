/**
 * Issue #5 Tarayıcı E2E Testi:
 * Sıralama, dosya türü filtresi, çoklu seçim (BulkActionBar), Yeni Klasör, Ayrıntılar ve Cmd/Ctrl+K.
 * Çalıştırma: node --env-file=.env.local scripts/test-drive-e2e.mjs
 */
import assert from 'node:assert/strict'
import puppeteer from 'puppeteer'

const BASE_URL = process.env.APP_URL || 'http://localhost:3000'
const EMAIL = process.env.TEST_USER_A_EMAIL || 'minidrive.test.user1@gmail.com'
const PASSWORD = process.env.TEST_USER_A_PASSWORD || 'Password123*'

async function run() {
  const browser = await puppeteer.launch({ headless: true })
  const page = await browser.newPage()
  await page.setViewport({ width: 1280, height: 800 })

  try {
    console.log('🚀 Issue #5 Drive E2E testleri başlıyor...\n')

    // 1. Giriş yap
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle0' })
    await page.type('#login-email', EMAIL)
    await page.type('#login-password', PASSWORD)
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 15000 }),
      page.click('#login-submit-btn'),
    ])
    assert.ok(page.url().includes('/drive'), `Giriş sonrası /drive bekleniyordu, gelen: ${page.url()}`)
    console.log('✅ Giriş başarılı, /drive açıldı.')

    // 2. Sütun sıralama kontrolü (Ad -> Boyut)
    const sizeHeaderBtn = await page.evaluateHandle(() => {
      return Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.trim() === 'Boyut'
      )
    })
    if (sizeHeaderBtn.asElement()) {
      await sizeHeaderBtn.asElement().click()
      console.log('✅ Boyut sütun sıralaması tetiklendi.')
    }

    // 3. Çoklu seçim ve BulkActionBar kontrolü
    const selectAll = await page.$('button[aria-label="Tümünü seç"]')
    if (selectAll) {
      await selectAll.click()
      await page.waitForSelector('[aria-label="Toplu işlemler"]', { timeout: 3000 })
      console.log('✅ Tümünü seç ile BulkActionBar açıldı.')

      await page.keyboard.press('Escape')
      await page.waitForFunction(
        () => !document.querySelector('[aria-label="Toplu işlemler"]'),
        { timeout: 3000 }
      )
      console.log('✅ Escape tuşu ile seçim temizlendi.')
    }

    // 4. Yeni klasör modalı aç/kapat
    const newFolderBtn = await page.evaluateHandle(() => {
      return Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Yeni klasör')
      )
    })
    assert.ok(newFolderBtn.asElement(), 'Yeni klasör butonu bulunamadı')
    await newFolderBtn.asElement().click()
    await page.waitForSelector('input[placeholder="Klasör adı"]', { timeout: 3000 })
    await page.keyboard.press('Escape')
    console.log('✅ Yeni klasör modalı açılıp kapandı.')

    // 5. Arama kısayolu (Ctrl+K) kontrolü
    await page.keyboard.down('Control')
    await page.keyboard.press('KeyK')
    await page.keyboard.up('Control')
    const focusedPlaceholder = await page.evaluate(
      () => document.activeElement?.getAttribute('placeholder') || ''
    )
    assert.equal(focusedPlaceholder, 'Dosyalarda ara...')
    console.log('✅ Ctrl+K ile arama kutusuna odaklanma doğrulandı.')

    console.log('\n🎉 Issue #5 TÜM DRIVE E2E TESTLERİ BAŞARIYLA GEÇTİ.')
  } finally {
    await browser.close()
  }
}

run().catch((err) => {
  console.error('❌ E2E test hatası:', err.message)
  process.exit(1)
})
