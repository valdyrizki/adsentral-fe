import { test, expect, ok, fail, emptyPage, gotoHydrated, makeUser, type MockApi } from './support/fixtures'
import type { Page } from '@playwright/test'

const page1 = <T>(content: T[]) => ({ ...emptyPage(), content, total_elements: content.length, total_pages: 1 })
const daysFromNow = (d: number) => new Date(Date.now() + d * 86400_000).toISOString()

const setting = (key: string, value: string) => ({
  id: key, key, value, description: key, group: 'KONTAK', is_public: true,
  created_at: '2026-01-01T00:00:00', updated_at: '2026-01-01T00:00:00',
})

const makeRule = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  name: 'Keterlambatan Pengiriman',
  description: 'Seller mengirim melewati estimasi',
  target_role: 'SELLER',
  points: 10,
  expired_days: 30,
  trigger_type: 'MANUAL',
  is_active: true,
  created_at: '2026-01-01T00:00:00',
  ...overrides,
})
type Rule = ReturnType<typeof makeRule>

const SELLER = makeUser('SELLER', { id: 7 })

const makePenaltyUser = (overrides: Record<string, unknown> = {}) => ({
  id: 'PU-7',
  active_points: 10,
  active_point_merchant: 10,
  suspend_status: 'NONE',
  suspend_until: null,
  created_at: '2026-01-01T00:00:00',
  updated_at: '2026-01-01T00:00:00',
  user: SELLER,
  verified_seller: true,
  ...overrides,
})

const makePenalty = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  user_id: 7,
  user_email: SELLER.email,
  rule_id: 'SELLER_LATE',
  rule_name: 'Keterlambatan Pengiriman',
  points: 10,
  transaction_id: null,
  given_by_email: 'admin@test.local',
  notes: null,
  is_expired: false,
  expired_at: daysFromNow(30),
  cancelled_at: null,
  created_at: '2026-10-01T10:00:00',
  ...overrides,
})

const main = (page: Page) => page.getByRole('main')

/** Ambil nilai JSON dari body request */
const jsonBody = (route: { request(): { postDataJSON(): unknown } }) => route.request().postDataJSON()

// ───────────────────────── Penalty rule ─────────────────────────

function mockRules(mockApi: MockApi, getRules: () => Rule[]) {
  let fetches = 0
  mockApi.asRole('ADMIN').on('GET', '/admin/penalty/rules', () => (fetches++, ok(page1(getRules()))))
  return { fetches: () => fetches }
}

const ruleRow = (page: Page, id: string) => main(page).locator('div.divide-y > div.py-4').filter({ hasText: id })

