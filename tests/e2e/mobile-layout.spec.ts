import { test, expect, ok, fail, emptyPage, gotoHydrated, type MockApi } from './support/fixtures'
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
  mockApi.on('GET', '/categories', ok([])).on('GET', '/products', ok(page1([])))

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
