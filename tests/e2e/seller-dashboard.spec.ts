import { test, expect, ok, fail, emptyPage, gotoHydrated } from './support/fixtures'
import { makeTx } from './support/payment'
import type { Page } from '@playwright/test'

const main = (page: Page) => page.getByRole('main')
const penaltyCard = (page: Page) =>
  main(page).locator('div', { has: page.getByText('Status Penalty Akun') }).filter({ hasText: 'poin aktif' }).last()

test.describe('Dashboard seller', () => {
  test('ringkasan keuangan & produk dari endpoint ringkasan; satu ringkasan gagal tidak menyembunyikan yang lain', async ({ page, mockApi }) => {
    mockApi.asRole('SELLER')
      .on('GET', '/seller/finance/summary', ok({ today_transaction_amount: 150000, total_income: 2500000, withdrawn: 1000000 }))
      .on('GET', '/seller/products/summary', ok({ active: 7, in_review: 2, blocked: 1 }))
      .on('GET', '/seller/orders/summary', fail(500, 'Gagal memuat ringkasan pesanan'))
      .on('GET', '/tx/seller', ok(emptyPage()))
      .on('GET', '/user/penalty/stat', ok(null))

    await gotoHydrated(page, '/seller/dashboard')
    const m = main(page)
    await expect(m.getByText('Rp 2.500.000').first()).toBeVisible()
    await expect(m.getByText('Rp 1.000.000').first()).toBeVisible()
    await expect(m.getByText('Produk sedang direview')).toBeVisible()
    await expect(m.getByText('Gagal memuat ringkasan pesanan').first()).toBeVisible()
    await expect(m.getByText('dari 20 pesanan terbaru').first()).toBeVisible()
  })

  test('grafik pendapatan: pesanan DONE/COMPLETE bulan ini tampil sebagai batang (F-114)', async ({ page, mockApi }) => {
    const created_at = new Date().toISOString().slice(0, 19)
    mockApi.asRole('SELLER')
      .on('GET', '/tx/seller', ok({ ...emptyPage(), total_elements: 3, content: [
        makeTx('TX-1', 'PAY-1', { status: 'COMPLETE', total_price: 100000, created_at }),
        makeTx('TX-2', 'PAY-2', { status: 'DONE', total_price: 50000, created_at }),
        makeTx('TX-3', 'PAY-3', { status: 'CANCELLED', total_price: 70000, created_at }),
      ] }))

    await gotoHydrated(page, '/seller/dashboard')
    const months = main(page).getByRole('list', { name: 'Pendapatan 6 bulan terakhir' }).getByRole('listitem')
    await expect(months).toHaveCount(6)
    await expect(months.last()).toContainText('Rp 150.000')
    expect((await months.last().getByTestId('bar').boundingBox())!.height).toBeGreaterThan(100)
  })

  // F-102 (UAT 2026-12-20): data toko di browser disimpan sejak login, jadi poinnya bisa tertinggal dari poin terbaru
  test('kartu penalty: poin dari status penalty terbaru, bukan data toko yang tersimpan di browser', async ({ page, mockApi, baseURL }) => {
    const shop = { id: 10, name: 'Juragan Akun', penalty_points: 0 }
    await page.context().addCookies([{ name: 'merchant', value: encodeURIComponent(JSON.stringify(shop)), url: baseURL! }])
    mockApi.asRole('SELLER')
      .on('GET', '/merchant/my', ok({ ...shop, penalty_points: 5 }))
      .on('GET', '/tx/seller', ok(emptyPage()))
      .on('GET', '/user/penalty/stat', ok({ active_points: 5, active_point_merchant: 5, suspend_status: 'WARNING', suspend_until: null, verified_seller: true }))

    await gotoHydrated(page, '/seller/dashboard')
    const card = penaltyCard(page)
    await expect(card.getByText('Peringatan', { exact: true })).toBeVisible()
    await expect(card.getByText('5 poin aktif')).toBeVisible()
  })

  test('kartu penalty: poin di bawah batas peringatan tetap tampil, tanpa tulisan "tidak ada penalty"', async ({ page, mockApi }) => {
    mockApi.asRole('SELLER')
      .on('GET', '/merchant/my', ok({ id: 10, name: 'Juragan Akun', penalty_points: 4 }))
      .on('GET', '/tx/seller', ok(emptyPage()))
      .on('GET', '/user/penalty/stat', ok({ active_points: 4, active_point_merchant: 4, suspend_status: 'NONE', suspend_until: null, verified_seller: false }))

    await gotoHydrated(page, '/seller/dashboard')
    const card = penaltyCard(page)
    await expect(card.getByText('4 poin aktif')).toBeVisible()
    await expect(card).not.toContainText('Tidak ada penalty aktif')
  })

  test('kartu penalty: tanpa poin aktif kartu tidak tampil', async ({ page, mockApi }) => {
    mockApi.asRole('SELLER')
      .on('GET', '/merchant/my', ok({ id: 10, name: 'Juragan Akun', penalty_points: 0 }))
      .on('GET', '/tx/seller', ok(emptyPage()))
      .on('GET', '/user/penalty/stat', ok({ active_points: 0, active_point_merchant: 0, suspend_status: 'NONE', suspend_until: null, verified_seller: false }))

    await gotoHydrated(page, '/seller/dashboard')
    await expect(main(page).getByText('Rp 0').first()).toBeVisible()
    await expect(main(page).getByText('Status Penalty Akun')).toHaveCount(0)
  })
})
