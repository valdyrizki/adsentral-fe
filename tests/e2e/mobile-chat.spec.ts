import { test, expect, ok, emptyPage, gotoHydrated } from './support/fixtures'
import type { Page } from '@playwright/test'

// F-90: tombol balasan cepat chat di layar HP (412 px), ditemukan saat UAT manusia 2026-12-12
const WIDTH = 412
test.use({ viewport: { width: WIDTH, height: 915 } })

const page1 = <T>(content: T[]) => ({ ...emptyPage(), content, total_elements: content.length, total_pages: 1 })
const main = (page: Page) => page.getByRole('main')

const MERCHANT = { id: 10, name: 'Toko Tes', slug: 'toko-tes', logo_url: '', banner_url: '', description: '', status: 'ACTIVE' }
const CONVERSATION = {
  id: 77, buyer_id: 1, buyer_username: 'buyer_test', buyer_avatar_url: null, merchant: MERCHANT,
  created_at: '2026-11-19T08:00:00', last_message: 'Masih ada stok?', last_message_at: '2026-11-19T09:00:00',
  last_sender_id: 1, last_sender_type: 'BUYER', buyer_unread_count: 0, seller_unread_count: 0,
}
const chat = (id: number, sender: 'BUYER' | 'SELLER', message: string) => ({
  id, conversation_id: 77, senderId: sender === 'BUYER' ? 1 : 2, sender_type: sender, message,
  product: null, transaction: null, file: null, status: 'SENT', created_at: '2026-11-19T09:00:00', updated_at: '2026-11-19T09:00:00',
})

/** Tombol balasan cepat tidak terjepit (satu baris) dan tidak melewati tepi kanan isi kartu (= tepi kanan tombol Kirim) */
async function expectQuickRepliesInsideCard(page: Page) {
  const m = main(page)
  await expect(m.getByText('Halo, ada yang bisa dibantu?')).toBeVisible()
  const kirim = (await m.getByRole('button', { name: 'Kirim', exact: true }).boundingBox())!
  for (const name of ['Tanyakan Produk', 'Siap kirim?', 'Masih ada?', 'Berapa lama prosesnya?']) {
    const box = (await m.getByRole('button', { name, exact: true }).boundingBox())!
    expect(box.x + box.width, `tepi kanan "${name}"`).toBeLessThanOrEqual(kirim.x + kirim.width + 1)
    expect(box.height, `"${name}" satu baris`).toBeLessThanOrEqual(36)
  }
}

const cases = [
  { role: 'BUYER', path: '/chat', list: '/chat/buyer/conversation', open: 'Toko Tes' },
  { role: 'SELLER', path: '/seller/chat', list: '/chat/seller/conversation', open: 'buyer_test' },
  { role: 'ADMIN', path: '/admin/chat', list: '/chat/seller/conversation', open: 'buyer_test' },
] as const

for (const c of cases) {
  test(`chat ${c.path}: tombol balasan cepat utuh di dalam kartu chat`, async ({ page, mockApi }) => {
    mockApi
      .asRole(c.role)
      .on('GET', c.list, ok(page1([CONVERSATION])))
      .on('GET', '/chat/conversation/77', ok(page1([chat(2, 'SELLER', 'Halo, ada yang bisa dibantu?'), chat(1, 'BUYER', 'Masih ada stok?')])))
      .on('GET', '/products/merchant/10', ok(page1([])))

    await gotoHydrated(page, c.path)
    await main(page).getByText(c.open).first().click()
    await expectQuickRepliesInsideCard(page)
  })
}
