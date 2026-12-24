import { test, expect, ok, emptyPage, gotoHydrated, type MockApi } from './support/fixtures'
import { makeProduct } from './support/cart'

// Mode Libur toko (BE T-72)
const MERCHANT = {
  id: 10, name: 'Toko Tes', slug: 'toko-tes', description: '', logo_url: '', banner_url: '', average_rating: 4.5,
  review_count: 12, status: 'ACTIVE', is_holiday: true, created_at: '2026-01-01T00:00:00', verified_seller: false,
}

function mockProduct(mockApi: MockApi, isHoliday: boolean, isSuspended = false) {
  mockApi
    .on('GET', '/product/1', ok(makeProduct(1, { name: 'Akun Netflix', merchant_id: 10 })))
    .on('GET', '/merchant/get/10', ok({ ...MERCHANT, is_holiday: isHoliday, is_suspended: isSuspended }))
    .on('GET', '/review/product/1', ok(emptyPage()))
}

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
  await expect(main.getByText('Toko Sedang Ditangguhkan')).toHaveCount(0)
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

// Seller disuspend penalti (F-110): produk tersembunyi dari katalog, tetapi bisa dibuka lewat tautan langsung
test('detail produk toko disuspend: keterangan ditangguhkan, tombol beli hilang, chat tetap bisa (F-110)', async ({ page, mockApi }) => {
  mockProduct(mockApi, false, true)

  await gotoHydrated(page, '/product/1')
  const main = page.getByRole('main')
  await expect(main.getByText('Toko Sedang Ditangguhkan')).toBeVisible()
  await expect(main.getByRole('button', { name: 'Beli Sekarang' })).toHaveCount(0)
  await expect(main.getByRole('button', { name: 'Masukan Keranjang' })).toHaveCount(0)
  await expect(main.getByRole('button', { name: 'Chat Penjual' }).first()).toBeVisible()
})

test('halaman toko disuspend: keterangan ditangguhkan (F-110)', async ({ page, mockApi }) => {
  mockApi
    .on('GET', '/merchant/get/10', ok({ ...MERCHANT, is_holiday: false, is_suspended: true }))
    .on('GET', '/products/merchant/10', ok({ ...emptyPage(), content: [makeProduct(8, { name: 'Akun Canva' })], total_elements: 1 }))

  await gotoHydrated(page, '/merchant/10')
  const main = page.getByRole('main')
  await expect(main.getByText('Toko Sedang Ditangguhkan')).toBeVisible()
  await expect(main.getByText('Toko Sedang Libur')).toHaveCount(0)
})
