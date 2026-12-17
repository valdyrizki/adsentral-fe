import { test, expect, ok, fail, emptyPage, homeSections, gotoHydrated, type MockApi } from './support/fixtures'
import { makeProduct } from './support/cart'
import { makeTx } from './support/payment'
import type { Locator, Page } from '@playwright/test'

// F-84: tata letak pembeli di layar HP (412 px, seperti UAT-55 putaran 15)
const WIDTH = 412
test.use({ viewport: { width: WIDTH, height: 915 } })

const page1 = <T>(content: T[]) => ({ ...emptyPage(), content, total_elements: content.length, total_pages: 1 })
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString()
const main = (page: Page) => page.getByRole('main')

/** Elemen tampil utuh di layar: tidak terpotong tepi kanan dan tidak perlu geser horizontal */
async function expectInsideViewport(locator: Locator) {
  await expect(locator).toBeVisible()
  const box = (await locator.boundingBox())!
  expect(box.x, 'tepi kiri').toBeGreaterThanOrEqual(0)
  expect(box.x + box.width, 'tepi kanan').toBeLessThanOrEqual(WIDTH)
}

function mockPenaltyWarning(mockApi: MockApi) {
  mockApi.on('GET', '/user/penalty/stat', ok({
    active_points: 5, active_point_merchant: 0, suspend_status: 'WARNING', suspend_until: null, verified_seller: false,
  }))
}

test('daftar transaksi: status dan tombol terlihat tanpa geser horizontal', async ({ page, mockApi }) => {
  mockApi.asRole('BUYER').on('GET', '/tx/buyer', ok(page1([makeTx('TX20261202CY6F4', 'PAY-1', { status: 'PAID', paid_at: hoursAgo(1) })])))

  await gotoHydrated(page, '/transaction')
  await expect(main(page).getByText('#TX20261202CY6F4')).toBeVisible()

  expect(await page.evaluate(() => document.documentElement.scrollWidth), 'lebar halaman').toBeLessThanOrEqual(WIDTH)
  await expectInsideViewport(main(page).getByText('Menunggu konfirmasi dari seller'))
  await expectInsideViewport(main(page).getByRole('button', { name: 'Chat Penjual' }))
})

