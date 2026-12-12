import { test, expect, ok, emptyPage, gotoHydrated } from './support/fixtures'
import { makeProduct } from './support/cart'
import { makeTx } from './support/payment'
import type { Locator, Page } from '@playwright/test'

// F-90: halaman seller di layar HP (412 px), ditemukan saat UAT manusia 2026-12-12
const WIDTH = 412
test.use({ viewport: { width: WIDTH, height: 915 } })

const page1 = <T>(content: T[]) => ({ ...emptyPage(), content, total_elements: content.length, total_pages: 1 })
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString()
const main = (page: Page) => page.getByRole('main')
const CATEGORIES = [{ id: 3, name: 'Game', slug: 'game', status: 'ACTIVE' }]

/** Elemen tampil utuh di layar: tidak terpotong tepi kanan dan tidak perlu geser horizontal */
async function expectInsideViewport(locator: Locator) {
  await expect(locator).toBeVisible()
  const box = (await locator.boundingBox())!
  expect(box.x, 'tepi kiri').toBeGreaterThanOrEqual(0)
  expect(box.x + box.width, 'tepi kanan').toBeLessThanOrEqual(WIDTH)
}

/** Field form tersusun satu kolom: `below` mulai setelah `above` selesai, bukan berdampingan atau bertumpuk */
async function expectStacked(above: Locator, below: Locator) {
  const a = (await above.boundingBox())!
  const b = (await below.boundingBox())!
  expect(b.y, 'field berikutnya di bawah').toBeGreaterThanOrEqual(a.y + a.height)
}

test('buat produk: field satu kolom selebar layar, kotak foto tidak keluar layar', async ({ page, mockApi }) => {
  mockApi.asRole('SELLER').on('GET', '/categories', ok(CATEGORIES))

  await gotoHydrated(page, '/seller/product/create')
  const m = main(page)
  await expect(m.getByText('Form Create Product')).toBeVisible()

  await expectStacked(m.locator('#product_name'), m.locator('#slug'))
  await expectStacked(m.locator('#stock'), m.locator('#min_qty'))
  for (const id of ['#product_name', '#slug', '#stock', '#min_qty']) {
    await expectInsideViewport(m.locator(id))
    expect((await m.locator(id).boundingBox())!.width, `lebar ${id}`).toBeGreaterThan(250)
  }

  const uploads = m.locator('[data-slot="base"]').filter({ hasText: 'JPG, PNG, atau WEBP' })
  await expect(uploads).toHaveCount(4)
  for (const upload of await uploads.all()) await expectInsideViewport(upload)
})

test('edit produk: field satu kolom, kotak ubah foto tambahan tidak keluar layar', async ({ page, mockApi }) => {
  mockApi
    .asRole('SELLER')
    .on('GET', '/categories', ok(CATEGORIES))
    .on('GET', '/product/my/7', ok(makeProduct(7, { name: 'Akun Lama', category_id: 3, delivery_days: 2, stock: 5 })))

  await gotoHydrated(page, '/seller/product/edit/7')
  const m = main(page)
  await expect(m.locator('#product_name')).toHaveValue('Akun Lama')

  await expectStacked(m.locator('#product_name'), m.locator('#slug'))
  await expectStacked(m.locator('#stock'), m.locator('#min_qty'))

  const uploads = m.locator('[data-slot="base"]').filter({ hasText: 'Ubah Foto Tambahan' })
  await expect(uploads).toHaveCount(3)
  for (const upload of await uploads.all()) await expectInsideViewport(upload)
})

test('daftar pesanan seller: status dan tombol terlihat tanpa geser horizontal', async ({ page, mockApi }) => {
  mockApi
    .asRole('SELLER')
    .on('GET', '/tx/seller', ok(page1([makeTx('TX20261212ABCDE', 'PAY-1', { status: 'PAID', paid_at: hoursAgo(1) })])))

  await gotoHydrated(page, '/seller/order')
  const m = main(page)
  await expect(m.getByText('#TX20261212ABCDE')).toBeVisible()

  await expectInsideViewport(m.getByText('Menunggu konfirmasi dari seller'))
  await expectInsideViewport(m.getByRole('button', { name: 'Terima Pesanan' }))
  await expectInsideViewport(m.getByRole('button', { name: 'Tolak Pesanan' }))
  await expectInsideViewport(m.getByRole('button', { name: 'Refresh' }).first())
})

test('chat seller: tombol balasan cepat utuh di dalam kartu chat', async ({ page, mockApi }) => {
  const merchant = { id: 10, name: 'Toko Tes', slug: 'toko-tes', logo_url: '', banner_url: '', description: '', status: 'ACTIVE' }
  const chat = (id: number, sender: 'BUYER' | 'SELLER', message: string) => ({
    id, conversation_id: 77, senderId: sender === 'BUYER' ? 1 : 2, sender_type: sender, message,
    product: null, transaction: null, file: null, status: 'SENT', created_at: '2026-11-19T09:00:00', updated_at: '2026-11-19T09:00:00',
  })
  mockApi
    .asRole('SELLER')
    .on('GET', '/chat/seller/conversation', ok(page1([{
      id: 77, buyer_id: 1, buyer_username: 'buyer_test', buyer_avatar_url: null, merchant,
      created_at: '2026-11-19T08:00:00', last_message: 'Masih ada stok?', last_message_at: '2026-11-19T09:00:00',
      last_sender_id: 1, last_sender_type: 'BUYER', buyer_unread_count: 0, seller_unread_count: 1,
    }])))
    .on('GET', '/chat/conversation/77', ok(page1([chat(2, 'SELLER', 'Halo, ada yang bisa dibantu?'), chat(1, 'BUYER', 'Masih ada stok?')])))
    .on('GET', '/products/merchant/10', ok(page1([])))

  await gotoHydrated(page, '/seller/chat')
  const m = main(page)
  await m.getByText('buyer_test').first().click()
  await expect(m.getByText('Halo, ada yang bisa dibantu?')).toBeVisible()

  // tepi kanan isi kartu = tepi kanan tombol Kirim
  const kirim = (await m.getByRole('button', { name: 'Kirim', exact: true }).boundingBox())!
  for (const name of ['Tanyakan Produk', 'Siap kirim?', 'Masih ada?', 'Berapa lama prosesnya?']) {
    const box = (await m.getByRole('button', { name, exact: true }).boundingBox())!
    expect(box.x + box.width, `tepi kanan "${name}"`).toBeLessThanOrEqual(kirim.x + kirim.width + 1)
    expect(box.height, `"${name}" satu baris`).toBeLessThanOrEqual(36)
  }
})
