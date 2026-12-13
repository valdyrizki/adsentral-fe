import { test, expect, ok, emptyPage, gotoHydrated } from './support/fixtures'
import { makePayment, makeTx } from './support/payment'
import { makeProduct, makeBalance, seedCart, PAYMENT_METHODS } from './support/cart'
import type { Locator, Page } from '@playwright/test'

// F-90: halaman pembeli di layar HP (412 px) di luar F-84, ditemukan saat UAT manusia 2026-12-12
const WIDTH = 412
test.use({ viewport: { width: WIDTH, height: 915 } })

const page1 = <T>(content: T[]) => ({ ...emptyPage(), content, total_elements: content.length, total_pages: 1 })
const main = (page: Page) => page.getByRole('main')

/** Elemen tampil utuh di layar: tidak terpotong tepi kanan dan tidak perlu geser horizontal */
async function expectInsideViewport(locator: Locator) {
  await expect(locator).toBeVisible()
  const box = (await locator.boundingBox())!
  expect(box.x, 'tepi kiri').toBeGreaterThanOrEqual(0)
  expect(box.x + box.width, 'tepi kanan').toBeLessThanOrEqual(WIDTH)
}

/** Field form tersusun satu kolom: `below` mulai setelah `above` selesai, bukan berdampingan */
async function expectStacked(above: Locator, below: Locator) {
  const a = (await above.boundingBox())!
  const b = (await below.boundingBox())!
  expect(b.y, 'field berikutnya di bawah').toBeGreaterThanOrEqual(a.y + a.height)
}

test('profil: field satu kolom, kotak avatar tidak keluar layar', async ({ page, mockApi }) => {
  mockApi.asRole('BUYER')

  await gotoHydrated(page, '/profile')
  const m = main(page)
  await expect(m.locator('#username')).toBeVisible()

  await expectStacked(m.locator('#username'), m.locator('#email'))
  await expectStacked(m.locator('#full_name'), m.locator('#phone_number'))
  await expectInsideViewport(m.locator('[data-slot="base"]').filter({ hasText: 'JPG, PNG, atau WEBP' }))
})

test('buat merchant: field satu kolom, kotak logo dan banner tidak keluar layar', async ({ page, mockApi }) => {
  mockApi.asRole('BUYER')

  await gotoHydrated(page, '/merchant/create')
  const m = main(page)
  await expect(m.locator('#name')).toBeVisible()

  await expectStacked(m.locator('#name'), m.locator('#description'))
  const uploads = m.locator('[data-slot="base"]').filter({ hasText: 'JPG, PNG, atau WEBP' })
  await expect(uploads).toHaveCount(2)
  for (const upload of await uploads.all()) await expectInsideViewport(upload)
})

test('detail pembayaran: tombol Refresh tidak terdorong keluar layar oleh breadcrumb', async ({ page, mockApi }) => {
  const payment = makePayment('PAY20261212R8YQ')
  mockApi
    .asRole('BUYER')
    .on('GET', `/payment/${payment.id}`, ok(payment))
    .on('GET', `/tx/payment/${payment.id}`, ok(page1([makeTx('TX20261212CY6F4', payment.id)])))
    .on('GET', '/system/settings/public/group', ok([]))

  await gotoHydrated(page, `/payment/${payment.id}`)
  await expect(main(page).getByText('Menunggu Pembayaran').first()).toBeVisible()

  await expectInsideViewport(main(page).getByRole('button', { name: 'Refresh' }))
  await expectInsideViewport(main(page).getByRole('navigation').getByText('Detail'))
})

test('keranjang: kuantitas, catatan, dan tombol hapus rata kanan sejajar header; tombol hapus mudah disentuh', async ({ page, context, mockApi }) => {
  const p1 = makeProduct(1, { name: 'Akun Mobile Legends Sultan 500 Skin Rank Mythic Glory', sell_price: 150000, min_qty: 2, max_qty: 10 })
  const p2 = makeProduct(2, { name: 'Netflix Premium 1 Bulan', sell_price: 35000 })
  await seedCart(context, [{ product: p1, quantity: 2, note: '' }, { product: p2, quantity: 1, note: '' }])
  mockApi.asRole('BUYER')
    .on('GET', '/balance', ok(makeBalance(1_000_000)))
    .on('GET', '/payment/methods', ok(PAYMENT_METHODS))
    .on('GET', '/voucher/public', ok([]))
    .on('POST', '/products/ids', ok([p1, p2]))

  await gotoHydrated(page, '/cart')
  const item = main(page).locator('li').filter({ hasText: 'Akun Mobile Legends' })
  await expect(item.getByRole('textbox')).toBeVisible()

  // tepi kanan isi = tepi kanan konten header (px-4 → 16 px dari tepi layar)
  const right = WIDTH - 16
  const rightOf = async (l: Locator) => { const b = (await l.boundingBox())!; return b.x + b.width }
  expect(await rightOf(item.getByRole('spinbutton')), 'tepi kanan kuantitas').toBeCloseTo(right, 0)
  expect(await rightOf(item.getByRole('textbox')), 'tepi kanan catatan').toBeCloseTo(right, 0)
  expect((await item.getByRole('textbox').boundingBox())!.width, 'lebar catatan').toBeGreaterThan(250)
  const trash = item.getByRole('button', { name: 'Hapus' })
  expect(await rightOf(trash), 'tepi kanan tombol hapus').toBeLessThanOrEqual(right + 8)

  // ketukan di tepi tombol (di luar ikon 20 px) tetap menghapus
  await trash.click({ position: { x: 3, y: 3 } })
  await expect(main(page).locator('li').filter({ hasText: 'Akun Mobile Legends' })).toHaveCount(0)
  await expect(main(page).getByText('Netflix Premium 1 Bulan')).toBeVisible()
})