test('header pengunjung 360 px: logo, keranjang, Daftar, dan Masuk muat; logo juga di footer', async ({ page, mockApi }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  mockApi.on('GET', '/system/settings/public/group', ok([]))
  await gotoHydrated(page, '/tentang-kami')

  const header = page.getByRole('banner')
  await expect(header.getByRole('button', { name: 'Masuk' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth), 'lebar halaman').toBeLessThanOrEqual(360)

  for (const area of [header, page.getByRole('contentinfo')]) {
    const logo = area.getByRole('link', { name: 'Adsentral', exact: true })
    await expect(logo).toHaveAttribute('href', '/')
    await expect(logo.locator('svg')).toBeVisible()
  }
})

for (const width of [360, WIDTH]) {
  test(`/category ${width} px: kartu tidak bertumpuk atau keluar dari latar, nama tidak menutupi gambar`, async ({ page, mockApi }) => {
    await page.setViewportSize({ width, height: 900 })
    const names = ['Facebook', 'Business Manager FB', 'Fanspage FB', 'Instagram', 'X (Twitter)']
    mockApi.on('GET', '/categories', ok(names.map((name, i) => ({ id: i + 1, name, image_url: '/apple-touch-icon.png' }))))
    await gotoHydrated(page, '/category')

    const section = main(page).locator('section', { has: page.getByRole('heading', { name: 'Kategori' }) })
    const area = (await section.boundingBox())!
    expect(await page.evaluate(() => document.documentElement.scrollWidth), 'lebar halaman').toBeLessThanOrEqual(width)

    const cards: { x: number, y: number, right: number, bottom: number }[] = []
    for (const name of names) {
      const card = section.locator('.cursor-pointer', { hasText: name })
      const box = (await card.boundingBox())!
      const image = (await card.getByRole('img', { name }).boundingBox())!
      const label = (await card.getByText(name, { exact: true }).boundingBox())!
      expect(box.x + box.width, `${name}: tepi kanan kartu`).toBeLessThanOrEqual(area.x + area.width)
      expect(label.y, `${name}: nama di bawah gambar`).toBeGreaterThanOrEqual(image.y + image.height - 1)
      expect(label.y + label.height, `${name}: nama di dalam kartu`).toBeLessThanOrEqual(box.y + box.height + 1)
      for (const other of cards) {
        const overlap = box.x < other.right && other.x < box.x + box.width && box.y < other.bottom && other.y < box.y + box.height
        expect(overlap, `${name}: bertumpuk dengan kartu lain`).toBe(false)
      }
      cards.push({ x: box.x, y: box.y, right: box.x + box.width, bottom: box.y + box.height })
    }
  })
}

test('detail transaksi: baris tombol tidak terpotong', async ({ page, mockApi }) => {
  const tx = makeTx('TX20261202CY6F4', 'PAY20261202R8YQ', {
    status: 'DELIVERED', paid_at: hoursAgo(5), confirmed_at: hoursAgo(4), delivered_at: hoursAgo(1),
  })
  mockApi
    .asRole('BUYER')
    .on('GET', '/tx/get/TX20261202CY6F4', ok(tx))
    .on('GET', '/order/discussion/transaction/TX20261202CY6F4', ok(emptyPage()))
    .on('GET', '/order/file/transaction/TX20261202CY6F4', ok(emptyPage()))
    .on('GET', '/review/transaction/TX20261202CY6F4', ok([]))
    .on('GET', '/guarantee/transaction/TX20261202CY6F4', fail(404, 'Tidak ada garansi'))

  await gotoHydrated(page, '/transaction/TX20261202CY6F4')

  for (const name of ['Chat Penjual', 'Tangguhkan', 'Refresh']) {
    await expectInsideViewport(main(page).getByRole('button', { name, exact: true }))
  }
})

/** Detail pesanan seller/admin memakai baris tombol yang sama dengan detail pembeli */
function mockOrderDetail(mockApi: MockApi, role: 'SELLER' | 'ADMIN', status: string) {
  const id = 'TX20261202F2YJS'
  mockApi
    .asRole(role)
    .on('GET', `/tx/get/${id}`, ok(makeTx(id, 'PAY202612023NYD', {
      status, paid_at: hoursAgo(5), confirmed_at: hoursAgo(4), delivered_at: hoursAgo(3), tx_description: 'Penjual Memohon review admin karena : uji',
    })))
    .on('GET', `/order/discussion/transaction/${id}`, ok(emptyPage()))
    .on('GET', `/order/file/transaction/${id}`, ok(emptyPage()))
    .on('GET', `/review/transaction/${id}`, ok([]))
    .on('GET', `/guarantee/transaction/${id}`, fail(404, 'Tidak ada garansi'))
  return id
}

test('detail pesanan seller: baris tombol tidak terpotong', async ({ page, mockApi }) => {
  const id = mockOrderDetail(mockApi, 'SELLER', 'REJECT')

  await gotoHydrated(page, `/seller/order/${id}`)

  for (const name of ['Chat Pembeli', 'Tangguhkan', 'Refresh']) {
    await expectInsideViewport(main(page).getByRole('button', { name, exact: true }))
  }
})

test('detail pesanan admin: baris tombol arbitrase tidak terpotong', async ({ page, mockApi }) => {
  const id = mockOrderDetail(mockApi, 'ADMIN', 'ARBITRAGE')

  await gotoHydrated(page, `/admin/order/${id}`)

  for (const name of ['Refresh', 'Refund Transaksi', 'Batalkan Arbitrase', 'Selesaikan Transaksi']) {
    await expectInsideViewport(main(page).getByRole('button', { name, exact: true }))
  }
})

test('banner peringatan penalty: teks tidak menyempit jadi satu kata per baris', async ({ page, mockApi }) => {
  mockApi.asRole('BUYER').on('GET', '/tx/buyer', ok(page1([])))
  mockPenaltyWarning(mockApi)

  await gotoHydrated(page, '/transaction')
  const text = page.getByText('Peringatan Penalty', { exact: true }).locator('..')
  await expect(text).toContainText('5 poin aktif')

  const box = (await text.boundingBox())!
  expect(box.width, 'lebar kolom teks').toBeGreaterThan(250)
  await expectInsideViewport(page.getByRole('link', { name: 'Lihat Detail' }))
})

// F-85: beranda tanpa kategori (staging setelah reset, prod saat go-live)
test('beranda tanpa kategori: kotak "Tidak ada kategori" tidak keluar dari card', async ({ page, mockApi }) => {
  mockApi.on('GET', '/categories', ok([])).on('GET', '/products/home', ok(homeSections()))

  await gotoHydrated(page, '/')
  const alert = main(page).locator('[data-slot="root"]', { hasText: 'Tidak ada kategori' })
  const card = main(page).locator('div.border.rounded-2xl', { hasText: 'Tidak ada kategori' })
  await expect(alert).toBeVisible()

  const a = (await alert.boundingBox())!
  const c = (await card.boundingBox())!
  expect(a.x, 'tepi kiri').toBeGreaterThanOrEqual(c.x)
  expect(a.x + a.width, 'tepi kanan').toBeLessThanOrEqual(c.x + c.width)
  expect(await page.evaluate(() => document.documentElement.scrollWidth), 'lebar halaman').toBeLessThanOrEqual(WIDTH)
})

test('hero beranda 360 px: kedua tombol sebaris di dalam layar, kotak logo disembunyikan', async ({ page, mockApi }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  mockApi.on('GET', '/categories', ok([])).on('GET', '/products/home', ok(homeSections()))

  await gotoHydrated(page, '/')
  const browse = (await main(page).getByRole('link', { name: 'Jelajahi produk' }).boundingBox())!
  const guide = (await main(page).getByRole('link', { name: 'Cara beli' }).boundingBox())!
  expect(guide.y, 'tombol sebaris').toBe(browse.y)
  expect(guide.x + guide.width, 'tepi kanan tombol').toBeLessThanOrEqual(360)
  await expect(main(page).locator('section', { has: page.getByRole('heading', { level: 1 }) }).locator('svg')).toBeHidden()
  expect(await page.evaluate(() => document.documentElement.scrollWidth), 'lebar halaman').toBeLessThanOrEqual(360)
})

test('bagian produk beranda 360 px: judul dan Lihat Semua di dalam card, halaman tidak melebar (PL-04)', async ({ page, mockApi }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  const products = (from: number, n: number) => Array.from({ length: n }, (_, i) => makeProduct(from + i, { name: `Akun Facebook Ads Limit ${from + i}` }))
  mockApi.on('GET', '/categories', ok([])).on('GET', '/products/home', ok(homeSections({
    best_sellers: products(1, 6), recommended: products(11, 12), newest: products(31, 6),
  })))

  await gotoHydrated(page, '/')
  for (const title of ['Terlaris', 'Rekomendasi', 'Baru Ditambahkan']) {
    const section = main(page).locator('section', { has: page.getByRole('heading', { name: title, exact: true }) })
    const card = (await section.boundingBox())!
    for (const el of [section.getByRole('heading', { name: title }), section.getByRole('link', { name: 'Lihat Semua' })]) {
      const box = (await el.boundingBox())!
      expect(box.x, `tepi kiri ${title}`).toBeGreaterThanOrEqual(card.x)
      expect(box.x + box.width, `tepi kanan ${title}`).toBeLessThanOrEqual(card.x + card.width)
    }
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth), 'lebar halaman').toBeLessThanOrEqual(360)
})

