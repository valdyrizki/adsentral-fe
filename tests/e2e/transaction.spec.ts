import { test, expect, ok, fail, emptyPage, gotoHydrated, type MockApi } from './support/fixtures'
import { makeTx } from './support/payment'
import type { Page } from '@playwright/test'

type Tx = ReturnType<typeof makeTx>

const page1 = <T>(content: T[]) => ({ ...emptyPage(), content, total_elements: content.length, total_pages: 1 })
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString()
const main = (page: Page) => page.getByRole('main')

/** Pesanan yang sudah dikirim seller 1 jam lalu, menunggu respon buyer */
const deliveredTx = (id: string, overrides: Record<string, unknown> = {}) =>
  makeTx(id, `PAY-${id}`, {
    status: 'DELIVERED', paid_at: hoursAgo(5), confirmed_at: hoursAgo(4), delivered_at: hoursAgo(1), ...overrides,
  })

const makeReview = (overrides: Record<string, unknown> = {}) => ({
  id: 1, transaction_id: 'TX-1', product_id: 1, reviewed_user_id: 2, reviewed_username: 'seller',
  reviewer_id: 1, reviewer_username: 'buyer_test', user_type: 'BUYER', rating: 3, comment: 'Lumayan',
  created_at: hoursAgo(1), updated_at: hoursAgo(1), ...overrides,
})

/** Mock halaman detail transaksi buyer; `getTx` dipanggil tiap fetch supaya status bisa berubah */
function mockBuyerDetail(mockApi: MockApi, getTx: () => Tx, reviews: () => unknown[] = () => []) {
  const id = getTx().id
  mockApi
    .asRole('BUYER')
    .on('GET', `/tx/get/${id}`, () => ok(getTx()))
    .on('GET', `/order/discussion/transaction/${id}`, ok(emptyPage()))
    .on('GET', `/order/file/transaction/${id}`, ok(emptyPage()))
    .on('GET', `/review/transaction/${id}`, () => ok(reviews()))
    .on('GET', `/guarantee/transaction/${id}`, fail(404, 'Tidak ada garansi'))
}

/** Mock halaman daftar transaksi buyer; mengembalikan query tiap request daftar */
function mockBuyerList(mockApi: MockApi, getTxs: () => Tx[]) {
  const queries: URLSearchParams[] = []
  mockApi.asRole('BUYER').on('GET', '/tx/buyer', (_r, url) => {
    queries.push(url.searchParams)
    return ok(page1(getTxs()))
  })
  return queries
}

/** Isi alasan di modal (validasi minimal 10 karakter) lalu kirim */
async function submitReason(page: Page, dialogName: string, submitName: string, reason: string) {
  const dialog = page.getByRole('dialog', { name: dialogName })
  await expect(dialog).toBeVisible()
  const submit = dialog.getByRole('button', { name: submitName })

  await dialog.getByRole('textbox').fill('rusak')
  await expect(dialog.getByText('Alasan minimal 10 karakter')).toBeVisible()
  await expect(submit).toBeDisabled()

  await dialog.getByRole('textbox').fill(`  ${reason}  `)
  await expect(submit).toBeEnabled()
  await submit.click()
}