test.describe('Penalty rule (admin)', () => {
  test('daftar rule: role, trigger, status, poin & masa berlaku', async ({ page, mockApi }) => {
    mockRules(mockApi, () => [
      makeRule('SELLER_LATE'),
      makeRule('BUYER_SPAM', { name: 'Spam Chat', target_role: 'BUYER', trigger_type: 'AUTO', is_active: false, points: 5, expired_days: 7 }),
    ])

    await gotoHydrated(page, '/admin/penalty-rule')
    const seller = ruleRow(page, 'SELLER_LATE')
    for (const text of ['Seller', 'Manual', 'Aktif', '10 poin', 'Berlaku 30 hari']) {
      await expect(seller.getByText(text, { exact: true })).toBeVisible()
    }
    await expect(seller.getByRole('button', { name: 'Nonaktifkan', exact: true })).toBeVisible()

    const buyer = ruleRow(page, 'BUYER_SPAM')
    for (const text of ['Buyer', 'Otomatis', 'Nonaktif', '5 poin', 'Berlaku 7 hari']) {
      await expect(buyer.getByText(text, { exact: true })).toBeVisible()
    }
    await expect(buyer.getByRole('button', { name: 'Aktifkan', exact: true })).toBeVisible()
  })

  test('tambah rule: validasi & body request', async ({ page, mockApi }) => {
    let rules: Rule[] = []
    mockRules(mockApi, () => rules)
    let body: any = null
    mockApi.on('POST', '/admin/penalty/rules', (route) => {
      body = jsonBody(route)
      rules = [makeRule(body.id, body)]
      return ok(rules[0])
    })

    await gotoHydrated(page, '/admin/penalty-rule')
    await expect(main(page).getByText('Tidak ada penalty rule.')).toBeVisible()
    await main(page).getByRole('button', { name: 'Tambah Rule' }).click()
    const dialog = page.getByRole('dialog', { name: 'Tambah Penalty Rule' })

    await dialog.getByRole('button', { name: 'Simpan Rule' }).click()
    for (const msg of ['Rule ID wajib diisi', 'Nama rule wajib diisi', 'Target role wajib dipilih', 'Trigger type wajib dipilih', 'Poin minimal 1', 'Masa berlaku minimal 1 hari']) {
      await expect(dialog.getByText(msg)).toBeVisible()
    }
    expect(body).toBeNull()

    await dialog.getByPlaceholder('cth: SELLER_LATE_DELIVERY').fill('SELLER_LATE')
    await dialog.getByPlaceholder('cth: Keterlambatan Pengiriman Seller').fill('Keterlambatan Pengiriman')
    await dialog.getByRole('button', { name: 'Seller' }).click()
    await dialog.getByRole('button', { name: /Manual/ }).click()
    await dialog.getByPlaceholder('Jumlah poin').fill('10')
    await dialog.getByPlaceholder('Jumlah hari').fill('30')
    await dialog.getByRole('button', { name: 'Simpan Rule' }).click()

    await expect(page.getByText('Penalty rule berhasil dibuat').first()).toBeVisible()
    expect(body).toEqual({
      id: 'SELLER_LATE', name: 'Keterlambatan Pengiriman', description: '', target_role: 'SELLER',
      points: 10, expired_days: 30, trigger_type: 'MANUAL', is_active: true,
    })
    await expect(dialog).toHaveCount(0)
    await expect(ruleRow(page, 'SELLER_LATE')).toBeVisible()
  })

  test('Rule ID yang diketik dinormalisasi ke huruf kapital + underscore (F-29)', async ({ page, mockApi }) => {
    mockRules(mockApi, () => [])

    await gotoHydrated(page, '/admin/penalty-rule')
    await main(page).getByRole('button', { name: 'Tambah Rule' }).click()
    const input = page.getByRole('dialog', { name: 'Tambah Penalty Rule' }).getByPlaceholder('cth: SELLER_LATE_DELIVERY')
    await input.pressSequentially('seller late', { delay: 30 })
    await expect(input).toHaveValue('SELLER_LATE', { timeout: 2000 })
  })

  test('tambah rule dengan ID duplikat (409) menampilkan pesan BE (F-20)', async ({ page, mockApi }) => {
    mockRules(mockApi, () => [])
    mockApi.on('POST', '/admin/penalty/rules', fail(409, 'Rule ID sudah dipakai'))

    await gotoHydrated(page, '/admin/penalty-rule')
    await main(page).getByRole('button', { name: 'Tambah Rule' }).click()
    const dialog = page.getByRole('dialog', { name: 'Tambah Penalty Rule' })
    await dialog.getByPlaceholder('cth: SELLER_LATE_DELIVERY').fill('SELLER_LATE')
    await dialog.getByPlaceholder('cth: Keterlambatan Pengiriman Seller').fill('Keterlambatan')
    await dialog.getByRole('button', { name: 'Seller' }).click()
    await dialog.getByRole('button', { name: /Manual/ }).click()
    await dialog.getByPlaceholder('Jumlah poin').fill('10')
    await dialog.getByPlaceholder('Jumlah hari').fill('30')
    await dialog.getByRole('button', { name: 'Simpan Rule' }).click()

    await expect(page.getByText('Gagal membuat rule').first()).toBeVisible()
    await expect(page.getByText('Rule ID sudah dipakai').first()).toBeVisible({ timeout: 2000 })
  })

  test('edit rule: form terisi data rule & body request', async ({ page, mockApi }) => {
    let rules = [makeRule('SELLER_LATE')]
    mockRules(mockApi, () => rules)
    let body: any = null
    mockApi.on('PATCH', '/admin/penalty/rules/SELLER_LATE', (route) => {
      body = jsonBody(route)
      rules = [{ ...rules[0]!, ...body }]
      return ok(rules[0])
    })

    await gotoHydrated(page, '/admin/penalty-rule')
    await ruleRow(page, 'SELLER_LATE').getByRole('button', { name: 'Edit' }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit Penalty Rule' })
    await expect(dialog.getByRole('textbox', { name: /Deskripsi/ }).or(dialog.locator('textarea'))).toHaveValue('Seller mengirim melewati estimasi')
    await expect(dialog.getByPlaceholder('Jumlah poin')).toHaveValue('10')
    await expect(dialog.getByPlaceholder('Jumlah hari')).toHaveValue('30')

    await dialog.getByPlaceholder('Jumlah poin').fill('15')
    await dialog.getByRole('button', { name: 'Simpan Perubahan' }).click()

    await expect(page.getByText('Penalty rule berhasil diupdate').first()).toBeVisible()
    expect(body).toEqual({ description: 'Seller mengirim melewati estimasi', points: 15, expired_days: 30, is_active: true })
    await expect(ruleRow(page, 'SELLER_LATE').getByText('15 poin')).toBeVisible()
  })

  test('edit dibatalkan lalu dibuka lagi: form kembali ke data rule (F-29)', async ({ page, mockApi }) => {
    mockRules(mockApi, () => [makeRule('SELLER_LATE')])

    await gotoHydrated(page, '/admin/penalty-rule')
    await ruleRow(page, 'SELLER_LATE').getByRole('button', { name: 'Edit' }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit Penalty Rule' })
    await dialog.getByPlaceholder('Jumlah poin').fill('99')
    await dialog.getByRole('button', { name: 'Batal' }).click()
    await expect(dialog).toHaveCount(0)

    await ruleRow(page, 'SELLER_LATE').getByRole('button', { name: 'Edit' }).click()
    await expect(dialog.getByPlaceholder('Jumlah poin')).toHaveValue('10', { timeout: 2000 })
  })

  test('nonaktifkan rule lewat dialog konfirmasi', async ({ page, mockApi }) => {
    let rules = [makeRule('SELLER_LATE')]
    mockRules(mockApi, () => rules)
    let calls = 0
    mockApi.on('PATCH', '/admin/penalty/rules/SELLER_LATE/toggle', () => {
      calls++
      rules = [{ ...rules[0]!, is_active: false }]
      return ok(rules[0])
    })

    await gotoHydrated(page, '/admin/penalty-rule')
    await ruleRow(page, 'SELLER_LATE').getByRole('button', { name: 'Nonaktifkan', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Nonaktifkan Rule?' })
    await dialog.getByRole('button', { name: 'Batal' }).click()
    expect(calls).toBe(0)

    await ruleRow(page, 'SELLER_LATE').getByRole('button', { name: 'Nonaktifkan', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Ya, Nonaktifkan' }).click()

    await expect(page.getByText('Rule dinonaktifkan').first()).toBeVisible()
    expect(calls).toBe(1)
    await expect(ruleRow(page, 'SELLER_LATE').getByRole('button', { name: 'Aktifkan', exact: true })).toBeVisible()
    await expect(ruleRow(page, 'SELLER_LATE').getByText('Nonaktif', { exact: true })).toBeVisible()
  })
})

// ───────────────────────── Manage penalty ─────────────────────────

function mockManagePenalty(mockApi: MockApi, opts: { getUsers: () => unknown[]; getDetail?: () => unknown[]; rules?: Rule[] }) {
  const queries: URLSearchParams[] = []
  let detailFetches = 0
  mockApi
    .asRole('ADMIN')
    .on('GET', '/admin/penalty/stat', (_r, url) => {
      queries.push(url.searchParams)
      return ok(page1(opts.getUsers()))
    })
    .on('GET', '/admin/penalty/rules', ok(page1(opts.rules ?? [
      makeRule('SELLER_LATE'),
      makeRule('SELLER_OLD', { name: 'Rule Lama', is_active: false }),
    ])))
    .on('GET', '/admin/penalty/user/7', () => (detailFetches++, ok(page1(opts.getDetail?.() ?? []))))
  return { queries, detailFetches: () => detailFetches }
}

const userRow = (page: Page) => main(page).locator('div.divide-y > button').filter({ hasText: SELLER.email })

test.describe('Manage penalty (admin)', () => {
  test('daftar user: status suspend & poin aktif', async ({ page, mockApi }) => {
    mockManagePenalty(mockApi, {
      getUsers: () => [makePenaltyUser({ suspend_status: 'SUSPENDED', suspend_until: '2026-12-01T00:00:00', active_points: 40 })],
    })

    await gotoHydrated(page, '/admin/penalty')
    const row = userRow(page)
    await expect(row.getByText('Suspend Sementara')).toBeVisible()
    await expect(row.getByText('s/d 01 Des 2026')).toBeVisible()
    await expect(row.getByText('40', { exact: true })).toBeVisible()
  })

  test('filter "Semua" tidak mengirim status=ALL ke BE (F-30)', async ({ page, mockApi }) => {
    const { queries } = mockManagePenalty(mockApi, { getUsers: () => [makePenaltyUser()] })

    await gotoHydrated(page, '/admin/penalty')
    await expect(userRow(page)).toBeVisible()
    expect(queries.at(-1)?.get('status')).toBeNull()
  })

  test('status WARNING tampil "Peringatan", bukan "Normal" (F-30)', async ({ page, mockApi }) => {
    mockManagePenalty(mockApi, { getUsers: () => [makePenaltyUser({ suspend_status: 'WARNING' })] })

    await gotoHydrated(page, '/admin/penalty')
    await expect(userRow(page).getByText('Peringatan')).toBeVisible({ timeout: 3000 })
  })

  test('status PERMANENT_SUSPENDED dari BE tampil "Suspend Permanen" dan dihitung di kartu (F-77)', async ({ page, mockApi }) => {
    mockManagePenalty(mockApi, {
      getUsers: () => [
        makePenaltyUser({ suspend_status: 'PERMANENT_SUSPENDED', active_points: 12 }),
        makePenaltyUser({ id: 'PU-8', user: makeUser('BUYER', { id: 8 }), suspend_status: 'WARNING', active_points: 5 }),
      ],
    })

    await gotoHydrated(page, '/admin/penalty')
    await expect(userRow(page).getByText('Suspend Permanen')).toBeVisible()
    const card = (label: string) => main(page).locator('div.grid > div').filter({ has: page.getByText(label, { exact: true }) })
    // WARNING bukan suspend: kartu "Disuspend" hanya menghitung SUSPENDED/PERMANENT_SUSPENDED
    await expect(card('Disuspend (halaman ini)').getByText('1', { exact: true })).toBeVisible()
    await expect(card('Suspend Permanen (halaman ini)').getByText('1', { exact: true })).toBeVisible()
  })

  test('label peran admin dan super admin bukan "Buyer" (F-117)', async ({ page, mockApi }) => {
    mockManagePenalty(mockApi, {
      getUsers: () => (['BUYER', 'SELLER', 'ADMIN', 'SUPER_ADMIN'] as const).map((role, i) =>
        makePenaltyUser({ id: `PU-${i}`, user: makeUser(role, { id: 20 + i, email: `${role}@tes.id` }) })),
    })

    await gotoHydrated(page, '/admin/penalty')
    for (const [role, label] of [['BUYER', 'Buyer'], ['SELLER', 'Seller'], ['ADMIN', 'Admin'], ['SUPER_ADMIN', 'Super Admin']]) {
      const row = main(page).locator('div.divide-y > button').filter({ hasText: new RegExp(`(^|[^_])${role}@tes\\.id`) })
      await expect(row.getByText(label!, { exact: true })).toBeVisible()
    }
  })

  test('filter suspend mengirim nilai enum BE (F-77)', async ({ page, mockApi }) => {
    const { queries } = mockManagePenalty(mockApi, { getUsers: () => [makePenaltyUser()] })

    await gotoHydrated(page, '/admin/penalty')
    await expect(userRow(page)).toBeVisible()
    for (const [label, value] of [['Suspended Sementara', 'SUSPENDED'], ['Suspended Permanen', 'PERMANENT_SUSPENDED']]) {
      await main(page).getByRole('combobox').first().click()
      await page.getByRole('option', { name: label }).click()
      await expect.poll(() => queries.at(-1)?.get('status')).toBe(value)
    }
  })

  test('lepas suspend: tombol hanya untuk user yang sedang disuspend', async ({ page, mockApi }) => {
    let users = [makePenaltyUser({ suspend_status: 'WARNING', active_points: 6 })]
    mockManagePenalty(mockApi, { getUsers: () => users })

    await gotoHydrated(page, '/admin/penalty')
    await userRow(page).click()
    const slideover = page.getByRole('dialog', { name: 'Tes SELLER' })
    await expect(slideover.getByText('Peringatan')).toBeVisible()
    await expect(slideover.getByRole('button', { name: 'Lepas Suspend' })).toHaveCount(0)
    await page.keyboard.press('Escape')

    // suspend sementara yang masanya sudah lewat tidak lagi dianggap suspend oleh BE (PenaltyService.isSuspended)
    users = [makePenaltyUser({ suspend_status: 'SUSPENDED', suspend_until: daysFromNow(-1), active_points: 8 })]
    await main(page).getByRole('button', { name: 'Refresh' }).click()
    await userRow(page).click()
    await expect(slideover.getByText('Suspend Sementara')).toBeVisible()
    await expect(slideover.getByRole('button', { name: 'Lepas Suspend' })).toHaveCount(0)
  })

  test('lepas suspend: alasan wajib, body tanpa poin membatalkan semua penalty, daftar dimuat ulang', async ({ page, mockApi }) => {
    let users = [makePenaltyUser({ suspend_status: 'SUSPENDED', suspend_until: daysFromNow(5), active_points: 8 })]
    const { queries } = mockManagePenalty(mockApi, { getUsers: () => users })
    const bodies: unknown[] = []
    mockApi.on('POST', '/admin/penalty/unlock/7', (route) => {
      bodies.push(jsonBody(route))
      users = [makePenaltyUser({ suspend_status: 'NONE', suspend_until: null, active_points: 0 })]
      return ok(null, 'User berhasil di-unlock')
    })

    await gotoHydrated(page, '/admin/penalty')
    await userRow(page).click()
    await page.getByRole('dialog', { name: 'Tes SELLER' }).getByRole('button', { name: 'Lepas Suspend' }).click()

    const modal = page.getByRole('dialog', { name: 'Lepas Suspend' })
    const submit = modal.getByRole('button', { name: 'Lepas Suspend' })
    await modal.getByTestId('unlock-notes').fill('abc ')
    await expect(submit).toBeDisabled()
    await modal.getByTestId('unlock-notes').fill('  Banding diterima pemilik  ')
    const listBefore = queries.length
    await submit.click()

    await expect(page.getByText('Suspend dilepas').first()).toBeVisible()
    expect(bodies).toEqual([{ notes: 'Banding diterima pemilik' }])
    await expect(modal).toHaveCount(0)
    await expect.poll(() => queries.length).toBeGreaterThan(listBefore)
    await expect(userRow(page).getByText('Normal')).toBeVisible()
  })

  test('lepas suspend: atur poin 0-7 dikirim sebagai points; di luar rentang ditolak', async ({ page, mockApi }) => {
    mockManagePenalty(mockApi, { getUsers: () => [makePenaltyUser({ suspend_status: 'PERMANENT_SUSPENDED', active_points: 12 })] })
    const bodies: unknown[] = []
    mockApi.on('POST', '/admin/penalty/unlock/7', (route) => (bodies.push(jsonBody(route)), ok(null)))

    await gotoHydrated(page, '/admin/penalty')
    await userRow(page).click()
    await page.getByRole('dialog', { name: 'Tes SELLER' }).getByRole('button', { name: 'Lepas Suspend' }).click()
    const modal = page.getByRole('dialog', { name: 'Lepas Suspend' })
    await modal.getByTestId('unlock-notes').fill('Poin disesuaikan setelah banding')
    await modal.getByText('Atur poin aktif menjadi').click()
    const points = modal.getByTestId('unlock-points')
    await points.fill('8')
    await expect(modal.getByRole('button', { name: 'Lepas Suspend' })).toBeDisabled()
    await points.fill('3')
    await modal.getByRole('button', { name: 'Lepas Suspend' }).click()

    await expect(page.getByText('Suspend dilepas').first()).toBeVisible()
    expect(bodies).toEqual([{ notes: 'Poin disesuaikan setelah banding', points: 3 }])
  })

  test('lepas suspend: error BE tampil di modal, klik ganda hanya satu request', async ({ page, mockApi }) => {
    mockManagePenalty(mockApi, { getUsers: () => [makePenaltyUser({ suspend_status: 'SUSPENDED', suspend_until: daysFromNow(5), active_points: 8 })] })
    let calls = 0
    mockApi.on('POST', '/admin/penalty/unlock/7', async () => {
      calls++
      await new Promise((r) => setTimeout(r, 300))
      return fail(400, 'User tidak sedang disuspend')
    })

    await gotoHydrated(page, '/admin/penalty')
    await userRow(page).click()
    await page.getByRole('dialog', { name: 'Tes SELLER' }).getByRole('button', { name: 'Lepas Suspend' }).click()
    const modal = page.getByRole('dialog', { name: 'Lepas Suspend' })
    await modal.getByTestId('unlock-notes').fill('Banding diterima')
    await modal.getByRole('button', { name: 'Lepas Suspend' }).dblclick()

    await expect(modal.getByText('User tidak sedang disuspend')).toBeVisible()
    expect(calls).toBe(1)
  })

  test('kenakan penalty: validasi, cari user, rule aktif saja & body request', async ({ page, mockApi }) => {
    let users: unknown[] = []
    const { queries } = mockManagePenalty(mockApi, { getUsers: () => users })
    const searches: string[] = []
    mockApi.on('GET', '/admin/users', (_r, url) => {
      searches.push(url.searchParams.get('keyword') ?? '')
      return ok(page1([SELLER]))
    })
    let body: unknown = null
    mockApi.on('POST', '/admin/penalty', (route) => {
      body = jsonBody(route)
      users = [makePenaltyUser()]
      return ok(makePenalty('P-1'))
    })

    await gotoHydrated(page, '/admin/penalty')
    await expect(main(page).getByText('Tidak ada user dengan riwayat penalty.')).toBeVisible()
    await main(page).getByRole('button', { name: 'Kenakan Penalty' }).click()
    const dialog = page.getByRole('dialog', { name: 'Kenakan Penalty' })

    await dialog.getByRole('button', { name: 'Kenakan Penalty' }).click()
    await expect(dialog.getByText('User harus dipilih')).toBeVisible()
    await expect(dialog.getByText('Penalty rule harus dipilih')).toBeVisible()
    expect(body).toBeNull()

    // Hanya rule aktif yang bisa dipilih
    await expect(dialog.getByText('SELLER_LATE')).toBeVisible()
    await expect(dialog.getByText('SELLER_OLD')).toHaveCount(0)

    await dialog.getByPlaceholder('Ketik username atau email...').fill('seller')
    await page.getByRole('option', { name: /Tes SELLER/ }).click()
    expect(searches).toContain('seller')

    await dialog.getByRole('button', { name: /Keterlambatan Pengiriman/ }).click()
    await expect(dialog.getByRole('spinbutton')).toHaveValue('30')
    await dialog.getByPlaceholder('Alasan / catatan pengenaan penalty (opsional)').fill('Telat kirim 3x')
    const fetchesBefore = queries.length
    await dialog.getByRole('button', { name: 'Kenakan Penalty' }).click()

    await expect(page.getByText('Tes SELLER telah dikenakan penalty.').first()).toBeVisible()
    expect(body).toEqual({ user_id: 7, rule_id: 'SELLER_LATE', expired_days: 30, notes: 'Telat kirim 3x' })
    await expect(dialog).toHaveCount(0)
    await expect(userRow(page)).toBeVisible()
    expect(queries.length).toBeGreaterThan(fetchesBefore)
  })

  test('detail user: batalkan penalty aktif lewat konfirmasi & riwayat dimuat ulang', async ({ page, mockApi }) => {
    let penalties = [
      makePenalty('P-1', { notes: 'Telat kirim 3x' }),
      makePenalty('P-0', { is_expired: true, rule_name: 'Spam Chat' }),
      makePenalty('P-C', { is_expired: true, rule_name: 'Tolak Pesanan', cancelled_at: '2026-11-30T10:00:00' }),
    ]
    const { queries, detailFetches } = mockManagePenalty(mockApi, {
      getUsers: () => [makePenaltyUser({ active_points: penalties.filter((p) => !p.is_expired).length * 10 })],
      getDetail: () => penalties,
    })
    let cancelled: string | null = null
    mockApi.on('DELETE', '/admin/penalty/P-1', () => {
      cancelled = 'P-1'
      penalties = penalties.filter((p) => p.id !== 'P-1')
      return ok(null)
    })

    await gotoHydrated(page, '/admin/penalty')
    await userRow(page).click()
    const slideover = page.getByRole('dialog', { name: 'Tes SELLER' })
    const active = slideover.locator('div.border').filter({ hasText: 'Telat kirim 3x' })
    await expect(active.getByText('Aktif', { exact: true })).toBeVisible()
    await expect(active.getByText('Oleh: admin@test.local')).toBeVisible()
    // Penalty kedaluwarsa tidak bisa dibatalkan
    const expired = slideover.locator('div.border').filter({ hasText: 'Spam Chat' })
    await expect(expired.getByText('Kedaluwarsa')).toBeVisible()
    await expect(expired.getByRole('button', { name: 'Batalkan' })).toHaveCount(0)
    // Dibatalkan admin dibedakan dari kedaluwarsa (observasi UAT S4)
    const cancelledRow = slideover.locator('div.border').filter({ hasText: 'Tolak Pesanan' })
    await expect(cancelledRow.getByText('Dibatalkan admin', { exact: true })).toBeVisible()
    await expect(cancelledRow.getByText('Kedaluwarsa')).toHaveCount(0)
    await expect(cancelledRow.getByRole('button', { name: 'Batalkan' })).toHaveCount(0)

    const listBefore = queries.length
    const detailBefore = detailFetches()
    await active.getByRole('button', { name: 'Batalkan' }).click()
    await page.getByRole('dialog', { name: 'Batalkan Penalty?' }).getByRole('button', { name: 'Ya, Batalkan' }).click()

    await expect(page.getByText('Penalty dibatalkan').first()).toBeVisible()
    expect(cancelled).toBe('P-1')
    await expect(slideover.getByText('Telat kirim 3x')).toHaveCount(0)
    expect(detailFetches()).toBeGreaterThan(detailBefore)
    expect(queries.length).toBeGreaterThan(listBefore)
  })

  test('detail user: poin aktif di header ikut berubah setelah penalty dibatalkan (F-31)', async ({ page, mockApi }) => {
    let penalties = [makePenalty('P-1')]
    mockManagePenalty(mockApi, {
      getUsers: () => [makePenaltyUser({ active_points: penalties.length * 10 })],
      getDetail: () => penalties,
    })
    mockApi.on('DELETE', '/admin/penalty/P-1', () => ((penalties = []), ok(null)))

    await gotoHydrated(page, '/admin/penalty')
    await userRow(page).click()
    const slideover = page.getByRole('dialog', { name: 'Tes SELLER' })
    await expect(slideover.getByText('10', { exact: true })).toBeVisible()
    await slideover.getByRole('button', { name: 'Batalkan' }).click()
    await page.getByRole('dialog', { name: 'Batalkan Penalty?' }).getByRole('button', { name: 'Ya, Batalkan' }).click()
    await expect(slideover.getByText('Tidak ada riwayat penalty.')).toBeVisible()

    await expect(slideover.getByText('0', { exact: true })).toBeVisible({ timeout: 2000 })
  })

  test('detail user gagal dimuat: pesan BE tampil, bukan "Tidak ada riwayat penalty" (F-31)', async ({ page, mockApi }) => {
    mockManagePenalty(mockApi, { getUsers: () => [makePenaltyUser()] })
    mockApi.on('GET', '/admin/penalty/user/7', fail(500, 'Gagal membaca penalty'))

    await gotoHydrated(page, '/admin/penalty')
    await userRow(page).click()
    const slideover = page.getByRole('dialog', { name: 'Tes SELLER' })
    await expect(slideover.getByText('Gagal membaca penalty')).toBeVisible()
    await expect(slideover.getByText('Tidak ada riwayat penalty.')).toHaveCount(0)
  })

  test('kenakan penalty: rule hanya yang berlaku untuk peran user (F-32)', async ({ page, mockApi }) => {
    const buyer = makeUser('BUYER', { id: 8, full_name: 'Tes BUYER' })
    mockManagePenalty(mockApi, {
      getUsers: () => [],
      rules: [makeRule('SELLER_LATE'), makeRule('BUYER_SPAM', { name: 'Spam Chat', target_role: 'BUYER' })],
    })
    mockApi.on('GET', '/admin/users', ok(page1([buyer])))

    await gotoHydrated(page, '/admin/penalty')
    await main(page).getByRole('button', { name: 'Kenakan Penalty' }).click()
    const dialog = page.getByRole('dialog', { name: 'Kenakan Penalty' })
    await dialog.getByRole('button', { name: /Keterlambatan Pengiriman/ }).click()

    await dialog.getByPlaceholder('Ketik username atau email...').fill('buyer')
    await page.getByRole('option', { name: /Tes BUYER/ }).click()

    await expect(dialog.getByText('BUYER_SPAM')).toBeVisible()
    await expect(dialog.getByText('SELLER_LATE')).toHaveCount(0)
    await dialog.getByRole('button', { name: 'Kenakan Penalty' }).click()
    // rule SELLER yang sempat dipilih dikosongkan
    await expect(dialog.getByText('Penalty rule harus dipilih')).toBeVisible()
  })

  test('kenakan penalty: rule bernama sama dibedakan label Penjual/Pembeli (F-109)', async ({ page, mockApi }) => {
    mockManagePenalty(mockApi, {
      getUsers: () => [],
      rules: [
        makeRule('SELLER_ARBITRAGE_LOST', { name: 'Kalah arbitrase/sengketa' }),
        makeRule('BUYER_ARBITRAGE_LOST', { name: 'Kalah arbitrase/sengketa', target_role: 'BUYER' }),
      ],
    })

    await gotoHydrated(page, '/admin/penalty')
    await main(page).getByRole('button', { name: 'Kenakan Penalty' }).click()
    const dialog = page.getByRole('dialog', { name: 'Kenakan Penalty' })
    const sellerRule = dialog.getByRole('button', { name: /SELLER_ARBITRAGE_LOST/ })
    const buyerRule = dialog.getByRole('button', { name: /BUYER_ARBITRAGE_LOST/ })
    await expect(sellerRule).toContainText('Penjual')
    await expect(sellerRule).not.toContainText('Pembeli')
    await expect(buyerRule).toContainText('Pembeli')
    await expect(buyerRule).not.toContainText('Penjual')
  })

  // BE menolak 403 bila admin biasa memberi rule AUTO (PenaltyService.addPenaltyManual)
  for (const { role, seesAuto } of [{ role: 'ADMIN', seesAuto: false }, { role: 'SUPER_ADMIN', seesAuto: true }] as const) {
    test(`kenakan penalty: rule otomatis ${seesAuto ? 'bisa dipilih' : 'tidak tampil untuk'} ${role}`, async ({ page, mockApi }) => {
      mockManagePenalty(mockApi, {
        getUsers: () => [],
        rules: [makeRule('SELLER_FRAUD', { name: 'Penipuan' }), makeRule('SELLER_LATE', { trigger_type: 'AUTO' })],
      })
      mockApi.asRole(role)

      await gotoHydrated(page, '/admin/penalty')
      await main(page).getByRole('button', { name: 'Kenakan Penalty' }).click()
      const dialog = page.getByRole('dialog', { name: 'Kenakan Penalty' })
      await expect(dialog.getByText('SELLER_FRAUD')).toBeVisible()
      await expect(dialog.getByText('SELLER_LATE')).toHaveCount(seesAuto ? 1 : 0)
    })
  }

  test('dari detail user: modal kenakan penalty terisi user tersebut', async ({ page, mockApi }) => {
    mockManagePenalty(mockApi, { getUsers: () => [makePenaltyUser()] })
    let body: any = null
    mockApi.on('POST', '/admin/penalty', (route) => ((body = jsonBody(route)), ok(makePenalty('P-2'))))

    await gotoHydrated(page, '/admin/penalty')
    await userRow(page).click()
    await page.getByRole('button', { name: 'Kenakan Penalty ke User Ini' }).click()
    const dialog = page.getByRole('dialog', { name: 'Kenakan Penalty' })
    await expect(dialog.getByPlaceholder('Ketik username atau email...')).toHaveValue(`Tes SELLER (${SELLER.email})`)

    await dialog.getByRole('button', { name: /Keterlambatan Pengiriman/ }).click()
    await dialog.getByRole('button', { name: 'Kenakan Penalty' }).click()
    await expect(page.getByText('Penalty berhasil dikenakan').first()).toBeVisible()
    expect(body).toMatchObject({ user_id: 7, rule_id: 'SELLER_LATE', expired_days: 30 })
  })
})

// ───────────────────────── Penalty buyer & seller ─────────────────────────

test.describe('Penalty milik user', () => {
  test('buyer: banner suspend sementara & riwayat penalty', async ({ page, mockApi }) => {
    mockApi
      .asRole('BUYER')
      .on('GET', '/system/settings/public', ok([setting('WA_NUMBER', '+62 812-3456-7890')]))
      .on('GET', '/user/penalty/stat', ok({
        active_points: 30, active_point_merchant: 0, suspend_status: 'SUSPENDED',
        suspend_until: '2026-12-01T00:00:00', verified_seller: false,
      }))
      .on('GET', '/user/penalty', ok(page1([
        makePenalty('P-1', { rule_name: 'Pembatalan Berulang', points: 30, transaction_id: 'TX-9', notes: 'Batal 5x seminggu' }),
        makePenalty('P-0', { rule_name: 'Spam Chat', points: 5, is_expired: true }),
        makePenalty('P-C', { rule_name: 'Tolak Pesanan', points: 10, is_expired: true, cancelled_at: '2026-11-30T10:00:00' }),
      ])))

    await gotoHydrated(page, '/penalty')
    await expect(page.getByText('Akun Disuspend Sementara')).toBeVisible()
    await expect(page.getByText('Berlaku hingga 01 Des 2026.')).toBeVisible()
    await expect(page.getByText('30 poin aktif')).toBeVisible()

    const m = main(page)
    await expect(m.getByText('Pembatalan Berulang')).toBeVisible()
    await expect(m.getByText('Transaksi: TX-9')).toBeVisible()
    await expect(m.getByText('Batal 5x seminggu')).toBeVisible()
    await expect(m.getByRole('link', { name: 'Hubungi Admin via WA' })).toHaveAttribute('href', 'https://wa.me/6281234567890')
    // Status per baris: dibatalkan admin dibedakan dari kedaluwarsa (observasi UAT S4)
    await expect(m.locator('div.px-4.py-4').filter({ hasText: 'Tolak Pesanan' }).getByText('Dibatalkan admin', { exact: true })).toBeVisible()
    await expect(m.locator('div.px-4.py-4').filter({ hasText: 'Spam Chat' }).getByText('Kedaluwarsa', { exact: true })).toBeVisible()
    // Kartu statistik: total 3, aktif 1, tidak aktif 2 (kedaluwarsa + dibatalkan), poin aktif 30
    for (const [label, value] of [['Total Penalty', '3'], ['Masih Aktif', '1'], ['Tidak Aktif', '2'], ['Poin Aktif', '30']]) {
      await expect(m.locator('div').filter({ has: page.getByText(label, { exact: true }) }).getByText(value, { exact: true }).first()).toBeVisible()
    }
  })

  test('buyer tanpa penalty: banner tidak tampil', async ({ page, mockApi }) => {
    mockApi
      .asRole('BUYER')
      .on('GET', '/user/penalty/stat', ok({ active_points: 0, active_point_merchant: 0, suspend_status: 'NONE', suspend_until: null, verified_seller: false }))
      .on('GET', '/user/penalty', ok(emptyPage()))

    await gotoHydrated(page, '/penalty')
    await expect(main(page).getByText('Tidak ada riwayat penalty')).toBeVisible()
    await expect(page.getByText('Lihat Detail')).toHaveCount(0)
  })

  // /penalty tidak ada di authRequiredRoutes; redirect terjadi karena useApi menangani 401 dari BE (lihat F-19)
  test('pengunjung yang membuka /penalty diarahkan ke login dengan redirect, tanpa memanggil BE (F-19)', async ({ page, mockApi }) => {
    let calls = 0
    mockApi.on('GET', '/user/penalty', () => { calls++; return fail(401, 'Unauthorized') })

    await gotoHydrated(page, '/penalty')
    await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('redirect') === '/penalty', { timeout: 5000 })
    expect(calls).toBe(0)
  })

  test('seller: riwayat penalty di dashboard seller', async ({ page, mockApi }) => {
    mockApi
      .asRole('SELLER')
      .on('GET', '/user/penalty', ok(page1([makePenalty('P-1', { notes: 'Telat kirim 3x' })])))

    await gotoHydrated(page, '/seller/penalty')
    const m = main(page)
    await expect(m.getByText('Keterlambatan Pengiriman')).toBeVisible()
    await expect(m.getByText('Telat kirim 3x')).toBeVisible()
  })

  test('seller tersuspend: dashboard menampilkan "Suspend Sementara" dari enum BE (F-77)', async ({ page, mockApi }) => {
    mockApi
      .asRole('SELLER')
      .on('GET', '/seller/finance/summary', ok({ today_transaction_amount: 0, total_income: 0, withdrawn: 0 }))
      .on('GET', '/seller/products/summary', ok({ active: 0, in_review: 0, blocked: 0 }))
      .on('GET', '/seller/orders/summary', ok({}))
      .on('GET', '/tx/seller', ok(emptyPage()))
      .on('GET', '/user/penalty/stat', ok({ active_points: 8, active_point_merchant: 8, suspend_status: 'SUSPENDED', suspend_until: '2026-12-01T00:00:00', verified_seller: false }))

    await gotoHydrated(page, '/seller/dashboard')
    const m = main(page)
    await expect(m.getByText('Suspend Sementara', { exact: true })).toBeVisible()
    await expect(m.getByText('Disuspend hingga 01 Des 2026. Aktivitas toko dibatasi.')).toBeVisible()
  })

  test('kartu "Poin Aktif" memakai stat BE, bukan jumlah baris halaman ini (F-32)', async ({ page, mockApi }) => {
    mockApi
      .asRole('SELLER')
      .on('GET', '/user/penalty/stat', ok({ active_points: 55, active_point_merchant: 55, suspend_status: 'WARNING', suspend_until: null, verified_seller: true }))
      // halaman 1 hanya memuat satu penalty aktif (10 poin); sisanya di halaman lain
      .on('GET', '/user/penalty', ok({ ...page1([makePenalty('P-1')]), total_elements: 30, total_pages: 2 }))

    await gotoHydrated(page, '/seller/penalty')
    const m = main(page)
    await expect(m.locator('div').filter({ has: page.getByText('Poin Aktif', { exact: true }) }).getByText('55', { exact: true }).first()).toBeVisible()
  })
})
