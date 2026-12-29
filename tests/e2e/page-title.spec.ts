import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect, ok, emptyPage, gotoHydrated, type Role } from './support/fixtures'
import { makeProduct } from './support/cart'
import { makeTx } from './support/payment'

const PAGES_DIR = join(process.cwd(), 'app/pages')

// Tanpa judul, tab browser menampilkan URL. Halaman baru wajib punya label (dipakai app.vue) atau useHead sendiri.
test('Semua halaman punya judul tab', () => {
  const missing = (readdirSync(PAGES_DIR, { recursive: true }) as string[])
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => file.endsWith('.vue') && file !== 'index.vue') // beranda memakai judul bawaan app.vue
    .filter((file) => {
      const source = readFileSync(join(PAGES_DIR, file), 'utf8')
      return !/definePageMeta\(\{[^}]*\blabel:/.test(source) && !/useHead\(/.test(source)
    })
  expect(missing).toEqual([])
})

test('Judul tab sudah ada di HTML dari server', async ({ page }) => {
  const html = async (path: string) => (await page.request.get(path)).text()
  expect(await html('/')).toContain('<title>Adsentral — Marketplace Produk Digital</title>')
  expect(await html('/login')).toContain('<title>Masuk — Adsentral</title>')
  // kata kunci dari URL tidak boleh lolos sebagai HTML
  expect(await html(`/search?q=${encodeURIComponent('</title><script>x()</script>')}`)).not.toContain('<script>x()')
})

const TITLES: [Role | null, [path: string, title: string][]][] = [
  [null, [
    ['/', 'Adsentral — Marketplace Produk Digital'],
    ['/register', 'Daftar — Adsentral'],
    ['/forgot-password', 'Lupa Kata Sandi — Adsentral'],
    ['/category', 'Kategori — Adsentral'],
    ['/cart', 'Keranjang Belanja — Adsentral'],
    ['/search', 'Pencarian — Adsentral'],
    ['/search?q=tiktok', 'Pencarian "tiktok" — Adsentral'],
    ['/tentang-kami', 'Tentang Kami — Adsentral'],
  ]],
  ['BUYER', [
    ['/transaction', 'Riwayat Transaksi — Adsentral'],
    ['/transaction/TX-1', 'Pesanan #TX-1 — Adsentral'],
    ['/payment', 'Riwayat Pembayaran — Adsentral'],
    ['/balance', 'Saldo Saya — Adsentral'],
    ['/guarantee', 'Klaim Garansi — Adsentral'],
    ['/guarantee/1', 'Detail Klaim Garansi — Adsentral'],
    ['/chat', 'Chat — Adsentral'],
    ['/notification', 'Notifikasi — Adsentral'],
    ['/penalty', 'Riwayat Penalty — Adsentral'],
    ['/profile', 'Profil Saya — Adsentral'],
    ['/merchant/create', 'Buat Toko — Adsentral'],
  ]],
  ['SELLER', [
    ['/seller/dashboard', 'Dashboard — Seller Adsentral'],
    ['/seller/order', 'Orders — Seller Adsentral'],
    ['/seller/order/TX-1', 'Pesanan #TX-1 — Seller Adsentral'],
    ['/seller/product/create', 'Buat Produk — Seller Adsentral'],
    ['/seller/product/edit/1', 'Edit Produk — Seller Adsentral'],
  ]],
  ['ADMIN', [
    ['/admin/dashboard', 'Dashboard — Admin Adsentral'],
    ['/admin/order/TX-1', 'Pesanan #TX-1 — Admin Adsentral'],
    ['/admin/settings/system', 'Parameter Sistem — Admin Adsentral'],
  ]],
]

for (const [role, pages] of TITLES) {
  test(`Judul tab sesuai halaman: ${role ?? 'pengunjung'}`, async ({ page, mockApi }) => {
    test.setTimeout(180_000)
    if (role) mockApi.asRole(role)
    // detail pesanan tanpa data = halaman error 403 (F-111), jadi pesanannya harus ada
    mockApi.on('GET', '/tx/get/TX-1', ok(makeTx('TX-1', 'PAY-1')))
    for (const [path, title] of pages) {
      await gotoHydrated(page, path)
      await expect(page, path).toHaveTitle(title)
    }
  })
}

test('Judul tab memakai nama produk dan nama toko', async ({ page, mockApi }) => {
  mockApi.on('GET', '/product/1', ok(makeProduct(1, { name: 'Akun TikTok Ads' })))
  mockApi.on('GET', '/merchant/get/10', ok({ id: 10, name: 'Toko Contoh', created_at: '2026-11-01T10:00:00' }))
  mockApi.on('GET', '/products/merchant/10', ok(emptyPage()))

  await gotoHydrated(page, '/product/1')
  await expect(page).toHaveTitle('Akun TikTok Ads — Adsentral')
  await gotoHydrated(page, '/merchant/10')
  await expect(page).toHaveTitle('Toko Contoh — Adsentral')
})

test('Judul tab ikut berganti saat pindah menu', async ({ page, mockApi }) => {
  mockApi.asRole('SELLER').on('GET', '/tx/get/TX-1', ok(makeTx('TX-1', 'PAY-1')))
  await gotoHydrated(page, '/seller/order/TX-1')
  await expect(page).toHaveTitle('Pesanan #TX-1 — Seller Adsentral')

  // dari halaman berjudul sendiri kembali ke judul dari label
  await page.getByRole('link', { name: 'Rekening Bank' }).click()
  await expect(page).toHaveTitle('Rekening Bank — Seller Adsentral')
  await page.getByRole('link', { name: 'Menu Utama' }).click()
  await expect(page).toHaveTitle('Adsentral — Marketplace Produk Digital')
})

// Role-guard menolak di navigasi awal, sebelum app.vue pernah tampil (F-113)
for (const path of ['/admin/withdrawal/1', '/seller/dashboard']) {
  test(`Halaman 403 role-guard ${path} tetap berjudul (F-113)`, async ({ page, mockApi }) => {
    mockApi.asRole('BUYER')
    await page.goto(path)
    await expect(page.getByText('403', { exact: true })).toBeVisible()
    await expect(page).toHaveTitle('Error 403 — Adsentral')

    // judul error tidak tertinggal setelah pindah halaman
    await page.getByRole('button', { name: 'Ke Beranda' }).click()
    await expect(page).toHaveTitle('Adsentral — Marketplace Produk Digital')
  })
}