test.describe('Daftar transaksi buyer', () => {
  test('menampilkan transaksi & tombol bayar untuk UNPAID', async ({ page, mockApi }) => {
    mockBuyerList(mockApi, () => [
      makeTx('TX-1', 'PAY-1', { status: 'UNPAID' }),
      deliveredTx('TX-2'),
    ])

    await gotoHydrated(page, '/transaction')
    const row = (id: string) => main(page).locator('div.border-b').filter({ hasText: `#${id}` })

    await expect(row('TX-1').getByText('25.000 x 2 = Rp 50.000')).toBeVisible()
    await expect(row('TX-1').getByRole('link', { name: 'Lakukan Pembayaran' })).toHaveAttribute('href', '/payment/PAY-1')
    await expect(row('TX-2').getByRole('link', { name: 'Lakukan Pembayaran' })).toHaveCount(0)
    await expect(row('TX-2').getByRole('link', { name: '#TX-2' })).toHaveAttribute('href', '/transaction/TX-2')
  })

  test('filter status dari URL & pencarian ID dikirim ke BE', async ({ page, mockApi }) => {
    const queries = mockBuyerList(mockApi, () => [])

    await gotoHydrated(page, '/transaction?status=DELIVERED')
    await expect(main(page).getByText('Tidak ada transaksi dengan status Dikirim')).toBeVisible()
    expect(queries.at(-1)?.get('status')).toBe('DELIVERED')

    await main(page).getByPlaceholder('Cari ID transaksi').fill(' TX-9 ')
    await main(page).getByPlaceholder('Cari ID transaksi').press('Enter')

    await expect(main(page).getByText("Tidak ada transaksi dengan status Dikirim dan ID 'TX-9'")).toBeVisible()
    expect(queries.at(-1)?.get('keyword')).toBe('TX-9')
    expect(queries.at(-1)?.get('status')).toBe('DELIVERED')
    await expect(page).toHaveURL(/status=DELIVERED/)
    await expect(page).toHaveURL(/keyword=TX-9/)
  })

  test('status ditolak BE (400): toast & filter kembali ke "Semua"', async ({ page, mockApi }) => {
    const queries: URLSearchParams[] = []
    mockApi.asRole('BUYER').on('GET', '/tx/buyer', (_r, url) => {
      queries.push(url.searchParams)
      return url.searchParams.get('status') ? fail(400, 'Status tidak valid') : ok(page1([]))
    })

    await gotoHydrated(page, '/transaction?status=PAID')

    await expect(page.getByText('Filter status tidak valid').first()).toBeVisible()
    await expect(main(page).getByText('Belum ada transaksi')).toBeVisible()
    expect(queries.at(-1)?.has('status')).toBe(false)
    await expect(page).not.toHaveURL(/status=/)
  })

  test('daftar: tanpa tombol placeholder; "Tangguhkan" ke detail, UNPAID dibatalkan dari halaman pembayaran (F-16)', async ({ page, mockApi }) => {
    mockBuyerList(mockApi, () => [makeTx('TX-1', 'PAY-1', { status: 'UNPAID' }), deliveredTx('TX-2')])
    const dialogs: string[] = []
    page.on('dialog', (d) => {
      dialogs.push(d.message())
      void d.dismiss()
    })

    await gotoHydrated(page, '/transaction')
    await expect(main(page).getByRole('link', { name: 'Lakukan Pembayaran' })).toHaveAttribute('href', '/payment/PAY-1')
    await expect(main(page).getByRole('button', { name: 'Batalkan', exact: true })).toHaveCount(0)
    await expect(main(page).getByRole('link', { name: 'Tangguhkan', exact: true })).toHaveAttribute('href', '/transaction/TX-2')
    expect(dialogs).toEqual([])
  })
})