test('"Lihat Semua" di beranda 360 px: langsung ke daftar produk, bukan berhenti di daftar kategori (PL-04)', async ({ page, mockApi }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  const categories = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, name: `Kategori ${i + 1}`, image_url: '/apple-touch-icon.png' }))
  const products = Array.from({ length: 12 }, (_, i) => makeProduct(i + 1, { name: `Akun ${i + 1}` }))
  mockApi
    .on('GET', '/categories', ok(categories))
    .on('GET', '/products/home', ok(homeSections({ recommended: products })))
    .on('GET', '/products', ok({ ...emptyPage(), content: products, total_elements: 12, total_pages: 1 }))

  await gotoHydrated(page, '/')
  await main(page).locator('section', { has: page.getByRole('heading', { name: 'Rekomendasi' }) }).getByRole('link', { name: 'Lihat Semua' }).click()
  await expect(page).toHaveURL(/\/category/)
  await expect(main(page).getByRole('heading', { name: 'Semua Produk' })).toBeInViewport()

  // mencari atau mengurutkan mengubah URL: layar tidak boleh melompat kembali ke daftar kategori
  await main(page).getByPlaceholder('Cari produk...').fill('Akun')
  await expect(page).toHaveURL(/search=Akun/)
  await page.waitForTimeout(500)
  await expect(main(page).getByRole('heading', { name: 'Semua Produk' })).toBeInViewport()
})

