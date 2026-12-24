import { test, expect, ok, fail, emptyPage, gotoHydrated, type MockApi } from './support/fixtures'
import { makeTx } from './support/payment'
import type { Page } from '@playwright/test'

type Tx = ReturnType<typeof makeTx>

const page1 = <T>(content: T[]) => ({ ...emptyPage(), content, total_elements: content.length, total_pages: 1 })
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString()

/** Pesanan yang sudah dibayar 1 jam lalu, menunggu respon seller */
const paidTx = (id: string, overrides: Record<string, unknown> = {}) =>
  makeTx(id, `PAY-${id}`, { status: 'PAID', paid_at: hoursAgo(1), ...overrides })

/** Mock halaman detail pesanan seller; `getTx` dipanggil tiap fetch supaya status bisa berubah */
function mockSellerDetail(mockApi: MockApi, getTx: () => Tx) {
  const id = getTx().id
  mockApi
    .asRole('SELLER')
    .on('GET', `/tx/get/${id}`, () => ok(getTx()))
    .on('GET', `/order/discussion/transaction/${id}`, ok(emptyPage()))
    .on('GET', `/order/file/transaction/${id}`, ok(emptyPage()))
    .on('GET', `/review/transaction/${id}`, ok([]))
    .on('GET', `/guarantee/transaction/${id}`, fail(404, 'Tidak ada garansi'))
}

/** Mock halaman daftar pesanan seller; mengembalikan query tiap request daftar */
function mockSellerList(mockApi: MockApi, getTxs: () => Tx[]) {
  const queries: URLSearchParams[] = []
  mockApi
    .asRole('SELLER')
    .on('GET', '/tx/seller', (_r, url) => {
      queries.push(url.searchParams)
      return ok(page1(getTxs()))
    })
  return queries
}

const main = (page: Page) => page.getByRole('main')

async function rejectWithReason(page: Page, reason: string) {
  const dialog = page.getByRole('dialog', { name: 'Tolak Pesanan' })
  await expect(dialog).toBeVisible()
  const submit = dialog.getByRole('button', { name: 'Tolak Pesanan' })

  // Alasan < 10 karakter → tombol nonaktif
  await dialog.getByRole('textbox').fill('stok')
  await expect(dialog.getByText('Alasan minimal 10 karakter')).toBeVisible()
  await expect(submit).toBeDisabled()

  await dialog.getByRole('textbox').fill(reason)
  await expect(submit).toBeEnabled()
  await submit.click()
}