test.describe('Detail transaksi buyer', () => {
  test('tombol aksi sesuai status', async ({ page, mockApi }) => {
    let tx = makeTx('TX-1', 'PAY-1', { status: 'PAID', paid_at: hoursAgo(1) })
    mockBuyerDetail(mockApi, () => tx)

    await gotoHydrated(page, '/transaction/TX-1')
    await expect(main(page).getByText('#TX-1').first()).toBeVisible()
    for (const name of ['Selesaikan Pesanan', 'Tolak Pesanan', 'Tangguhkan', 'Ajukan Pembatalan']) {
      await expect(main(page).getByRole('button', { name, exact: true })).toHaveCount(0)
    }
    await expect(main(page).getByRole('button', { name: 'Kirim Pesan' })).toBeVisible()

    // Status final → form diskusi disembunyikan
    tx = { ...tx, status: 'REJECTED', rejected_at: hoursAgo(0) }
    await main(page).getByRole('button', { name: 'Refresh' }).click()
    await expect(main(page).getByRole('button', { name: 'Kirim Pesan' })).toHaveCount(0)
  })

  test('DELIVERED: selesaikan pesanan lewat dialog konfirmasi → DONE', async ({ page, mockApi }) => {
    let tx = deliveredTx('TX-1')
    mockBuyerDetail(mockApi, () => tx)
    let accepted = 0
    mockApi.on('PATCH', '/tx/order/accept/TX-1', () => {
      accepted++
      tx = { ...tx, status: 'DONE', done_at: new Date().toISOString() }
      return ok(tx)
    })

    await gotoHydrated(page, '/transaction/TX-1')
    await expect(main(page).getByText('Batas Waktu Konfirmasi Pesanan')).toBeVisible()
    // delivered_at 1 jam lalu → sisa ±23 jam
    await expect(main(page).getByText(/^2[23]:\d{2}:\d{2}$/)).toBeVisible()

    await main(page).getByRole('button', { name: 'Selesaikan Pesanan' }).click()
    const dialog = page.getByRole('dialog', { name: 'Selesaikan Pesanan' })
    await dialog.getByRole('button', { name: 'Kembali' }).click()
    await expect(dialog).toHaveCount(0)
    expect(accepted).toBe(0)

    await main(page).getByRole('button', { name: 'Selesaikan Pesanan' }).click()
    await page.getByRole('dialog', { name: 'Selesaikan Pesanan' }).getByRole('button', { name: 'Ya, Selesaikan' }).click()

    await expect(page.getByText('Pesanan berhasil diselesaikan').first()).toBeVisible()
    expect(accepted).toBe(1)
    await expect(main(page).getByText('Respon Pesanan!')).toHaveCount(0)
    await expect(main(page).getByText('Transaksi Sedang Diproses')).toBeVisible()
    await expect(main(page).getByText('Berikan Penilaian Anda Mengenai Transaksi Ini!')).toBeVisible()
  })

  test('DELIVERED: selesaikan basi (409) → pesan BE & data dimuat ulang', async ({ page, mockApi }) => {
    let tx = deliveredTx('TX-1')
    mockBuyerDetail(mockApi, () => tx)
    mockApi.on('PATCH', '/tx/order/accept/TX-1', () => {
      tx = { ...tx, status: 'DONE', done_at: new Date().toISOString() }
      return fail(409, 'Pesanan sudah diselesaikan otomatis')
    })

    await gotoHydrated(page, '/transaction/TX-1')
    await main(page).getByRole('button', { name: 'Selesaikan Pesanan' }).click()
    await page.getByRole('dialog', { name: 'Selesaikan Pesanan' }).getByRole('button', { name: 'Ya, Selesaikan' }).click()

    await expect(page.getByText('Pesanan sudah diselesaikan otomatis').first()).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Selesaikan Pesanan' })).toHaveCount(0)
    await expect(main(page).getByText('Respon Pesanan!')).toHaveCount(0)
  })

  test('DELIVERED: tolak hasil kiriman → REJECT', async ({ page, mockApi }) => {
    let tx = deliveredTx('TX-1')
    mockBuyerDetail(mockApi, () => tx)
    let body: unknown = null
    mockApi.on('PATCH', '/tx/order/reject/TX-1', (route) => {
      body = route.request().postDataJSON()
      tx = { ...tx, status: 'REJECT', rejected_at: new Date().toISOString(), tx_description: 'Akun tidak bisa login' }
      return ok(tx)
    })

    await gotoHydrated(page, '/transaction/TX-1')
    await main(page).getByRole('button', { name: 'Tolak Pesanan' }).click()
    await submitReason(page, 'Tolak Pesanan', 'Tolak Pesanan', 'Akun tidak bisa login')

    await expect(page.getByText('Pesanan berhasil ditolak').first()).toBeVisible()
    expect(body).toEqual({ reason: 'Akun tidak bisa login' })
    await expect(page.getByRole('dialog', { name: 'Tolak Pesanan' })).toHaveCount(0)
    await expect(main(page).getByText('Respon Pesanan!')).toHaveCount(0)
  })

  test('DELIVERED: ajukan penangguhan (arbitrase) → ARBITRAGE', async ({ page, mockApi }) => {
    let tx = deliveredTx('TX-1')
    mockBuyerDetail(mockApi, () => tx)
    let body: unknown = null
    mockApi.on('PATCH', '/tx/arbitrage/TX-1', (route) => {
      body = route.request().postDataJSON()
      tx = { ...tx, status: 'ARBITRAGE', tx_description: 'Penjual tidak merespon' }
      return ok(tx)
    })

    await gotoHydrated(page, '/transaction/TX-1')
    await main(page).getByRole('button', { name: 'Tangguhkan', exact: true }).click()
    await submitReason(page, 'Ajukan Penangguhan Pesanan', 'Ajukan Penangguhan Pesanan', 'Penjual tidak merespon')

    await expect(page.getByText('Penangguhan berhasil diajukan').first()).toBeVisible()
    expect(body).toEqual({ reason: 'Penjual tidak merespon' })
    await expect(main(page).getByText('Penangguhan Diajukan ke Admin!')).toBeVisible()
    await expect(main(page).getByText('Penjual tidak merespon')).toBeVisible()
    await expect(main(page).getByRole('button', { name: 'Tangguhkan', exact: true })).toHaveCount(0)
  })

  test('IN_PROGRESS: ajukan pembatalan → CANCEL_REQUEST, lalu tarik kembali', async ({ page, mockApi }) => {
    let tx = makeTx('TX-1', 'PAY-1', { status: 'IN_PROGRESS', paid_at: hoursAgo(3), confirmed_at: hoursAgo(2) })
    mockBuyerDetail(mockApi, () => tx)
    let body: unknown = null
    mockApi.on('PATCH', '/tx/cancel/request/TX-1', (route) => {
      body = route.request().postDataJSON()
      tx = { ...tx, status: 'CANCEL_REQUEST', tx_description: 'Salah beli varian', updated_at: new Date().toISOString() }
      return ok(tx)
    })
    let withdrawn = 0
    mockApi.on('PATCH', '/tx/cancel/withdraw/TX-1', () => {
      withdrawn++
      tx = { ...tx, status: 'IN_PROGRESS' }
      return ok(tx)
    })

    await gotoHydrated(page, '/transaction/TX-1')
    await main(page).getByRole('button', { name: 'Ajukan Pembatalan' }).click()
    await submitReason(page, 'Ajukan Pembatalan Pesanan', 'Ajukan Pembatalan Pesanan', 'Salah beli varian')

    await expect(page.getByText('Pembatalan berhasil diajukan').first()).toBeVisible()
    expect(body).toEqual({ reason: 'Salah beli varian' })
    await expect(main(page).getByText('Salah beli varian')).toBeVisible()
    await expect(main(page).getByText('Batas Waktu Pembatalan Otomatis')).toBeVisible()

    await main(page).getByRole('button', { name: 'Tarik Pengajuan Pembatalan' }).click()
    await page.getByRole('dialog', { name: 'Tarik Pengajuan Pembatalan?' }).getByRole('button', { name: 'Ya, Tarik' }).click()

    await expect(page.getByText('transaksi akan dilanjutkan seperti semula').first()).toBeVisible()
    expect(withdrawn).toBe(1)
    await expect(main(page).getByRole('button', { name: 'Ajukan Pembatalan' })).toBeVisible()
  })

  test('DONE: kirim penilaian baru', async ({ page, mockApi }) => {
    const tx = makeTx('TX-1', 'PAY-1', { status: 'DONE', done_at: hoursAgo(1) })
    let reviews: unknown[] = []
    mockBuyerDetail(mockApi, () => tx, () => reviews)
    let body: unknown = null
    mockApi.on('POST', '/review/create', (route) => {
      body = route.request().postDataJSON()
      reviews = [makeReview({ rating: 5, comment: 'Akun aman, mantap' })]
      return ok(reviews[0])
    })

    await gotoHydrated(page, '/transaction/TX-1')
    await expect(main(page).getByText('Pilih Rating Kamu:')).toBeVisible()
    await main(page).getByText('Penilaian Kamu:').locator('..').getByRole('textbox').fill('Akun aman, mantap')
    await main(page).getByRole('button', { name: 'Kirim Penilaian' }).click()

    await expect(page.getByText('Penilaian terkirim').first()).toBeVisible()
    expect(body).toEqual({ transaction_id: 'TX-1', rating: 5, comment: 'Akun aman, mantap' })
    await expect(main(page).getByText('Penilaian Pembeli')).toBeVisible()
    await expect(main(page).getByRole('button', { name: 'Edit Penilaian' })).toBeVisible()
  })

  test('edit penilaian: form terisi penilaian sebelumnya; simpan tanpa ubah tidak menimpa (F-17)', async ({ page, mockApi }) => {
    const tx = makeTx('TX-1', 'PAY-1', { status: 'COMPLETE', done_at: hoursAgo(30) })
    mockBuyerDetail(mockApi, () => tx, () => [makeReview({ rating: 3, comment: 'Lumayan' })])
    let body: unknown = null
    mockApi.on('PATCH', '/review/update', (route) => {
      body = route.request().postDataJSON()
      return ok(makeReview({ rating: 3, comment: 'Lumayan' }))
    })

    await gotoHydrated(page, '/transaction/TX-1')
    await expect(main(page).getByRole('button', { name: 'Edit Penilaian' })).toBeVisible()
    await expect(main(page).getByText('Penilaian Kamu:').locator('..').getByRole('textbox')).toHaveValue('Lumayan', { timeout: 3000 })

    await main(page).getByRole('button', { name: 'Edit Penilaian' }).click()
    await expect(page.getByText('Penilaian terkirim').first()).toBeVisible()
    expect(body).toEqual({ transaction_id: 'TX-1', rating: 3, comment: 'Lumayan' })
  })

  test('batas ubah penilaian lewat (editable_until): form ubah disembunyikan, keterangan batas tampil', async ({ page, mockApi }) => {
    const tx = makeTx('TX-1', 'PAY-1', { status: 'COMPLETE', done_at: hoursAgo(800) })
    mockBuyerDetail(mockApi, () => tx, () => [makeReview({ created_at: hoursAgo(750), editable_until: hoursAgo(30) })])

    await gotoHydrated(page, '/transaction/TX-1')
    await expect(main(page).getByText('Penilaian Pembeli')).toBeVisible()
    await expect(main(page).getByTestId('review-edit-closed')).toContainText('Penilaian tidak bisa diubah lagi')
    await expect(main(page).getByRole('button', { name: 'Edit Penilaian' })).toHaveCount(0)
    await expect(main(page).getByRole('button', { name: 'Kirim Penilaian' })).toHaveCount(0)
  })

  test('masih dalam batas ubah penilaian: form ubah tampil tanpa keterangan batas', async ({ page, mockApi }) => {
    const tx = makeTx('TX-1', 'PAY-1', { status: 'COMPLETE', done_at: hoursAgo(30) })
    mockBuyerDetail(mockApi, () => tx, () => [makeReview({ editable_until: new Date(Date.now() + 24 * 3600_000).toISOString() })])

    await gotoHydrated(page, '/transaction/TX-1')
    await expect(main(page).getByRole('button', { name: 'Edit Penilaian' })).toBeVisible()
    await expect(main(page).getByTestId('review-edit-closed')).toHaveCount(0)
  })

  test('UNPAID tanpa expired_at: countdown created_at + 24 jam & tombol bayar tampil', async ({ page, mockApi }) => {
    mockBuyerDetail(mockApi, () => makeTx('TX-1', 'PAY-1', { status: 'UNPAID', created_at: hoursAgo(1), expired_at: null }))

    await gotoHydrated(page, '/transaction/TX-1')
    await expect(main(page).getByText('Batas Waktu Pembayaran')).toBeVisible({ timeout: 5000 })
    await expect(main(page).getByRole('link', { name: 'Lakukan Pembayaran' }).last()).toBeVisible({ timeout: 3000 })
  })

  test('UNPAID dengan expired_at: countdown & tombol bayar ke halaman payment', async ({ page, mockApi }) => {
    mockBuyerDetail(mockApi, () => makeTx('TX-1', 'PAY-1', {
      status: 'UNPAID', created_at: hoursAgo(1), expired_at: new Date(Date.now() + 2 * 3600_000).toISOString(),
    }))

    await gotoHydrated(page, '/transaction/TX-1')
    await expect(main(page).getByText('Batas Waktu Pembayaran')).toBeVisible()
    await expect(main(page).getByText(/^0[12]:\d{2}:\d{2}$/)).toBeVisible()
    await expect(main(page).getByRole('link', { name: 'Lakukan Pembayaran' })).toHaveAttribute('href', '/payment/PAY-1')
  })

  test('UNPAID: kotak pesan diganti keterangan diskusi dibuka setelah pembayaran (F-104)', async ({ page, mockApi }) => {
    mockBuyerDetail(mockApi, () => makeTx('TX-1', 'PAY-1', { status: 'UNPAID', created_at: hoursAgo(1) }))

    await gotoHydrated(page, '/transaction/TX-1')
    await expect(main(page).getByText('Diskusi pesanan dibuka setelah pembayaran diterima.')).toBeVisible()
    await expect(main(page).getByPlaceholder('Tulis pesan disini...')).toHaveCount(0)
    await expect(main(page).getByRole('button', { name: 'Kirim Pesan' })).toHaveCount(0)
  })

  // BE: 403 untuk pesanan orang lain, 400 "Tx not found" untuk ID yang tidak ada; keduanya tampil sama
  for (const [status, message] of [[403, 'Anda bukan pembeli atau penjual pesanan ini'], [400, 'Tx not found']] as const) {
    test(`pesanan orang lain / tidak ada (${status}): halaman error tanpa kerangka detail (F-111)`, async ({ page, mockApi }) => {
      mockApi
        .asRole('BUYER')
        .on('GET', '/tx/get/TX-LAIN', fail(status, message))
        .on('GET', '/order/discussion/transaction/TX-LAIN', fail(403, message))
        .on('GET', '/order/file/transaction/TX-LAIN', fail(403, message))
        .on('GET', '/review/transaction/TX-LAIN', fail(403, message))
        .on('GET', '/guarantee/transaction/TX-LAIN', fail(403, message))

      await gotoHydrated(page, '/transaction/TX-LAIN')
      await expect(page.getByRole('heading', { name: 'Anda tidak dapat mengakses halaman ini' })).toBeVisible()
      await expect(page.getByText('403', { exact: true })).toBeVisible()
      await expect(page.getByPlaceholder('Tulis pesan disini...')).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Kirim Pesan' })).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Chat Penjual' })).toHaveCount(0)
    })
  }
})

