import { test, expect, ok, emptyPage, gotoHydrated, type MockApi } from './support/fixtures'
import { makeProduct } from './support/cart'

// Mode Libur & produk yang bisa dibeli (PL-04 tahap 1; BE T-72, T-73)
const MERCHANT = {
  id: 10, name: 'Toko Tes', slug: 'toko-tes', description: '', logo_url: '', banner_url: '', average_rating: 4.5,
  review_count: 12, status: 'ACTIVE', is_holiday: true, created_at: '2026-01-01T00:00:00', verified_seller: false,
}

function mockProduct(mockApi: MockApi, isHoliday: boolean) {
  mockApi
    .on('GET', '/product/1', ok(makeProduct(1, { name: 'Akun Netflix', merchant_id: 10 })))
    .on('GET', '/merchant/get/10', ok({ ...MERCHANT, is_holiday: isHoliday }))
    .on('GET', '/review/product/1', ok(emptyPage()))
}

test('beranda meminta daftar yang bisa dibeli (home=true)', async ({ page, mockApi }) => {
  const queries: URLSearchParams[] = []
  mockApi.on('GET', '/categories', ok([])).on('GET', '/products', (_r, url) => {
    queries.push(url.searchParams)
    return ok({ ...emptyPage(), content: [makeProduct(1, { name: 'Akun Netflix' })], total_elements: 1 })
  })

  await gotoHydrated(page, '/')
  await expect(page.getByRole('main').locator('a', { hasText: 'Akun Netflix' })).toBeVisible()
  expect(queries[0]!.get('home')).toBe('true')
  expect(queries[0]!.get('size')).toBe('12')
})

test('detail produk toko libur: keterangan libur, tombol beli hilang, chat tetap bisa', async ({ page, mockApi }) => {
  mockProduct(mockApi, true)

  await gotoHydrated(page, '/product/1')
  const main = page.getByRole('main')
  await expect(main.getByText('Toko Sedang Libur')).toBeVisible()
  await expect(main.getByRole('button', { name: 'Beli Sekarang' })).toHaveCount(0)
  await expect(main.getByRole('button', { name: 'Masukan Keranjang' })).toHaveCount(0)
  await expect(main.getByRole('button', { name: 'Chat Penjual' }).first()).toBeVisible()
})

test('detail produk toko buka: tombol beli tampil tanpa keterangan libur', async ({ page, mockApi }) => {
  mockProduct(mockApi, false)

  await gotoHydrated(page, '/product/1')
  const main = page.getByRole('main')
  await expect(main.getByText('Toko Tes').first()).toBeVisible()
  await expect(main.getByRole('button', { name: 'Beli Sekarang' })).toBeVisible()
  await expect(main.getByText('Toko Sedang Libur')).toHaveCount(0)
})

test('halaman toko libur: keterangan libur, produk tetap tampil', async ({ page, mockApi }) => {
  mockApi
    .on('GET', '/merchant/get/10', ok(MERCHANT))
    .on('GET', '/products/merchant/10', ok({ ...emptyPage(), content: [makeProduct(8, { name: 'Akun Canva' })], total_elements: 1 }))

  await gotoHydrated(page, '/merchant/10')
  const main = page.getByRole('main')
  await expect(main.getByText('Toko Sedang Libur')).toBeVisible()
  await expect(main.locator('a', { hasText: 'Akun Canva' })).toBeVisible()
})