// Di bawah lg lebar card 672 px, di atasnya hampir selebar layar: panah bawaan UCarousel (48 px di luar card) melewati tepi layar
for (const width of [660, 1100, 1280]) {
  test(`panah daftar kategori beranda ${width} px: di dalam card, halaman tidak melebar`, async ({ page, mockApi }) => {
    await page.setViewportSize({ width, height: 800 })
    const categories = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, name: `Kategori ${i + 1}`, image_url: '/apple-touch-icon.png' }))
    mockApi.on('GET', '/categories', ok(categories)).on('GET', '/products/home', ok(homeSections()))

    await gotoHydrated(page, '/')
    const card = (await main(page).locator('div.border.rounded-2xl', { has: page.getByRole('heading', { name: 'Category' }) }).boundingBox())!
    for (const name of ['Prev', 'Next']) {
      const box = (await main(page).getByRole('button', { name, exact: true }).boundingBox())!
      expect(box.x, `${name}: tepi kiri`).toBeGreaterThanOrEqual(card.x)
      expect(box.x + box.width, `${name}: tepi kanan`).toBeLessThanOrEqual(card.x + card.width)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth), 'lebar halaman').toBeLessThanOrEqual(width)
  })
}

// F-86, F-87: menu drawer di layar HP (UAT manusia 2026-12-12)
async function openDrawer(page: Page) {
  await page.getByRole('banner').getByRole('button', { name: 'Buka menu' }).click()
  const drawer = page.getByRole('dialog')
  await expect(drawer.getByText('Riwayat Pesanan')).toBeVisible()
  return drawer
}

test('menu drawer pengunjung: tanpa Logout dan Buat Merchant (F-86)', async ({ page, mockApi }) => {
  mockApi.on('GET', '/categories', ok([])).on('GET', '/products/home', ok(homeSections()))

  await gotoHydrated(page, '/')
  const drawer = await openDrawer(page)
  await expect(drawer.getByText('Logout')).toHaveCount(0)
  await expect(drawer.getByText('Buat Merchant')).toHaveCount(0)
  await expect(drawer.getByText('Saldo Belanja')).toHaveCount(0)
})

// akun admin tidak berbelanja (EP04-09), dan SUPER_ADMIN juga admin: sama dengan dropdown Profil desktop
for (const role of ['ADMIN', 'SUPER_ADMIN'] as const) {
  test(`menu drawer ${role}: Dashboard Admin, tanpa Buat Merchant dan Saldo Belanja (F-86)`, async ({ page, mockApi }) => {
    mockApi.asRole(role).on('GET', '/categories', ok([])).on('GET', '/products/home', ok(homeSections()))

    await gotoHydrated(page, '/')
    const drawer = await openDrawer(page)
    await expect(drawer.getByText('Dashboard Admin')).toBeVisible()
    await expect(drawer.getByText('Logout')).toBeVisible()
    await expect(drawer.getByText('Buat Merchant')).toHaveCount(0)
    await expect(drawer.getByText('Saldo Belanja')).toHaveCount(0)
  })
}

test('menu drawer pembeli yang login: Logout dan Buat Merchant tetap ada (F-86)', async ({ page, mockApi }) => {
  mockApi.asRole('BUYER').on('GET', '/categories', ok([])).on('GET', '/products/home', ok(homeSections()))

  await gotoHydrated(page, '/')
  const drawer = await openDrawer(page)
  await expect(drawer.getByText('Logout')).toBeVisible()
  await expect(drawer.getByText('Buat Merchant')).toBeVisible()
})