test.describe('Diskusi pesanan yang sudah lewat masa simpan', () => {
  test('keterangan dihapus menggantikan "Belum ada diskusi" (EP08-07)', async ({ page, mockApi }) => {
    let tx = makeTx('TX-1', 'PAY-1', { status: 'COMPLETE', done_at: hoursAgo(20000), discussion_purged_at: '2026-11-18T03:10:00' })
    mockBuyerDetail(mockApi, () => tx)

    await gotoHydrated(page, '/transaction/TX-1')
    await expect(page.getByTestId('discussion-purged')).toContainText('sudah dihapus sesuai masa simpan data')
    await expect(page.getByTestId('discussion-purged')).toContainText('18 Nov 2026')
    await expect(main(page).getByText('Belum ada diskusi antara pembeli dan penjual')).toHaveCount(0)

    tx = { ...tx, discussion_purged_at: null }
    await gotoHydrated(page, '/transaction/TX-1')
    await expect(main(page).getByText('Belum ada diskusi antara pembeli dan penjual')).toBeVisible()
    await expect(page.getByTestId('discussion-purged')).toHaveCount(0)
  })
})

test.describe('Diskusi pesanan (buyer)', () => {
  const fields = (raw: string) =>
    Object.fromEntries([...raw.matchAll(/name="([^"]+)"\r\n\r\n([^\r]*)/g)].map((m) => [m[1], m[2]]))
  const msg = (id: number, role: string, message: string, over: Record<string, unknown> = {}) => ({
    id, transaction_id: 'TX-1', username: `${role.toLowerCase()}_test`, sender_role: role,
    message, discussion_type: 'MESSAGE', file: null, created_at: hoursAgo(2), ...over,
  })
  const pageOf = (all: unknown[], pageNo: number, size: number) => ({
    page: pageNo, size, total_elements: all.length, total_pages: Math.max(1, Math.ceil(all.length / size)),
    last: (pageNo + 1) * size >= all.length, content: all.slice(pageNo * size, pageNo * size + size),
  })

  /** Diskusi BE palsu: urut lama → baru (ASC), dipotong per halaman */
  function mockDiscussion(mockApi: MockApi, discussions: unknown[]) {
    mockBuyerDetail(mockApi, () => deliveredTx('TX-1'))
    mockApi.on('GET', '/order/discussion/transaction/TX-1', (_r, url) =>
      ok(pageOf(discussions, Number(url.searchParams.get('page') ?? 0), Number(url.searchParams.get('size') ?? 20))))
  }

  test('pesan seller (kiriman), buyer, admin tampil; kirim pesan + file mengirim field BE dan muncul di daftar', async ({ page, mockApi }) => {
    const discussions: unknown[] = [
      msg(1, 'SELLER', 'user: akun1', { discussion_type: 'ORDER_DELIVERY' }),
      msg(2, 'BUYER', 'Sudah saya cek'),
      msg(3, 'ADMIN', 'Admin memantau'),
    ]
    mockDiscussion(mockApi, discussions)
    let sent: Record<string, string> = {}
    let hasFile = false
    mockApi.on('POST', '/order/discussion/create', (route) => {
      const raw = route.request().postDataBuffer()?.toString('latin1') ?? ''
      sent = fields(raw)
      hasFile = raw.includes('name="file"; filename="bukti.png"')
      discussions.push(msg(4, 'BUYER', sent.message!))
      return ok(null)
    })

    await gotoHydrated(page, '/transaction/TX-1')
    const m = main(page)
    await expect(m.getByText('Penjual Mengirim Pesanan')).toBeVisible()
    await expect(m.getByText('Sudah saya cek')).toBeVisible()
    await expect(m.getByText('Admin memantau')).toBeVisible()

    await m.getByPlaceholder('Tulis pesan disini...').fill('Akunnya tidak bisa login')
    await m.locator('input[type="file"]').last().setInputFiles({ name: 'bukti.png', mimeType: 'image/png', buffer: Buffer.from('png') })
    await m.getByRole('button', { name: 'Kirim Pesan' }).click()

    await expect(page.getByText('Pesan terkirim').first()).toBeVisible()
    expect(sent).toMatchObject({ transactionId: 'TX-1', message: 'Akunnya tidak bisa login', discussionType: 'MESSAGE' })
    expect(hasFile).toBe(true)
    await expect(m.getByText('Akunnya tidak bisa login')).toBeVisible()
    await expect(m.getByPlaceholder('Tulis pesan disini...')).toHaveValue('')
  })

  test('pesan kosong tidak dikirim; tolakan BE ditampilkan', async ({ page, mockApi }) => {
    mockDiscussion(mockApi, [])
    let calls = 0
    mockApi.on('POST', '/order/discussion/create', () => { calls++; return fail(403, 'Transaksi ini sudah selesai') })

    await gotoHydrated(page, '/transaction/TX-1')
    const m = main(page)
    await m.getByPlaceholder('Tulis pesan disini...').fill('   ')
    await m.getByRole('button', { name: 'Kirim Pesan' }).click()
    await expect(page.getByText('Pesan tidak boleh kosong').first()).toBeVisible()
    expect(calls).toBe(0)

    await m.getByPlaceholder('Tulis pesan disini...').fill('Halo')
    await m.getByRole('button', { name: 'Kirim Pesan' }).click()
    await expect(page.getByText('Transaksi ini sudah selesai').first()).toBeVisible()
    expect(calls).toBe(1)
    await expect(m.getByPlaceholder('Tulis pesan disini...')).toHaveValue('Halo')
  })

  test('lebih dari satu halaman: pesan yang baru dikirim terlihat (pindah ke halaman terakhir) (F-65)', async ({ page, mockApi }) => {
    const discussions: unknown[] = Array.from({ length: 20 }, (_, i) => msg(i + 1, i % 2 ? 'BUYER' : 'SELLER', `Pesan lama ${i + 1}`))
    mockDiscussion(mockApi, discussions)
    mockApi.on('POST', '/order/discussion/create', (route) => {
      discussions.push(msg(21, 'BUYER', fields(route.request().postDataBuffer()?.toString('latin1') ?? '').message!))
      return ok(null)
    })

    await gotoHydrated(page, '/transaction/TX-1')
    const m = main(page)
    await expect(m.getByText('Pesan lama 1', { exact: true })).toBeVisible()
    await m.getByPlaceholder('Tulis pesan disini...').fill('Pesan paling baru')
    await m.getByRole('button', { name: 'Kirim Pesan' }).click()

    await expect(page.getByText('Pesan terkirim').first()).toBeVisible()
    await expect(m.getByText('Pesan paling baru')).toBeVisible()
  })

  test('gagal memuat diskusi: pesan error, bukan "Belum ada diskusi" (F-64)', async ({ page, mockApi }) => {
    mockBuyerDetail(mockApi, () => deliveredTx('TX-1'))
    mockApi.on('GET', '/order/discussion/transaction/TX-1', fail(500, 'Internal server error'))

    await gotoHydrated(page, '/transaction/TX-1')
    await expect(main(page).getByText('#TX-1').first()).toBeVisible()
    await expect(main(page).getByText('Gagal memuat diskusi')).toBeVisible()
    await expect(main(page).getByText('Belum ada diskusi antara pembeli dan penjual')).toHaveCount(0)
  })
})