test.describe('Daftar pesanan seller', () => {
  test('pesanan PAID: tombol terima/tolak & countdown konfirmasi', async ({ page, mockApi }) => {
    mockSellerList(mockApi, () => [paidTx('TX-1'), makeTx('TX-2', 'PAY-2', { status: 'IN_PROGRESS' })])

    await gotoHydrated(page, '/seller/order')
    const row = (id: string) => main(page).locator('div.border-b').filter({ hasText: `#${id}` })

    await expect(row('TX-1').getByRole('button', { name: 'Terima Pesanan' })).toBeVisible()
    await expect(row('TX-1').getByRole('button', { name: 'Tolak Pesanan' })).toBeVisible()
    // paid_at 1 jam lalu → sisa ±23 jam
    await expect(row('TX-1').getByText(/Konfirmasi sebelum 2[23]:\d{2}:\d{2}/)).toBeVisible()

    await expect(row('TX-2').getByRole('button', { name: 'Terima Pesanan' })).toHaveCount(0)
  })

  test('terima pesanan dari daftar memanggil API & memuat ulang daftar', async ({ page, mockApi }) => {
    let txs = [paidTx('TX-1')]
    const queries = mockSellerList(mockApi, () => txs)
    let confirmCalls = 0
    mockApi.on('PATCH', '/tx/confirm/TX-1', () => {
      confirmCalls++
      txs = [{ ...txs[0]!, status: 'IN_PROGRESS' }]
      return ok(txs[0])
    })

    await gotoHydrated(page, '/seller/order')
    const before = queries.length
    await main(page).getByRole('button', { name: 'Terima Pesanan' }).click()
    await page.getByRole('dialog', { name: 'Terima Pesanan?' }).getByRole('button', { name: 'Ya, Terima' }).click()

    await expect(page.getByText('Pesanan berhasil diterima').first()).toBeVisible()
    expect(confirmCalls).toBe(1)
    await expect(main(page).getByRole('button', { name: 'Terima Pesanan' })).toHaveCount(0)
    expect(queries.length).toBeGreaterThan(before)
  })

  test('tolak pesanan dari daftar: validasi alasan & body request', async ({ page, mockApi }) => {
    let txs = [paidTx('TX-1')]
    mockSellerList(mockApi, () => txs)
    let body: any = null
    mockApi.on('PATCH', '/tx/reject/TX-1', (route) => {
      body = route.request().postDataJSON()
      txs = [{ ...txs[0]!, status: 'REJECTED' }]
      return ok(txs[0])
    })

    await gotoHydrated(page, '/seller/order')
    await main(page).getByRole('button', { name: 'Tolak Pesanan' }).click()
    await rejectWithReason(page, '  Stok sedang kosong  ')

    await expect(page.getByText('Pesanan berhasil ditolak').first()).toBeVisible()
    expect(body).toEqual({ reason: 'Stok sedang kosong' }) // di-trim
    await expect(page.getByRole('dialog', { name: 'Tolak Pesanan' })).toHaveCount(0)
  })

  test('tolak basi (409): pesan BE tampil, modal tertutup & daftar dimuat ulang', async ({ page, mockApi }) => {
    let txs = [paidTx('TX-1')]
    mockSellerList(mockApi, () => txs)
    mockApi.on('PATCH', '/tx/reject/TX-1', () => {
      txs = [{ ...txs[0]!, status: 'CANCELLED' }] // dibatalkan otomatis lebih dulu
      return fail(409, 'Pesanan sudah dibatalkan otomatis')
    })

    await gotoHydrated(page, '/seller/order')
    await main(page).getByRole('button', { name: 'Tolak Pesanan' }).click()
    await rejectWithReason(page, 'Stok sedang kosong')

    await expect(page.getByText('Pesanan sudah dibatalkan otomatis').first()).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Tolak Pesanan' })).toHaveCount(0)
    await expect(main(page).getByRole('button', { name: 'Terima Pesanan' })).toHaveCount(0)
  })

  test('filter status dari query string dikirim ke BE, "Semua" tanpa parameter', async ({ page, mockApi }) => {
    const queries = mockSellerList(mockApi, () => [])

    await gotoHydrated(page, '/seller/order?status=PAID')
    await expect.poll(() => queries.at(-1)?.get('status')).toBe('PAID')

    await gotoHydrated(page, '/seller/order')
    await expect.poll(() => queries.length).toBeGreaterThan(1)
    expect(queries.at(-1)!.get('status')).toBeNull()
  })
})

