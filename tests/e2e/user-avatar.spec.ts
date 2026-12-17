import { test, expect, ok, fail, emptyPage, gotoHydrated, type MockApi } from './support/fixtures'
import { makeTx } from './support/payment'
import { makeProduct } from './support/cart'
import type { Page } from '@playwright/test'

// Foto pembeli, logo toko, atau inisialnya di pesanan dan chat admin; dulu foto contoh orang lain (F-99)
const main = (page: Page) => page.getByRole('main')
const PHOTO = 'https://cdn.contoh.test/avatars/pembeli.png'
const LOGO = 'https://cdn.contoh.test/logos/toko.png'
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="teal"/></svg>'

const pageOf = (content: unknown[]) => ({ ...emptyPage(), content, total_elements: content.length, total_pages: 1 })
const msg = (id: number, role: string) => ({
  id, transaction_id: 'TX-1', username: `${role.toLowerCase()}_test`, sender_role: role,
  message: `Pesan dari ${role}`, discussion_type: 'MESSAGE', file: null, created_at: '2026-12-17T08:00:00',
})

const tx = (withPhoto: boolean) => makeTx('TX-1', 'PAY-1', {
  status: 'DELIVERED',
  buyer_avatar_url: withPhoto ? PHOTO : null,
  product: makeProduct(1, { merchant_name: 'Juragan Akun', merchant_logo: withPhoto ? LOGO : null }),
})

const mockDetail = (mockApi: MockApi, role: 'BUYER' | 'SELLER' | 'ADMIN', withPhoto: boolean) =>
  mockApi.asRole(role)
    .on('GET', '/tx/get/TX-1', ok(tx(withPhoto)))
    .on('GET', '/order/discussion/transaction/TX-1', ok(pageOf([msg(1, 'BUYER'), msg(2, 'SELLER'), msg(3, 'ADMIN')])))
    .on('GET', '/order/file/transaction/TX-1', ok(emptyPage()))
    .on('GET', '/review/transaction/TX-1', ok([]))
    .on('GET', '/guarantee/transaction/TX-1', fail(404, 'Tidak ada garansi'))

const photos = (page: Page, src: string) => main(page).locator(`img[src="${src}"]`)
const initials = (page: Page) => main(page).locator('[data-slot="fallback"]')

/** Host gambar selain localhost yang diminta halaman */
let externalHosts: Set<string>
test.beforeEach(async ({ page }) => {
  externalHosts = new Set()
  page.on('request', (r) => {
    const { hostname } = new URL(r.url())
    if (r.resourceType() === 'image' && hostname && hostname !== 'localhost') externalHosts.add(hostname)
  })
  await page.route('https://cdn.contoh.test/**', (route) => route.fulfill({ contentType: 'image/svg+xml', body: SVG }))
})

for (const [role, path, header] of [
  ['BUYER', '/transaction/TX-1', 'toko'],
  ['SELLER', '/seller/order/TX-1', 'pembeli'],
  ['ADMIN', '/admin/order/TX-1', 'pembeli'],
] as const) {
  test(`detail pesanan ${role}: foto pembeli & logo toko asli, admin memakai inisial`, async ({ page, mockApi }) => {
    mockDetail(mockApi, role, true)
    await gotoHydrated(page, path)

    await expect(main(page).getByText('Pesan dari ADMIN')).toBeVisible()
    await expect(photos(page, PHOTO)).toHaveCount(header === 'pembeli' ? 2 : 1)
    await expect(photos(page, LOGO)).toHaveCount(header === 'toko' ? 2 : 1)
    await expect(initials(page)).toHaveText(['a'])
    expect([...externalHosts]).toEqual(['cdn.contoh.test'])
  })

  test(`detail pesanan ${role}: tanpa foto tampil inisial`, async ({ page, mockApi }) => {
    mockDetail(mockApi, role, false)
    await gotoHydrated(page, path)

    await expect(main(page).getByText('Pesan dari ADMIN')).toBeVisible()
    await expect(initials(page)).toHaveText([header === 'toko' ? 'JA' : 'b', 'b', 'JA', 'a'])
    expect([...externalHosts]).toEqual([])
  })
}

test('daftar transaksi pembeli: logo toko, atau inisial nama toko', async ({ page, mockApi }) => {
  mockApi.asRole('BUYER').on('GET', '/tx/buyer', ok(pageOf([tx(true), { ...tx(false), id: 'TX-2' }])))
  await gotoHydrated(page, '/transaction')

  await expect(photos(page, LOGO)).toHaveCount(1)
  await expect(initials(page)).toHaveText(['JA'])
  expect([...externalHosts]).toEqual(['cdn.contoh.test'])
})

