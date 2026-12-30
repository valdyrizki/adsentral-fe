import { test, expect, ok, emptyPage, homeSections, gotoHydrated } from './support/fixtures'
import { makeTx } from './support/payment'
import type { Page } from '@playwright/test'

const main = (page: Page) => page.getByRole('main')
const card = (page: Page, label: string) => main(page).locator('div.flex.items-start.justify-between').filter({ hasText: label })

const metric = (year: number, month: number, gmv: number) => ({
  year, month, gmv, completed_transactions: 1, active_sellers: 1, paid_transactions: 1,
  refunded_transactions: 0, arbitrage_transactions: 0, guarantee_claims: 0,
})

test.describe('Dashboard admin', () => {
  test('arbitrase dari /admin/alerts & GMV dari metrik bulanan, bukan dari 20 transaksi terbaru (F-69)', async ({ page, mockApi }) => {
    // 20 transaksi terbaru: tidak ada ARBITRAGE, satu COMPLETE senilai Rp 999.000
    const txs = Array.from({ length: 20 }, (_, i) =>
      makeTx(`TX-${i}`, `PAY-${i}`, { status: i === 0 ? 'COMPLETE' : 'PAID', total_price: i === 0 ? 999000 : 10000 }))
    mockApi.asRole('ADMIN')
      .on('GET', '/admin/alerts', ok({ arbitrage_pending: 4 }))
      .on('GET', '/tx/all', ok({ ...emptyPage(), content: txs, total_elements: 350, total_pages: 18 }))
      .on('GET', '/products/all', ok({ ...emptyPage(), total_elements: 42 }))
      .on('GET', '/categories', ok([]))
      .on('GET', '/system/settings/all', ok([]))
      .on('GET', '/admin/metrics/monthly', ok([
        metric(2026, 6, 100000), metric(2026, 7, 200000), metric(2026, 8, 300000),
        metric(2026, 9, 400000), metric(2026, 10, 500000), metric(2026, 11, 1500000),
      ]))

    await gotoHydrated(page, '/admin/dashboard')
    await expect(card(page, 'Total Transaksi')).toContainText('350')
    await expect(card(page, 'Perlu Ditinjau')).toContainText('4')
    await expect(card(page, 'Produk Aktif')).toContainText('42')
    await expect(card(page, 'GMV 6 Bulan')).toContainText('Rp 3.000.000')
    await expect(card(page, 'GMV 6 Bulan')).not.toContainText('999.000')
    await expect(main(page).getByText('20 transaksi terbaru')).toBeVisible()
  })

  // F-114: grafik dulu memakai <UChart> yang tidak ada di proyek, jadi kartunya kosong
  test('grafik GMV: satu batang per bulan, tinggi sebanding nilainya (F-114)', async ({ page, mockApi }) => {
    mockApi.asRole('ADMIN')
      .on('GET', '/tx/all', ok(emptyPage()))
      .on('GET', '/products/all', ok(emptyPage()))
      .on('GET', '/admin/metrics/monthly', ok([metric(2026, 10, 0), metric(2026, 11, 750000), metric(2026, 12, 1500000)]))

    await gotoHydrated(page, '/admin/dashboard')
    const chart = main(page).getByRole('list', { name: 'GMV 6 bulan terakhir' })
    await expect(chart.getByRole('listitem')).toHaveCount(3)
    await expect(chart.getByRole('listitem').last()).toContainText('Rp 1.500.000')
    const heights = await chart.getByTestId('bar').evaluateAll(els => els.map(e => e.getBoundingClientRect().height))
    expect(heights[0]).toBe(0)
    expect(heights[2]).toBeGreaterThan(100)
    expect(heights[1]! / heights[2]!).toBeCloseTo(0.5, 1)
  })

  test('Status Transaksi: setiap status terhitung tepat sekali (F-116)', async ({ page, mockApi }) => {
    const statuses = ['UNPAID', 'PAID', 'EXPIRED', 'CANCEL_REQUEST', 'CANCELLED', 'REJECTED', 'IN_PROGRESS', 'DELIVERED', 'REJECT', 'ARBITRAGE', 'REFUNDED', 'DONE', 'COMPLETE'] as const
    mockApi.asRole('ADMIN')
      .on('GET', '/tx/all', ok({ ...emptyPage(), content: statuses.map((status, i) => makeTx(`TX-${i}`, `PAY-${i}`, { status })), total_elements: 13 }))
      .on('GET', '/products/all', ok(emptyPage()))

    await gotoHydrated(page, '/admin/dashboard')
    const rows = main(page).locator('div.space-y-3 > div.justify-between', { has: page.locator('span.rounded-full') })
    await expect(rows.filter({ hasText: 'Refund' })).toContainText('1')
    await expect(rows.filter({ hasText: 'Kedaluwarsa' })).toContainText('1')
    const counts = await rows.evaluateAll(els => els.map(e => Number(e.textContent!.match(/\d+/)![0])))
    expect(counts.reduce((a, b) => a + b, 0)).toBe(statuses.length)
  })

  test('alerts & metrik gagal: tampil "-", bukan 0', async ({ page, mockApi }) => {
    mockApi.asRole('ADMIN')
      .on('GET', '/admin/alerts', ok({ arbitrage_pending: null }))
      .on('GET', '/tx/all', ok(emptyPage()))
      .on('GET', '/products/all', ok(emptyPage()))
      .on('GET', '/categories', ok([]))
      .on('GET', '/system/settings/all', ok([]))

    await gotoHydrated(page, '/admin/dashboard')
    await expect(card(page, 'Perlu Ditinjau')).toContainText('-')
    await expect(card(page, 'Perlu Ditinjau')).not.toContainText('0')
    await expect(card(page, 'GMV 6 Bulan')).toContainText('-')
    await expect(main(page).getByText('Gagal memuat grafik')).toBeVisible()
  })
})

// F-86: menu Profil (desktop) super admin dulu berisi "Buat Merchant" karena hanya memeriksa role ADMIN
test('menu Profil SUPER_ADMIN: Dashboard Admin, bukan Buat Merchant (F-86)', async ({ page, mockApi }) => {
  mockApi.asRole('SUPER_ADMIN').on('GET', '/categories', ok([])).on('GET', '/products/home', ok(homeSections()))

  await gotoHydrated(page, '/')
  await page.getByRole('banner').getByRole('button', { name: 'Profil' }).click()
  const menu = page.getByRole('menu')
  await expect(menu.getByText('Dashboard Admin')).toBeVisible()
  await expect(menu.getByText('Buat Merchant')).toHaveCount(0)
})