test.describe('Detail pesanan seller', () => {
  test('terima pesanan PAID → status berubah ke diproses', async ({ page, mockApi }) => {
    let tx = paidTx('TX-1', { product: { ...makeTx('x', 'y').product, delivery_days: 2 } })
    mockSellerDetail(mockApi, () => tx)
    mockApi.on('PATCH', '/tx/confirm/TX-1', () => {
      tx = { ...tx, status: 'IN_PROGRESS', confirmed_at: new Date().toISOString() }
      return ok(tx)
    })

    await gotoHydrated(page, '/seller/order/TX-1')
    await expect(main(page).getByText('Respon Pesanan!')).toBeVisible()
    await expect(main(page).getByText('Sisa waktu konfirmasi')).toBeVisible()

    await main(page).getByRole('button', { name: 'Terima Pesanan' }).click()
    await page.getByRole('dialog', { name: 'Terima Pesanan?' }).getByRole('button', { name: 'Ya, Terima' }).click()

    await expect(page.getByText('Pesanan berhasil diterima').first()).toBeVisible()
    await expect(main(page).getByText('Respon Pesanan!')).toHaveCount(0)
    // IN_PROGRESS: countdown estimasi pengiriman (confirmed_at + delivery_days)
    await expect(main(page).getByText('Batas Waktu Pengiriman')).toBeVisible()
    await expect(main(page).getByText(/estimasi 2 hari/)).toBeVisible()
  })

  test('terima basi (409): pesan BE tampil & data dimuat ulang', async ({ page, mockApi }) => {
    let tx = paidTx('TX-1')
    mockSellerDetail(mockApi, () => tx)
    mockApi.on('PATCH', '/tx/confirm/TX-1', () => {
      tx = { ...tx, status: 'CANCELLED' }
      return fail(409, 'Pesanan sudah dibatalkan otomatis')
    })

    await gotoHydrated(page, '/seller/order/TX-1')
    await main(page).getByRole('button', { name: 'Terima Pesanan' }).click()
    await page.getByRole('dialog', { name: 'Terima Pesanan?' }).getByRole('button', { name: 'Ya, Terima' }).click()

    await expect(page.getByText('Pesanan sudah dibatalkan otomatis').first()).toBeVisible()
    await expect(main(page).getByText('Respon Pesanan!')).toHaveCount(0)
  })

  test('tolak pesanan dari detail', async ({ page, mockApi }) => {
    let tx = paidTx('TX-1')
    mockSellerDetail(mockApi, () => tx)
    let body: any = null
    mockApi.on('PATCH', '/tx/reject/TX-1', (route) => {
      body = route.request().postDataJSON()
      tx = { ...tx, status: 'REJECTED', rejected_at: new Date().toISOString() }
      return ok(tx)
    })

    await gotoHydrated(page, '/seller/order/TX-1')
    await main(page).getByRole('button', { name: 'Tolak Pesanan' }).click()
    await rejectWithReason(page, 'Produk sudah tidak tersedia')

    await expect(page.getByText('Pesanan berhasil ditolak').first()).toBeVisible()
    expect(body).toEqual({ reason: 'Produk sudah tidak tersedia' })
    await expect(main(page).getByText('Respon Pesanan!')).toHaveCount(0)
  })

  test('tolak basi (409) dari detail: pesan BE tampil, modal tertutup & data dimuat ulang (F-13)', async ({ page, mockApi }) => {
    let tx = paidTx('TX-1')
    mockSellerDetail(mockApi, () => tx)
    mockApi.on('PATCH', '/tx/reject/TX-1', () => {
      tx = { ...tx, status: 'REFUNDED' }
      return fail(409, 'Pesanan sudah dibatalkan otomatis')
    })

    await gotoHydrated(page, '/seller/order/TX-1')
    await main(page).getByRole('button', { name: 'Tolak Pesanan' }).click()
    await rejectWithReason(page, 'Produk sudah tidak tersedia')

    await expect(page.getByText('Pesanan sudah dibatalkan otomatis').first()).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Tolak Pesanan' })).toHaveCount(0)
    await expect(main(page).getByText('Respon Pesanan!')).toHaveCount(0)
  })

  test('kirim orderan (IN_PROGRESS) → konfirmasi → DELIVERED', async ({ page, mockApi }) => {
    let tx = makeTx('TX-1', 'PAY-1', { status: 'IN_PROGRESS', paid_at: hoursAgo(3), confirmed_at: hoursAgo(2) })
    mockSellerDetail(mockApi, () => tx)

    let form: Record<string, string> | null = null
    mockApi.on('POST', '/order/discussion/create', (route) => {
      // Ambil field multipart dari body mentah
      const raw = route.request().postData() ?? ''
      form = Object.fromEntries(
        [...raw.matchAll(/name="([^"]+)"\r\n\r\n([^\r]*)/g)].map((m) => [m[1]!, m[2]!]),
      )
      tx = { ...tx, status: 'DELIVERED', delivered_at: new Date().toISOString() }
      return ok({ id: 'D-1' })
    })

    await gotoHydrated(page, '/seller/order/TX-1')
    await main(page).getByPlaceholder('Tulis pesan disini...').fill('Akun: user1 / pass1')
    await main(page).getByRole('button', { name: 'Kirim Orderan' }).click()

    const dialog = page.getByRole('dialog', { name: 'Konfirmasi Kirim Orderan' })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Ya, Kirim Orderan' }).click()

    await expect(page.getByText('Pesanan terkirim ke pembeli').first()).toBeVisible()
    expect(form).toEqual({ transactionId: 'TX-1', message: 'Akun: user1 / pass1', discussionType: 'ORDER_DELIVERY' })
    await expect(main(page).getByText('Menunggu Konfirmasi Pembeli')).toBeVisible()
  })

  // EP04-03 (T-03): BE menolak kirim dari status lain dengan 403
  for (const [status, visible] of [
    ['PAID', true], ['IN_PROGRESS', true], ['REJECT', true], ['ARBITRAGE', true],
    ['DELIVERED', false], ['DONE', false], ['CANCEL_REQUEST', false],
  ] as const) {
    test(`tombol "Kirim Orderan" ${visible ? 'tampil' : 'tidak tampil'} pada ${status}`, async ({ page, mockApi }) => {
      const tx = makeTx('TX-1', 'PAY-1', { status, paid_at: hoursAgo(3), confirmed_at: hoursAgo(2), delivered_at: hoursAgo(1) })
      mockSellerDetail(mockApi, () => tx)

      await gotoHydrated(page, '/seller/order/TX-1')
      await expect(main(page).getByRole('button', { name: 'Kirim Pesan' })).toBeVisible()
      await expect(main(page).getByRole('button', { name: 'Kirim Orderan' })).toHaveCount(visible ? 1 : 0)
    })
  }

  test('countdown pengajuan batal dihitung dari cancel_requested_at, bukan updated_at (EP04-04)', async ({ page, mockApi }) => {
    const tx = makeTx('TX-1', 'PAY-1', {
      status: 'CANCEL_REQUEST', confirmed_at: hoursAgo(30),
      cancel_requested_at: hoursAgo(23), updated_at: new Date().toISOString(),
    })
    mockSellerDetail(mockApi, () => tx)

    await gotoHydrated(page, '/seller/order/TX-1')
    await expect(main(page).getByText('Batas Waktu Pembatalan Otomatis')).toBeVisible()
    // sisa ±1 jam (00:59:xx), bukan 23 jam lebih dari updated_at
    await expect(main(page).getByText(/^00:59:\d{2}$/)).toBeVisible()
  })

  test('kirim pesan biasa tidak mengubah status', async ({ page, mockApi }) => {
    const tx = makeTx('TX-1', 'PAY-1', { status: 'IN_PROGRESS', confirmed_at: hoursAgo(1) })
    mockSellerDetail(mockApi, () => tx)
    let txFetches = 0
    mockApi.on('GET', '/tx/get/TX-1', () => (txFetches++, ok(tx)))
    let raw = ''
    mockApi.on('POST', '/order/discussion/create', (route) => {
      raw = route.request().postData() ?? ''
      return ok({ id: 'D-2' })
    })

    await gotoHydrated(page, '/seller/order/TX-1')
    await expect(main(page).getByText('Batas Waktu Pengiriman')).toBeVisible()
    const fetchesBefore = txFetches

    await main(page).getByPlaceholder('Tulis pesan disini...').fill('Halo, sedang diproses ya')
    await main(page).getByRole('button', { name: 'Kirim Pesan' }).click()

    await expect(page.getByText('Pesan terkirim').first()).toBeVisible()
    expect(raw).toContain('MESSAGE')
    await expect(main(page).getByPlaceholder('Tulis pesan disini...')).toHaveValue('')
    expect(txFetches).toBe(fetchesBefore) // transaksi tidak perlu dimuat ulang
  })

  test('kirim pesan saat koneksi putus: pesan koneksi tampil, tidak crash (F-26)', async ({ page, mockApi }) => {
    mockSellerDetail(mockApi, () => makeTx('TX-1', 'PAY-1', { status: 'IN_PROGRESS', confirmed_at: hoursAgo(1) }))
    await gotoHydrated(page, '/seller/order/TX-1')
    await page.route('**/backend/order/discussion/create', (route) => route.abort('internetdisconnected'))

    await main(page).getByPlaceholder('Tulis pesan disini...').fill('Halo')
    await main(page).getByRole('button', { name: 'Kirim Pesan' }).click()

    await expect(page.getByText('Tidak dapat terhubung ke server', { exact: false }).first()).toBeVisible()
    await expect(main(page).getByPlaceholder('Tulis pesan disini...')).toHaveValue('Halo')
  })

  test('kirim pesan kosong ditolak lewat toast, bukan alert browser', async ({ page, mockApi }) => {
    mockSellerDetail(mockApi, () => makeTx('TX-1', 'PAY-1', { status: 'IN_PROGRESS', confirmed_at: hoursAgo(1) }))
    let nativeDialog = false
    page.on('dialog', (d) => {
      nativeDialog = true
      void d.dismiss()
    })

    await gotoHydrated(page, '/seller/order/TX-1')
    await main(page).getByRole('button', { name: 'Kirim Pesan' }).click()

    await expect(page.getByText('Pesan tidak boleh kosong').first()).toBeVisible({ timeout: 3000 })
    expect(nativeDialog).toBe(false)
  })

  for (const action of ['accept', 'reject'] as const) {
    test(`pengajuan batal: seller ${action === 'accept' ? 'menerima' : 'menolak'}`, async ({ page, mockApi }) => {
      let tx = makeTx('TX-1', 'PAY-1', {
        status: 'CANCEL_REQUEST',
        tx_description: 'Salah beli varian',
        updated_at: hoursAgo(2),
      })
      mockSellerDetail(mockApi, () => tx)
      const called: string[] = []
      mockApi.on('PATCH', `/tx/cancel/${action}/TX-1`, () => {
        called.push(action)
        tx = { ...tx, status: action === 'accept' ? 'CANCELLED' : 'IN_PROGRESS' }
        return ok(tx)
      })

      await gotoHydrated(page, '/seller/order/TX-1')
      await expect(main(page).getByText('Pembeli Mengajukan Pembatalan!')).toBeVisible()
      await expect(main(page).getByText('Salah beli varian')).toBeVisible()
      await expect(main(page).getByText('Batas Waktu Pembatalan Otomatis')).toBeVisible()

      const button = action === 'accept' ? 'Setujui Pembatalan' : 'Tolak Pembatalan'
      await main(page).getByRole('button', { name: button }).click()
      // F-12: aksi lewat dialog konfirmasi; "Batal" tidak memanggil BE
      const dialog = page.getByRole('dialog', { name: `${button}?` })
      await dialog.getByRole('button', { name: 'Batal' }).click()
      expect(called).toEqual([])
      await main(page).getByRole('button', { name: button }).click()
      await dialog.getByRole('button', { name: action === 'accept' ? 'Ya, Setujui' : 'Ya, Tolak' }).click()

      await expect(page.getByText(action === 'accept' ? 'transaksi akan dibatalkan' : 'transaksi akan dilanjutkan').first()).toBeVisible()
      expect(called).toEqual([action])
      await expect(main(page).getByText('Pembeli Mengajukan Pembatalan!')).toHaveCount(0)
    })
  }

  test('pesanan PAID: tidak ada tombol "Batalkan" placeholder, pembatalan lewat "Tolak Pesanan" (F-09)', async ({ page, mockApi }) => {
    mockSellerDetail(mockApi, () => paidTx('TX-1'))

    await gotoHydrated(page, '/seller/order/TX-1')
    await expect(main(page).getByRole('button', { name: 'Tolak Pesanan' })).toBeVisible()
    await expect(main(page).getByRole('button', { name: 'Batalkan', exact: true })).toHaveCount(0)
  })

  test('UNPAID tanpa expired_at: countdown memakai created_at + 24 jam', async ({ page, mockApi }) => {
    mockSellerDetail(mockApi, () => makeTx('TX-1', 'PAY-1', { status: 'UNPAID', created_at: hoursAgo(1), expired_at: null }))

    await gotoHydrated(page, '/seller/order/TX-1')
    await expect(main(page).getByText('Batas Waktu Pembayaran')).toBeVisible({ timeout: 5000 })
    // ^...$: jangan ikut cocok dengan stempel waktu created_at saat tes jalan pukul 22–23
    await expect(main(page).getByText(/^2[23]:\d{2}:\d{2}$/)).toBeVisible({ timeout: 3000 })
  })

  test('UNPAID: kotak pesan diganti keterangan diskusi dibuka setelah pembayaran (F-104)', async ({ page, mockApi }) => {
    mockSellerDetail(mockApi, () => makeTx('TX-1', 'PAY-1', { status: 'UNPAID', created_at: hoursAgo(1) }))

    await gotoHydrated(page, '/seller/order/TX-1')
    await expect(main(page).getByText('Diskusi pesanan dibuka setelah pembayaran diterima.')).toBeVisible()
    await expect(main(page).getByPlaceholder('Tulis pesan disini...')).toHaveCount(0)
    await expect(main(page).getByRole('button', { name: 'Kirim Pesan' })).toHaveCount(0)
  })

  test('pesanan toko lain (403): halaman error tanpa kerangka detail (F-111)', async ({ page, mockApi }) => {
    const message = 'Anda bukan pembeli atau penjual pesanan ini'
    mockApi
      .asRole('SELLER')
      .on('GET', '/tx/get/TX-LAIN', fail(403, message))
      .on('GET', '/order/discussion/transaction/TX-LAIN', fail(403, message))
      .on('GET', '/order/file/transaction/TX-LAIN', fail(403, message))
      .on('GET', '/review/transaction/TX-LAIN', fail(403, message))
      .on('GET', '/guarantee/transaction/TX-LAIN', fail(403, message))

    await gotoHydrated(page, '/seller/order/TX-LAIN')
    await expect(page.getByRole('heading', { name: 'Anda tidak dapat mengakses halaman ini' })).toBeVisible()
    await expect(page.getByPlaceholder('Tulis pesan disini...')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Kirim Pesan' })).toHaveCount(0)
    await expect(page.getByText('Order Detail')).toHaveCount(0)
  })
})

test.describe('Diskusi pesanan (seller): gagal muat & pesan baru', () => {
  const discMsg = (id: number, role: string, message: string) => ({
    id, transaction_id: 'TX-1', username: `${role.toLowerCase()}_test`, sender_role: role,
    message, discussion_type: 'MESSAGE', file: null, created_at: hoursAgo(2),
  })
  const discPage = (all: unknown[], pageNo: number, size: number) => ({
    page: pageNo, size, total_elements: all.length, total_pages: Math.max(1, Math.ceil(all.length / size)),
    last: (pageNo + 1) * size >= all.length, content: all.slice(pageNo * size, pageNo * size + size),
  })
  const sentMessage = (raw: string) => raw.match(/name="message"\r\n\r\n([^\r]*)/)?.[1] ?? ''

  test('lebih dari satu halaman: pesan yang baru dikirim terlihat (F-65)', async ({ page, mockApi }) => {
    const discussions: unknown[] = Array.from({ length: 20 }, (_, i) => discMsg(i + 1, i % 2 ? 'BUYER' : 'SELLER', `Pesan lama ${i + 1}`))
    mockSellerDetail(mockApi, () => makeTx('TX-1', 'PAY-1', { status: 'IN_PROGRESS', confirmed_at: hoursAgo(1) }))
    mockApi
      .on('GET', '/order/discussion/transaction/TX-1', (_r, url) =>
        ok(discPage(discussions, Number(url.searchParams.get('page') ?? 0), Number(url.searchParams.get('size') ?? 20))))
      .on('POST', '/order/discussion/create', (route) => {
        discussions.push(discMsg(21, 'SELLER', sentMessage(route.request().postDataBuffer()?.toString('latin1') ?? '')))
        return ok(null)
      })

    await gotoHydrated(page, '/seller/order/TX-1')
    await expect(main(page).getByText('Pesan lama 1', { exact: true })).toBeVisible()
    await main(page).getByPlaceholder('Tulis pesan disini...').fill('Pesan paling baru')
    await main(page).getByRole('button', { name: 'Kirim Pesan', exact: true }).click()

    await expect(page.getByText('Pesan terkirim').first()).toBeVisible()
    await expect(main(page).getByText('Pesan paling baru')).toBeVisible()
  })

  test('gagal memuat diskusi: pesan error, bukan "Belum ada diskusi" (F-64)', async ({ page, mockApi }) => {
    mockSellerDetail(mockApi, () => makeTx('TX-1', 'PAY-1', { status: 'IN_PROGRESS', confirmed_at: hoursAgo(1) }))
    mockApi.on('GET', '/order/discussion/transaction/TX-1', fail(500, 'Internal server error'))

    await gotoHydrated(page, '/seller/order/TX-1')
    await expect(main(page).getByText('#TX-1').first()).toBeVisible()
    await expect(main(page).getByText('Gagal memuat diskusi')).toBeVisible()
    await expect(main(page).getByText('Belum ada diskusi', { exact: false })).toHaveCount(0)
  })
})

test.describe('Seller ajukan arbitrase (penangguhan)', () => {
  async function fillReason(page: Page, reason: string) {
    const dialog = page.getByRole('dialog', { name: 'Ajukan Penangguhan Pesanan' })
    await expect(dialog).toBeVisible()
    const submit = dialog.getByRole('button', { name: 'Ajukan Penangguhan Pesanan' })
    await dialog.getByRole('textbox').fill('pendek')
    await expect(submit).toBeDisabled()
    await dialog.getByRole('textbox').fill(reason)
    await submit.click()
  }

  test('REJECT: Tangguhkan mengirim alasan → ARBITRAGE, tombol hilang', async ({ page, mockApi }) => {
    let tx = makeTx('TX-1', 'PAY-1', { status: 'REJECT', confirmed_at: hoursAgo(5), delivered_at: hoursAgo(3), rejected_at: hoursAgo(1) })
    mockSellerDetail(mockApi, () => tx)
    let body: any = null
    mockApi.on('PATCH', '/tx/arbitrage/TX-1', (route) => {
      body = route.request().postDataJSON()
      tx = { ...tx, status: 'ARBITRAGE' }
      return ok(tx)
    })

    await gotoHydrated(page, '/seller/order/TX-1')
    await main(page).getByRole('button', { name: 'Tangguhkan' }).click()
    await fillReason(page, 'Akun sudah sesuai pesanan, pembeli salah login')

    await expect(page.getByText('Penangguhan berhasil diajukan').first()).toBeVisible()
    expect(body).toEqual({ reason: 'Akun sudah sesuai pesanan, pembeli salah login' })
    await expect(main(page).getByRole('button', { name: 'Tangguhkan' })).toHaveCount(0)
  })

  test('tolakan BE (status berubah) tampil dan data dimuat ulang', async ({ page, mockApi }) => {
    let tx = makeTx('TX-1', 'PAY-1', { status: 'REJECT', confirmed_at: hoursAgo(5), rejected_at: hoursAgo(1) })
    mockSellerDetail(mockApi, () => tx)
    mockApi.on('PATCH', '/tx/arbitrage/TX-1', () => {
      tx = { ...tx, status: 'REFUNDED' }
      return fail(409, 'Arbitrase tidak bisa diajukan pada status REFUNDED')
    })

    await gotoHydrated(page, '/seller/order/TX-1')
    await main(page).getByRole('button', { name: 'Tangguhkan' }).click()
    await fillReason(page, 'Pembeli menolak tanpa alasan jelas')

    await expect(page.getByText('Arbitrase tidak bisa diajukan pada status REFUNDED').first()).toBeVisible()
    await expect(main(page).getByRole('button', { name: 'Tangguhkan' })).toHaveCount(0)
  })
})

test.describe('Kirim orderan via file & kiriman otomatis', () => {
  test('kirim orderan dengan file: file ikut multipart, tipe ORDER_DELIVERY', async ({ page, mockApi }) => {
    let tx = makeTx('TX-1', 'PAY-1', { status: 'IN_PROGRESS', paid_at: hoursAgo(3), confirmed_at: hoursAgo(2) })
    mockSellerDetail(mockApi, () => tx)
    let raw = ''
    mockApi.on('POST', '/order/discussion/create', (route) => {
      raw = route.request().postDataBuffer()?.toString('latin1') ?? ''
      tx = { ...tx, status: 'DELIVERED', delivered_at: new Date().toISOString() }
      return ok({ id: 'D-1' })
    })

    await gotoHydrated(page, '/seller/order/TX-1')
    await main(page).getByPlaceholder('Tulis pesan disini...').fill('Akun ada di file terlampir')
    await main(page).locator('input[type="file"]').last()
      .setInputFiles({ name: 'akun.txt', mimeType: 'text/plain', buffer: Buffer.from('user1:pass1') })
    await main(page).getByRole('button', { name: 'Kirim Orderan' }).click()
    await page.getByRole('dialog', { name: 'Konfirmasi Kirim Orderan' }).getByRole('button', { name: 'Ya, Kirim Orderan' }).click()

    await expect(page.getByText('Pesanan terkirim ke pembeli').first()).toBeVisible()
    expect(raw).toContain('name="file"; filename="akun.txt"')
    expect(raw).toMatch(/name="discussionType"\r\n\r\nORDER_DELIVERY/)
    await expect(main(page).getByText('Menunggu Konfirmasi Pembeli')).toBeVisible()
  })

  test('kiriman otomatis dari stok tampil di diskusi & ringkasan "Order sudah dikirim"', async ({ page, mockApi }) => {
    const delivery = {
      id: 'D-9', transaction_id: 'TX-1', username: 'sistem', sender_role: 'SELLER',
      message: 'UID: akun-777', discussion_type: 'STOCK_DELIVERY', file: null, created_at: hoursAgo(1),
    }
    mockSellerDetail(mockApi, () => makeTx('TX-1', 'PAY-1', { status: 'DELIVERED', paid_at: hoursAgo(2), delivered_at: hoursAgo(1) }))
    mockApi
      .on('GET', '/order/discussion/transaction/TX-1', ok(page1([delivery])))
      .on('GET', '/order/file/transaction/TX-1', ok(page1([delivery])))

    await gotoHydrated(page, '/seller/order/TX-1')
    await expect(main(page).getByText('Order sudah dikirim penjual!')).toBeVisible()
    await expect(main(page).getByText('Otomatis Kirim Akun (Stocking)')).toBeVisible()
    await expect(main(page).getByText('akun-777').first()).toBeVisible()
    await expect(main(page).getByRole('button', { name: 'Kirim Orderan' })).toHaveCount(0)
  })
})

test.describe('Chat pembeli dari detail pesanan seller', () => {
  test('kirim pesan lalu /seller/chat membuka percakapan itu (observasi UAT S4)', async ({ page, mockApi }) => {
    const tx = makeTx('TX-1', 'PAY-1', { status: 'IN_PROGRESS', confirmed_at: hoursAgo(1) })
    mockSellerDetail(mockApi, () => tx)
    const conversation = {
      id: 88, buyer_id: 1, buyer_username: 'pembeli_tes', buyer_avatar_url: null,
      merchant: { id: 10, name: 'Toko Saya', slug: 'toko-saya', logo_url: '', banner_url: '', description: '', status: 'ACTIVE' },
      created_at: '2026-12-03T08:00:00', last_message: 'Pesanan sedang diproses', last_message_at: '2026-12-03T08:00:00',
      last_sender_id: 2, last_sender_type: 'SELLER', buyer_unread_count: 1, seller_unread_count: 0,
    }
    const sentChat = {
      id: 5, conversation_id: 88, senderId: 2, sender_type: 'SELLER', message: 'Pesanan sedang diproses', product: null,
      transaction: null, file: null, status: 'SENT', created_at: '2026-12-03T08:00:00', updated_at: '2026-12-03T08:00:00',
    }
    let raw = ''
    mockApi
      .on('POST', '/chat/send', (route) => { raw = route.request().postDataBuffer()?.toString('latin1') ?? ''; return ok(sentChat) })
      .on('GET', '/chat/seller/conversation', ok(page1([conversation])))
      .on('GET', '/chat/conversation/88', ok(page1([sentChat])))

    await gotoHydrated(page, '/seller/order/TX-1')
    await page.getByRole('main').getByRole('button', { name: 'Chat Pembeli' }).click()
    const dialog = page.getByRole('dialog', { name: 'Kirim pesan ke pembeli' })
    await dialog.getByRole('textbox').fill('Pesanan sedang diproses')
    await dialog.getByRole('button', { name: /Kirim/ }).last().click()

    await expect(page.getByText('Pesan terkirim').first()).toBeVisible()
    expect(raw).toContain('TX-1')
    await expect(page).toHaveURL(/\/seller\/chat\?conversation=88$/)
    await expect(page.getByRole('main').getByText('pembeli_tes').first()).toBeVisible()
    await expect(page.getByRole('main').getByPlaceholder('Ketik pesan...')).toBeVisible()
  })
})

test.describe('Penilaian seller atas pembeli', () => {
  const sellerReview = (overrides: Record<string, unknown> = {}) => ({
    id: 2, transaction_id: 'TX-R', product_id: 1, reviewed_user_id: 1, reviewed_username: 'buyer_test',
    reviewer_id: 2, reviewer_username: 'seller', user_type: 'SELLER', rating: 4, comment: 'Pembeli cepat',
    created_at: hoursAgo(750), updated_at: hoursAgo(750), ...overrides,
  })

  test('batas ubah lewat (editable_until): form ubah disembunyikan, keterangan batas tampil', async ({ page, mockApi }) => {
    mockSellerDetail(mockApi, () => makeTx('TX-R', 'PAY-R', { status: 'COMPLETE', done_at: hoursAgo(800) }))
    mockApi.on('GET', '/review/transaction/TX-R', ok([sellerReview({ editable_until: hoursAgo(30) })]))

    await gotoHydrated(page, '/seller/order/TX-R')
    await expect(main(page).getByText('Penilaian Penjual')).toBeVisible()
    await expect(main(page).getByTestId('review-edit-closed')).toContainText('Penilaian tidak bisa diubah lagi')
    await expect(main(page).getByRole('button', { name: 'Edit Penilaian' })).toHaveCount(0)
  })

  test('masih dalam batas ubah: form ubah tampil', async ({ page, mockApi }) => {
    mockSellerDetail(mockApi, () => makeTx('TX-R', 'PAY-R', { status: 'COMPLETE', done_at: hoursAgo(30) }))
    mockApi.on('GET', '/review/transaction/TX-R', ok([sellerReview({ editable_until: new Date(Date.now() + 3600_000).toISOString() })]))

    await gotoHydrated(page, '/seller/order/TX-R')
    await expect(main(page).getByRole('button', { name: 'Edit Penilaian' })).toBeVisible()
    await expect(main(page).getByTestId('review-edit-closed')).toHaveCount(0)
  })
})
