import { test, expect, ok, emptyPage, homeSections, gotoHydrated, MockApi } from './support/fixtures'
import type { Page } from '@playwright/test'

/**
 * Ganti HTMLMediaElement.play: catat path yang diputar, langsung kirim `ended`.
 * Path yang cocok dengan `window.__missing` ditolak seperti file yang tidak ada (NotSupportedError).
 * Selama `mockActivation` menandai halaman belum aktif, play ditolak seperti kebijakan autoplay (NotAllowedError).
 */
const mockAudio = (page: Page) => page.addInitScript(() => {
  const w = window as any
  w.__played = []
  w.__missing = []
  HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
    if (w.__active === false || w.__reject) return Promise.reject(new DOMException('autoplay', 'NotAllowedError'))
    const path = new URL(this.src).pathname
    w.__played.push(path)
    if (w.__missing.some((m: string) => path.includes(m))) {
      return Promise.reject(new DOMException('no source', 'NotSupportedError'))
    }
    queueMicrotask(() => this.dispatchEvent(new Event('ended')))
    return Promise.resolve()
  }
})

const played = (page: Page) => page.evaluate(() => (window as any).__played as string[])

/**
 * Kebijakan autoplay browser sungguhan (di Playwright halaman selalu dianggap sudah diklik):
 * `navigator.userActivation.hasBeenActive` = `active` sampai ada pointerdown/keydown. `reject`: play tetap ditolak
 * walau halaman sudah aktif, sampai ada klik (browser yang lebih ketat).
 */
const mockActivation = (page: Page, { active = false, reject = false } = {}) => page.addInitScript((o) => {
  const w = window as any
  w.__active = o.active
  w.__reject = o.reject
  Object.defineProperty(Navigator.prototype, 'userActivation', {
    configurable: true,
    get: () => ({ hasBeenActive: w.__active, isActive: false }),
  })
  const activate = () => {
    w.__active = true
    w.__reject = false
  }
  window.addEventListener('pointerdown', activate, true)
  window.addEventListener('keydown', activate, true)
}, { active, reject })

const sellerAlerts = () => ({
  unread_notifications: 1, pending_confirmation: 0, unread_chats: 0, guarantee_requests: 0,
  rejected_orders: 0, cancel_requests: 0, arbitrage_orders: 0,
})

const adminAlerts = () => ({
  unread_notifications: 0, pending_payment_confirmation: 0, unprocessed_payments: 0, failed_journals: 0,
  products_in_review: 0, arbitrage_pending: 0, pending_withdrawals: 0, pending_verifications: 0,
})

const setupSeller = async (
  page: Page, mockApi: MockApi, getAlerts: () => Record<string, number>, { installClock = true } = {},
) => {
  await mockAudio(page)
  if (installClock) await page.clock.install()
  let calls = 0
  mockApi.asRole('SELLER')
    .on('GET', '/seller/alerts', () => (calls++, ok(getAlerts())))
    .on('GET', '/seller/notification', ok(emptyPage()))
  await gotoHydrated(page, '/seller/notification')
  await expect.poll(() => calls).toBeGreaterThan(0)
  await page.waitForTimeout(300)
}

/** Satu putaran polling admin/seller (20 detik) */
const nextPoll = async (page: Page) => {
  await page.clock.fastForward(20_000)
  await page.waitForTimeout(300)
}

/** Halaman pembeli (layout default): polling GET /alerts tiap 45 detik, hanya saat tab terlihat */
const setupBuyer = async (
  page: Page, mockApi: MockApi, getAlerts: () => Record<string, number>,
  { role = 'BUYER' as 'BUYER' | 'SELLER', installClock = true } = {},
) => {
  await mockAudio(page)
  if (installClock) await page.clock.install()
  let calls = 0
  mockApi.asRole(role)
    .on('GET', '/alerts', () => (calls++, ok(getAlerts())))
    .on('GET', '/products/home', ok(homeSections()))
  await gotoHydrated(page, '/profile')
  await expect.poll(() => calls).toBeGreaterThan(0)
  await page.waitForTimeout(300)
}

const nextBuyerPoll = async (page: Page) => {
  await page.clock.fastForward(45_000)
  await page.waitForTimeout(300)
}

/**
 * Jumlah pemegang & antrean lock suara satu scope. Lock tab yang ditutup dilepas browser secara asinkron (di suite
 * paralel bisa lebih lambat dari satu polling), jadi tes multi-tab menunggu perpindahannya dulu.
 */
const lockState = (page: Page, scope: 'admin' | 'seller' | 'buyer') => page.evaluate(async (name) => {
  const { held = [], pending = [] } = await navigator.locks.query()
  return { held: held.filter(l => l.name === name).length, pending: pending.filter(l => l.name === name).length }
}, `adsentral:alert-sound:${scope}`)

const setVisibility = (page: Page, state: 'visible' | 'hidden') =>
  page.evaluate((s) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s })
    document.dispatchEvent(new Event('visibilitychange'))
  }, state)