const conversation = (id: number, username: string, avatar: string | null) => ({
  id, buyer_id: id, buyer_username: username, buyer_avatar_url: avatar,
  merchant: { id: 10, name: 'Juragan Akun', slug: 'juragan-akun', logo_url: LOGO, banner_url: '', description: '', status: 'ACTIVE' },
  created_at: '2026-12-17T08:00:00', last_message: 'Masih ada stok?', last_message_at: '2026-12-17T09:00:00',
  last_sender_id: id, last_sender_type: 'BUYER', buyer_unread_count: 0, seller_unread_count: 0,
})

test('chat admin: foto pembeli, atau inisial username', async ({ page, mockApi }) => {
  mockApi.asRole('ADMIN')
    .on('GET', '/chat/seller/conversation', ok(pageOf([conversation(77, 'andi', PHOTO), conversation(78, 'citra', null)])))
    .on('GET', '/chat/conversation/77', ok(pageOf([])))
    .on('GET', '/chat/conversation/78', ok(pageOf([])))
    .on('GET', '/products/merchant/10', ok(pageOf([])))
  await gotoHydrated(page, '/admin/chat')

  await expect(photos(page, PHOTO)).toHaveCount(1)
  await expect(initials(page)).toHaveText(['c'])

  await main(page).getByText('andi').first().click()
  await expect(photos(page, PHOTO)).toHaveCount(2) // daftar + header percakapan
  await main(page).getByText('citra').first().click()
  await expect(initials(page)).toHaveText(['c', 'c'])
  expect([...externalHosts]).toEqual(['cdn.contoh.test'])
})

// Titik hijau dan "Aktif" dulu dipasang tetap di kode, bukan status online sebenarnya (F-100)
test.describe('Tanpa status online palsu (F-100)', () => {
  const expectNoOnlineStatus = async (page: Page) => {
    await expect(main(page).locator('.rounded-full.bg-success')).toHaveCount(0)
    await expect(main(page).getByText('Aktif', { exact: true })).toHaveCount(0)
  }

  for (const [role, path] of [['BUYER', '/transaction/TX-1'], ['SELLER', '/seller/order/TX-1'], ['ADMIN', '/admin/order/TX-1']] as const) {
    test(`detail pesanan ${role}`, async ({ page, mockApi }) => {
      mockDetail(mockApi, role, true)
      await gotoHydrated(page, path)
      await expect(main(page).getByText('Pesan dari ADMIN')).toBeVisible()
      await expectNoOnlineStatus(page)
    })
  }

  test('daftar transaksi pembeli', async ({ page, mockApi }) => {
    mockApi.asRole('BUYER').on('GET', '/tx/buyer', ok(pageOf([tx(true)])))
    await gotoHydrated(page, '/transaction')
    await expect(photos(page, LOGO)).toBeVisible()
    await expectNoOnlineStatus(page)
  })

  for (const [role, path, name, photo] of [
    ['BUYER', '/chat', 'Juragan Akun', LOGO],
    ['SELLER', '/seller/chat', 'andi', PHOTO],
    ['ADMIN', '/admin/chat', 'andi', PHOTO],
  ] as const) {
    test(`chat ${role}`, async ({ page, mockApi }) => {
      mockApi.asRole(role)
        .on('GET', role === 'BUYER' ? '/chat/buyer/conversation' : '/chat/seller/conversation', ok(pageOf([conversation(77, 'andi', PHOTO)])))
        .on('GET', '/chat/conversation/77', ok(pageOf([])))
        .on('GET', '/products/merchant/10', ok(pageOf([])))
      await gotoHydrated(page, path)
      await main(page).getByText(name).first().click()
      await expect(photos(page, photo)).toHaveCount(2) // daftar + header percakapan
      await expectNoOnlineStatus(page)
    })
  }

  test('logo toko di detail produk', async ({ page, mockApi }) => {
    mockApi.on('GET', '/product/1', ok(makeProduct(1, { merchant_name: 'Juragan Akun', merchant_logo: LOGO })))
    await gotoHydrated(page, '/product/1')
    await expect(photos(page, LOGO).first()).toBeVisible()
    await expectNoOnlineStatus(page)
  })
})
