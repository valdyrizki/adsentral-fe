import { test, expect, ok, emptyPage, gotoHydrated, MockApi } from './support/fixtures'
import type { Page } from '@playwright/test'

/**
 * Ganti HTMLMediaElement.play: catat path yang diputar, langsung kirim `ended`.
 * Path yang cocok dengan `window.__missing` ditolak seperti file yang tidak ada (NotSupportedError).
 */
const mockAudio = (page: Page) => page.addInitScript(() => {
  const w = window as any
  w.__played = []
  w.__missing = []
  HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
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
    expect(await played(page)).toEqual(['/sounds/seller-chat-baru.mp3'])

    alerts = { ...alerts, unread_chats: 3 }
    await nextPoll(page)
    await nextPoll(page)
    alerts = { ...alerts, unread_chats: 4 }
    await nextPoll(page)
    expect(await played(page)).toEqual(['/sounds/seller-chat-baru.mp3', '/sounds/seller-chat-baru.mp3'])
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
    alerts = { ...alerts, rejected_orders: 2 }
    await nextPoll(page2)
    expect(await played(page2)).toEqual(['/sounds/seller-pesanan-ditolak.mp3'])
  })
})
