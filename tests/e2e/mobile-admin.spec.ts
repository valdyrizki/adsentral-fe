import { test, expect, ok, emptyPage, gotoHydrated } from './support/fixtures'
import { makeProduct } from './support/cart'
import type { Locator, Page } from '@playwright/test'

// F-91: halaman admin di layar HP (412 px) di luar bar filter F-88, ditemukan saat UAT manusia 2026-12-13
const WIDTH = 412
test.use({ viewport: { width: WIDTH, height: 915 } })

const main = (page: Page) => page.getByRole('main')

/** Elemen tampil utuh di layar: tidak terpotong tepi kanan dan tidak perlu geser horizontal */
async function expectInsideViewport(locator: Locator) {
  await expect(locator).toBeVisible()
  const box = (await locator.boundingBox())!
  expect(box.x, 'tepi kiri').toBeGreaterThanOrEqual(0)
  expect(box.x + box.width, 'tepi kanan').toBeLessThanOrEqual(WIDTH)
}

/** Input tepat di bawah label (label dan input dalam satu blok field) */
const fieldInput = (m: Locator, label: string) =>
  m.getByText(label, { exact: true }).locator('xpath=following-sibling::*[1]')

test('detail produk admin: field satu kolom selebar layar, tidak berpasangan sempit', async ({ page, mockApi }) => {
  mockApi.asRole('ADMIN')
    .on('GET', '/system/settings/public', ok([{ key: 'TRX_FEE', value: '10' }, { key: 'TRX_FEE_VERIFIED', value: '5' }]))
    .on('GET', '/product/admin/7', ok(makeProduct(7, {
      name: 'Akun Spotify Family', sell_price: 50000, status: 'REVIEW', delivery_type: 'AUTO', verified_seller: true,
      auto_config: { title: 'Akun Spotify', description: 'Login pakai email', file_url: 'https://r2.test/a.txt?sig=1', file_name: 'akun.txt' },
    })))

  await gotoHydrated(page, '/admin/product/view/7')
  const m = main(page)
  const name = fieldInput(m, 'Nama Produk')
  const slug = fieldInput(m, 'Slug')
  await expect(name).toBeVisible()

  const a = (await name.boundingBox())!
  const b = (await slug.boundingBox())!
  expect(b.y, 'Slug di bawah Nama Produk').toBeGreaterThanOrEqual(a.y + a.height)
  expect(a.width, 'lebar input Nama Produk').toBeGreaterThan(250)
  await expectInsideViewport(fieldInput(m, 'Judul Pesan Otomatis'))
})

test('stok admin dengan filter toko: tombol Refresh dan Reset tidak melar', async ({ page, mockApi }) => {
  mockApi.asRole('ADMIN')
    .on('GET', '/admin/stock/summary', ok({ active: 0, sent: 0, returned: 0, restocked: 0 }))
    .on('GET', '/admin/stock', ok(emptyPage()))

  await gotoHydrated(page, '/admin/stock?merchant_id=7')
  const m = main(page)
  await expectInsideViewport(m.getByText('Filter toko #7'))

  for (const name of ['Refresh', 'Reset']) {
    const button = m.getByRole('button', { name, exact: true })
    await expectInsideViewport(button)
    expect((await button.boundingBox())!.height, `tinggi tombol ${name}`).toBeLessThanOrEqual(40)
  }
})
