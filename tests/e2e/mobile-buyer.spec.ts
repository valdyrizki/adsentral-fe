import { test, expect, ok, emptyPage, gotoHydrated } from './support/fixtures'
import { makePayment, makeTx } from './support/payment'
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

test('chat pembeli: tombol balasan cepat utuh di dalam kartu chat', async ({ page, mockApi }) => {
  const merchant = { id: 10, name: 'Toko Tes', slug: 'toko-tes', logo_url: '', banner_url: '', description: '', status: 'ACTIVE' }
  const chat = (id: number, sender: 'BUYER' | 'SELLER', message: string) => ({
    id, conversation_id: 77, senderId: sender === 'BUYER' ? 1 : 2, sender_type: sender, message,
    product: null, transaction: null, file: null, status: 'SENT', created_at: '2026-11-19T09:00:00', updated_at: '2026-11-19T09:00:00',
  })
  mockApi
    .asRole('BUYER')
    .on('GET', '/chat/buyer/conversation', ok(page1([{
      id: 77, buyer_id: 1, buyer_username: 'buyer_test', buyer_avatar_url: null, merchant,
      created_at: '2026-11-19T08:00:00', last_message: 'Halo', last_message_at: '2026-11-19T09:00:00',
      last_sender_id: 2, last_sender_type: 'SELLER', buyer_unread_count: 1, seller_unread_count: 0,
    }])))
    .on('GET', '/chat/conversation/77', ok(page1([chat(2, 'SELLER', 'Halo, ada yang bisa dibantu?'), chat(1, 'BUYER', 'Masih ada stok?')])))
    .on('GET', '/products/merchant/10', ok(page1([])))

  await gotoHydrated(page, '/chat')
  const m = main(page)
  await m.getByText('Toko Tes').first().click()
  await expect(m.getByText('Halo, ada yang bisa dibantu?')).toBeVisible()

  // tepi kanan isi kartu = tepi kanan tombol Kirim
  const kirim = (await m.getByRole('button', { name: 'Kirim', exact: true }).boundingBox())!
  for (const name of ['Tanyakan Produk', 'Siap kirim?', 'Masih ada?', 'Berapa lama prosesnya?']) {
    const box = (await m.getByRole('button', { name, exact: true }).boundingBox())!
    expect(box.x + box.width, `tepi kanan "${name}"`).toBeLessThanOrEqual(kirim.x + kirim.width + 1)
    expect(box.height, `"${name}" satu baris`).toBeLessThanOrEqual(36)
  }
})