for (const width of [WIDTH, 360]) {
  test(`menu drawer ${width} px: item tidak terpotong di tepi kiri (F-89)`, async ({ page, mockApi }) => {
    await page.setViewportSize({ width, height: 915 })
    mockApi.asRole('BUYER').on('GET', '/categories', ok([])).on('GET', '/products/home', ok(homeSections()))

    await gotoHydrated(page, '/')
    const drawer = await openDrawer(page)
    // tunggu animasi geser drawer selesai
    await expect.poll(async () => (await drawer.boundingBox())!.x).toBeGreaterThanOrEqual(0)
    for (const name of ['Info Akun', 'Saldo Belanja', 'Logout']) {
      const box = (await drawer.getByRole('link', { name }).or(drawer.getByRole('button', { name })).first().boundingBox())!
      expect(box.x, `tepi kiri ${name}`).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width, `tepi kanan ${name}`).toBeLessThanOrEqual(width)
    }
  })
}

test('tombol menu drawer memakai warna palet, bukan info (biru muda) (F-87)', async ({ page, mockApi }) => {
  mockApi.on('GET', '/categories', ok([])).on('GET', '/products/home', ok(homeSections()))

  await gotoHydrated(page, '/')
  await expect(page.getByRole('banner').getByRole('button', { name: 'Buka menu' })).not.toHaveClass(/\b(bg|text)-info\b/)
})

test('warna info (tombol & badge lain) memakai biru baja palet #284A6E, bukan biru bawaan (F-87)', async ({ page, mockApi }) => {
  mockApi.on('GET', '/categories', ok([])).on('GET', '/products/home', ok(homeSections()))

  await gotoHydrated(page, '/')
  const info = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ui-info').trim())
  expect(info.toLowerCase()).toBe('#284a6e')
})

// F-88: bar filter halaman daftar admin di layar HP (UAT manusia 2026-12-12, awalnya /admin/category).
// Pilihan jumlah per halaman, Refresh, dan tombol aksi utama harus sebaris, bukan bertumpuk satu per baris.
const ADMIN_BARS: { path: string; perPage?: false; action?: string }[] = [
  { path: '/admin/category', action: 'Tambah Kategori' },
  { path: '/admin/account-type', action: 'Tambah Tipe Akun' },
  { path: '/admin/finance/category', action: 'Tambah Kategori' },
  { path: '/admin/finance/journal', action: 'Catat Manual' },
  { path: '/admin/payment-channel', action: 'Sync dari Tripay' },
  { path: '/admin/payment-method', perPage: false, action: 'Tambah Metode' },
  { path: '/admin/voucher', action: 'Tambah Voucher' },
  { path: '/admin/penalty', action: 'Kenakan Penalty' },
  { path: '/admin/users', action: 'Tambah Admin' },
  { path: '/admin/stock', action: 'Reset' },
  { path: '/admin/order' },
  { path: '/admin/payment' },
  { path: '/admin/penalty-rule' },
  { path: '/admin/product' },
  { path: '/admin/product/review' },
  { path: '/admin/verification' },
  { path: '/admin/withdrawal' },
]

for (const bar of ADMIN_BARS) {
  test(`${bar.path} 360 px: jumlah per halaman, Refresh${bar.action ? `, dan ${bar.action}` : ''} sebaris (F-88)`, async ({ page, mockApi }) => {
    const width = 360
    await page.setViewportSize({ width, height: 915 })
    // tanpa handler data: daftar menampilkan error/kosong, bar filter tetap tampil
    mockApi.asRole('SUPER_ADMIN')

    await gotoHydrated(page, bar.path)
    const controls = [
      ...(bar.perPage === false ? [] : [main(page).getByRole('combobox').filter({ hasText: /^\s*(5|10|20|50|100)\s*$/ })]),
      main(page).getByRole('button', { name: 'Refresh', exact: true }).first(),
      ...(bar.action ? [main(page).getByRole('button', { name: bar.action, exact: true })] : []),
    ]
    const boxes = []
    for (const c of controls) {
      await expect(c).toBeVisible()
      const box = (await c.boundingBox())!
      expect(box.x + box.width, 'tepi kanan').toBeLessThanOrEqual(width)
      boxes.push(box)
    }
    for (const b of boxes.slice(1)) expect(Math.abs(b.y - boxes[0]!.y), 'satu baris').toBeLessThanOrEqual(2)
  })
}