test.describe('Suara notifikasi admin & seller', () => {
  test('seller: suara sesuai angka yang naik; suara umum hanya bila tidak ada suara khusus', async ({ page, mockApi }) => {
    let alerts = sellerAlerts()
    await setupSeller(page, mockApi, () => alerts)
    // Angka awal hanya jadi patokan
    expect(await played(page)).toEqual([])

    // Pesanan baru juga menaikkan notifikasi: hanya suara pesanan baru
    alerts = { ...alerts, pending_confirmation: 1, unread_notifications: 2 }
    await nextPoll(page)
    expect(await played(page)).toEqual(['/sounds/seller-pesanan-baru.mp3'])

    alerts = { ...alerts, unread_notifications: 3 }
    await nextPoll(page)
    expect(await played(page)).toEqual(['/sounds/seller-pesanan-baru.mp3', '/sounds/notifikasi.mp3'])

    // Angka turun tidak berbunyi
    alerts = { ...alerts, pending_confirmation: 0, unread_notifications: 0 }
    await nextPoll(page)
    expect(await played(page)).toHaveLength(2)
  })

  test('seller: chat baru berbunyi paling sering sekali per menit', async ({ page, mockApi }) => {
    let alerts = sellerAlerts()
    await setupSeller(page, mockApi, () => alerts)

    alerts = { ...alerts, unread_chats: 1 }
    await nextPoll(page)
    alerts = { ...alerts, unread_chats: 2 }
    await nextPoll(page)
    expect(await played(page)).toEqual(['/sounds/chat-baru.mp3'])

    alerts = { ...alerts, unread_chats: 3 }
    await nextPoll(page)
    await nextPoll(page)
    alerts = { ...alerts, unread_chats: 4 }
    await nextPoll(page)
    expect(await played(page)).toEqual(['/sounds/chat-baru.mp3', '/sounds/chat-baru.mp3'])
  })

  test('admin: maks 3 suara berurutan prioritas; file yang belum ada diganti suara umum', async ({ page, mockApi }) => {
    let alerts = adminAlerts()
    await mockAudio(page)
    await page.clock.install()
    let calls = 0
    mockApi.asRole('ADMIN')
      .on('GET', '/admin/alerts', () => (calls++, ok(alerts)))
      .on('GET', '/admin/notification', ok(emptyPage()))
    await gotoHydrated(page, '/admin/notification')
    await expect.poll(() => calls).toBeGreaterThan(0)
    await page.waitForTimeout(300)
    await page.evaluate(() => { (window as any).__missing = ['admin-penarikan'] })

    alerts = { ...alerts, failed_journals: 1, arbitrage_pending: 1, pending_withdrawals: 2, pending_payment_confirmation: 1 }
    await nextPoll(page)
    expect(await played(page)).toEqual([
      '/sounds/admin-konfirmasi-transfer.mp3',
      '/sounds/admin-penarikan.mp3',
      '/sounds/notifikasi.mp3',
      '/sounds/admin-arbitrase.mp3',
    ])
  })

  test('tombol suara: dimatikan tidak berbunyi dan tetap mati setelah muat ulang', async ({ page, mockApi }) => {
    let alerts = sellerAlerts()
    await setupSeller(page, mockApi, () => alerts)

    await page.getByRole('button', { name: 'Matikan suara notifikasi' }).click()
    alerts = { ...alerts, guarantee_requests: 1 }
    await nextPoll(page)
    expect(await played(page)).toEqual([])

    await gotoHydrated(page, '/seller/notification')
    await expect(page.getByRole('button', { name: 'Nyalakan suara notifikasi' })).toBeVisible()

    await page.getByRole('button', { name: 'Nyalakan suara notifikasi' }).click()
    alerts = { ...alerts, guarantee_requests: 2 }
    await nextPoll(page)
    expect(await played(page)).toEqual(['/sounds/seller-klaim-garansi.mp3'])
  })

  test('dua tab: hanya satu tab yang berbunyi; tab lain mengambil alih saat tab itu ditutup', async ({ page, mockApi, context }) => {
    let alerts = sellerAlerts()
    await setupSeller(page, mockApi, () => alerts)

    const page2 = await context.newPage()
    const mockApi2 = new MockApi(page2)
    await mockApi2.install()
    // Clock Playwright berlaku untuk seluruh context (sudah terpasang dari tab pertama), jadi kedua tab polling bersamaan
    await setupSeller(page2, mockApi2, () => alerts, { installClock: false })

    alerts = { ...alerts, rejected_orders: 1 }
    await nextPoll(page2)
    expect(await played(page)).toEqual(['/sounds/seller-pesanan-ditolak.mp3'])
    expect(await played(page2)).toEqual([])

    await page.close()
    await expect.poll(() => lockState(page2, 'seller')).toEqual({ held: 1, pending: 0 })
    alerts = { ...alerts, rejected_orders: 2 }
    await nextPoll(page2)
    await expect.poll(() => played(page2)).toEqual(['/sounds/seller-pesanan-ditolak.mp3'])
  })

  test('halaman belum diklik: tombol memperingatkan dan suara menunggu; klik tombol mengaktifkan, bukan mematikan', async ({ page, mockApi }) => {
    await mockActivation(page)
    let alerts = sellerAlerts()
    await setupSeller(page, mockApi, () => alerts)
    const warn = page.getByRole('button', { name: 'Klik untuk suara notifikasi' })
    await expect(warn).toBeVisible()
    await expect(warn).toContainText('Klik untuk suara')

    alerts = { ...alerts, guarantee_requests: 1 }
    await nextPoll(page)
    expect(await played(page)).toEqual([])

    await warn.click()
    await expect(page.getByRole('button', { name: 'Matikan suara notifikasi' })).toBeVisible()
    alerts = { ...alerts, guarantee_requests: 2 }
    await nextPoll(page)
    expect(await played(page)).toEqual(['/sounds/seller-klaim-garansi.mp3'])
  })

  test('suara ditolak browser: tombol memperingatkan sampai halaman diklik di mana saja', async ({ page, mockApi }) => {
    await mockActivation(page, { active: true, reject: true })
    let alerts = adminAlerts()
    await mockAudio(page)
    await page.clock.install()
    mockApi.asRole('ADMIN')
      .on('GET', '/admin/alerts', () => ok(alerts))
      .on('GET', '/admin/notification', ok(emptyPage()))
    await gotoHydrated(page, '/admin/notification')
    await expect(page.getByRole('button', { name: 'Matikan suara notifikasi' })).toBeVisible()

    alerts = { ...alerts, pending_withdrawals: 1 }
    await nextPoll(page)
    expect(await played(page)).toEqual([])
    await expect(page.getByRole('button', { name: 'Klik untuk suara notifikasi' })).toBeVisible()

    await page.locator('main').first().click()
    await expect(page.getByRole('button', { name: 'Matikan suara notifikasi' })).toBeVisible()
    alerts = { ...alerts, pending_withdrawals: 2 }
    await nextPoll(page)
    expect(await played(page)).toEqual(['/sounds/admin-penarikan.mp3'])
  })

  test('pembeli: chat baru dan notifikasi umum, hanya saat tab terlihat; tombol speaker di header', async ({ page, mockApi }) => {
    let alerts = { unread_notifications: 0, unread_chats: 0 }
    await setupBuyer(page, mockApi, () => alerts)
    await expect(page.getByRole('button', { name: 'Matikan suara notifikasi' })).toBeVisible()

    // Chat baru yang juga menaikkan notifikasi: hanya suara chat
    alerts = { unread_notifications: 1, unread_chats: 1 }
    await nextBuyerPoll(page)
    expect(await played(page)).toEqual(['/sounds/chat-baru.mp3'])

    // Tab di latar belakang tidak polling, jadi tidak berbunyi; begitu kembali, kejadian yang terlewat berbunyi
    await setVisibility(page, 'hidden')
    alerts = { ...alerts, unread_notifications: 2 }
    await nextBuyerPoll(page)
    expect(await played(page)).toHaveLength(1)
    await setVisibility(page, 'visible')
    await expect.poll(() => played(page)).toEqual(['/sounds/chat-baru.mp3', '/sounds/notifikasi.mp3'])

    await page.getByRole('button', { name: 'Matikan suara notifikasi' }).click()
    alerts = { ...alerts, unread_notifications: 3 }
    await nextBuyerPoll(page)
    expect(await played(page)).toHaveLength(2)
  })

  test('pembeli di HP: header tanpa tombol speaker, saklarnya di drawer', async ({ page, mockApi }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    let alerts = { unread_notifications: 0, unread_chats: 0 }
    await setupBuyer(page, mockApi, () => alerts)
    await expect(page.getByRole('button', { name: /suara notifikasi/ })).toHaveCount(0)

    await page.getByRole('button', { name: 'Buka menu' }).click()
    await page.getByText('Suara notifikasi: nyala').click()
    await expect(page.getByText('Suara notifikasi: mati')).toBeVisible()
    alerts = { unread_notifications: 1, unread_chats: 0 }
    await nextBuyerPoll(page)
    expect(await played(page)).toEqual([])
  })

  test('seller yang juga membuka panel seller: tab pembeli tidak ikut berbunyi selama panel terbuka', async ({ page, mockApi, context }) => {
    let seller = sellerAlerts()
    await setupSeller(page, mockApi, () => seller)

    const page2 = await context.newPage()
    const mockApi2 = new MockApi(page2)
    await mockApi2.install()
    let buyer = { unread_notifications: 1, unread_chats: 0 }
    await setupBuyer(page2, mockApi2, () => buyer, { role: 'SELLER', installClock: false })

    seller = { ...seller, pending_confirmation: 1, unread_notifications: 2 }
    buyer = { ...buyer, unread_notifications: 2 }
    await nextBuyerPoll(page2)
    await expect.poll(() => played(page)).toEqual(['/sounds/seller-pesanan-baru.mp3'])
    expect(await played(page2)).toEqual([])

    await page.close()
    await expect.poll(() => lockState(page2, 'seller')).toEqual({ held: 0, pending: 0 })
    buyer = { ...buyer, unread_notifications: 3 }
    await nextBuyerPoll(page2)
    await expect.poll(() => played(page2)).toEqual(['/sounds/notifikasi.mp3'])
  })
})
