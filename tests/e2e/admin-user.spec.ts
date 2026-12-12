import { test, expect, ok, fail, failCode, emptyPage, gotoHydrated } from './support/fixtures'
import type { Page } from '@playwright/test'

const main = (page: Page) => page.getByRole('main')
const minutesFromNow = (m: number) => {
  // BE mengirim LocalDateTime tanpa offset (jam lokal)
  const d = new Date(Date.now() + m * 60_000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`
}

const makeAdminUser = (id: number, overrides: Record<string, unknown> = {}) => ({
  id,
  email: `user${id}@test.local`,
  username: `user${id}`,
  full_name: `User ${id}`,
  phone_number: null,
  birth_date: null,
  address: null,
  avatar_url: null,
  role: 'BUYER',
  status: 'ACTIVE',
  created_at: '2026-01-01T00:00:00',
  locked_until: null,
  ...overrides,
})

const page1 = <T>(content: T[]) => ({ ...emptyPage(), content, total_elements: content.length, total_pages: 1 })

test.describe('Admin: daftar pengguna & buka kunci login (EP03-03)', () => {
  test('hanya akun yang sedang terkunci yang punya tombol Buka Kunci', async ({ page, mockApi }) => {
    mockApi.asRole('ADMIN')
    mockApi.on('GET', '/admin/users', ok(page1([
      makeAdminUser(1, { locked_until: minutesFromNow(30) }),
      makeAdminUser(2, { locked_until: minutesFromNow(-5) }), // kunci sudah lewat
      makeAdminUser(3),
    ])))

    await gotoHydrated(page, '/admin/users')

    await expect(main(page).getByText('user1@test.local', { exact: false })).toBeVisible()
    await expect(main(page).getByText(/Login terkunci s\/d/)).toHaveCount(1)
    await expect(main(page).getByRole('button', { name: 'Buka Kunci' })).toHaveCount(1)
  })

  test('buka kunci mengirim alasan, lalu daftar dimuat ulang', async ({ page, mockApi }) => {
    mockApi.asRole('ADMIN')
    let unlocked = false
    let sentBody: unknown = null
    mockApi.on('GET', '/admin/users', () => ok(page1([
      makeAdminUser(5, { locked_until: unlocked ? null : minutesFromNow(30) }),
    ])))
    mockApi.on('PATCH', '/admin/users/5/unlock-login', (route) => {
      sentBody = route.request().postDataJSON()
      unlocked = true
      return ok(null)
    })

    await gotoHydrated(page, '/admin/users')
    await main(page).getByRole('button', { name: 'Buka Kunci' }).click()

    const dialog = page.getByRole('dialog')
    // alasan terlalu pendek ditolak di FE tanpa request
    await dialog.getByRole('textbox').fill('ok')
    await dialog.getByRole('button', { name: 'Buka Kunci' }).click()
    await expect(dialog.getByText('Alasan minimal 5 karakter')).toBeVisible()
    expect(sentBody).toBeNull()

    await dialog.getByRole('textbox').fill('  Pemilik terverifikasi via WA  ')
    await dialog.getByRole('button', { name: 'Buka Kunci' }).click()

    await expect(page.getByText('Kunci login dibuka').first()).toBeVisible()
    expect(sentBody).toEqual({ notes: 'Pemilik terverifikasi via WA' })
    await expect(main(page).getByRole('button', { name: 'Buka Kunci' })).toHaveCount(0)
  })

  test('LOGIN_NOT_LOCKED: modal ditutup dan daftar dimuat ulang', async ({ page, mockApi }) => {
    mockApi.asRole('ADMIN')
    let calls = 0
    mockApi.on('GET', '/admin/users', () => {
      calls++
      return ok(page1([makeAdminUser(6, { locked_until: calls === 1 ? minutesFromNow(30) : null })]))
    })
    mockApi.on('PATCH', '/admin/users/6/unlock-login',
      failCode(400, 'Login akun ini tidak sedang terkunci', { code: 'LOGIN_NOT_LOCKED' }))

    await gotoHydrated(page, '/admin/users')
    await main(page).getByRole('button', { name: 'Buka Kunci' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('textbox').fill('Pemilik minta dibuka')
    await dialog.getByRole('button', { name: 'Buka Kunci' }).click()

    await expect(page.getByText('Akun sudah tidak terkunci').first()).toBeVisible()
    await expect(dialog).toHaveCount(0)
    await expect(main(page).getByRole('button', { name: 'Buka Kunci' })).toHaveCount(0)
  })

  test('error lain tampil di modal dan modal tetap terbuka', async ({ page, mockApi }) => {
    mockApi.asRole('ADMIN')
    mockApi.on('GET', '/admin/users', ok(page1([makeAdminUser(7, { locked_until: minutesFromNow(30) })])))
    mockApi.on('PATCH', '/admin/users/7/unlock-login', fail(500, 'Server sedang gangguan'))

    await gotoHydrated(page, '/admin/users')
    await main(page).getByRole('button', { name: 'Buka Kunci' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('textbox').fill('Pemilik minta dibuka')
    await dialog.getByRole('button', { name: 'Buka Kunci' }).click()

    await expect(dialog.getByText('Server sedang gangguan')).toBeVisible()
  })

  test('admin biasa tidak bisa membuka kunci akun ADMIN/SUPER_ADMIN, super admin bisa', async ({ page, mockApi }) => {
    const users = [
      makeAdminUser(20, { role: 'ADMIN', locked_until: minutesFromNow(30) }),
      makeAdminUser(21, { role: 'SUPER_ADMIN', locked_until: minutesFromNow(30) }),
      makeAdminUser(22, { role: 'SELLER', locked_until: minutesFromNow(30) }),
    ]
    mockApi.asRole('ADMIN')
    mockApi.on('GET', '/admin/users', ok(page1(users)))

    await gotoHydrated(page, '/admin/users')
    await expect(main(page).getByText(/Login terkunci s\/d/)).toHaveCount(3)
    // hanya akun seller yang bisa dibuka admin biasa
    await expect(main(page).getByRole('button', { name: 'Buka Kunci' })).toHaveCount(1)

    mockApi.asRole('SUPER_ADMIN')
    await gotoHydrated(page, '/admin/users')
    await expect(main(page).getByText(/Login terkunci s\/d/)).toHaveCount(3)
    await expect(main(page).getByRole('button', { name: 'Buka Kunci' })).toHaveCount(3)
  })

  test('403 dari BE saat buka kunci: pesan BE tampil apa adanya', async ({ page, mockApi }) => {
    mockApi.asRole('ADMIN')
    mockApi.on('GET', '/admin/users', ok(page1([makeAdminUser(23, { locked_until: minutesFromNow(30) })])))
    mockApi.on('PATCH', '/admin/users/23/unlock-login', fail(403, 'Kunci login akun admin hanya bisa dibuka super admin'))

    await gotoHydrated(page, '/admin/users')
    await main(page).getByRole('button', { name: 'Buka Kunci' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('textbox').fill('Pemilik minta dibuka')
    await dialog.getByRole('button', { name: 'Buka Kunci' }).click()

    await expect(dialog.getByText('Kunci login akun admin hanya bisa dibuka super admin')).toBeVisible()
  })
})

test.describe('Super admin: kode reset password (EP03-07) & pencairan refund (EP04-16)', () => {
  test('admin biasa tidak melihat tombol Kode Reset', async ({ page, mockApi }) => {
    mockApi.asRole('ADMIN')
    mockApi.on('GET', '/admin/users', ok(page1([makeAdminUser(8)])))

    await gotoHydrated(page, '/admin/users')

    await expect(main(page).getByText('user8@test.local', { exact: false })).toBeVisible()
    await expect(main(page).getByRole('button', { name: 'Kode Reset' })).toHaveCount(0)
    await expect(main(page).getByRole('button', { name: 'Cairkan Refund' })).toHaveCount(0)
  })

  test('super admin melihat kode setelah mengisi alasan; kode hilang saat modal ditutup', async ({ page, mockApi }) => {
    mockApi.asRole('SUPER_ADMIN')
    let sentBody: unknown = null
    mockApi.on('GET', '/admin/users', ok(page1([makeAdminUser(9)])))
    mockApi.on('POST', '/admin/users/9/reset-code', (route) => {
      sentBody = route.request().postDataJSON()
      return ok({ code: '482913', created_at: minutesFromNow(-5), expires_at: minutesFromNow(600), remaining_attempts: 3 })
    })

    await gotoHydrated(page, '/admin/users')
    await main(page).getByRole('button', { name: 'Kode Reset' }).click()

    const dialog = page.getByRole('dialog')
    await dialog.getByRole('textbox').fill('ok')
    await dialog.getByRole('button', { name: 'Lihat Kode' }).click()
    await expect(dialog.getByText('Alasan minimal 5 karakter')).toBeVisible()
    expect(sentBody).toBeNull()

    await dialog.getByRole('textbox').fill('  Pemilik terverifikasi via WA  ')
    await dialog.getByRole('button', { name: 'Lihat Kode' }).click()

    await expect(dialog.getByTestId('reset-code')).toHaveText('482913')
    await expect(dialog.getByText(/sisa 3 percobaan/)).toBeVisible()
    expect(sentBody).toEqual({ notes: 'Pemilik terverifikasi via WA' })

    await dialog.getByRole('button', { name: 'Tutup' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await main(page).getByRole('button', { name: 'Kode Reset' }).click()
    await expect(page.getByRole('dialog').getByTestId('reset-code')).toHaveCount(0)
    await expect(page.getByRole('dialog').getByRole('textbox')).toHaveValue('')
  })

  test('NO_ACTIVE_RESET_CODE: modal tetap terbuka dengan petunjuk', async ({ page, mockApi }) => {
    mockApi.asRole('SUPER_ADMIN')
    mockApi.on('GET', '/admin/users', ok(page1([makeAdminUser(10)])))
    mockApi.on('POST', '/admin/users/10/reset-code',
      failCode(404, 'Tidak ada kode reset aktif untuk user ini', { code: 'NO_ACTIVE_RESET_CODE' }))

    await gotoHydrated(page, '/admin/users')
    await main(page).getByRole('button', { name: 'Kode Reset' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('textbox').fill('Pemilik minta kode')
    await dialog.getByRole('button', { name: 'Lihat Kode' }).click()

    await expect(dialog.getByText(/Minta pelanggan mengisi form lupa password/)).toBeVisible()
    await expect(dialog.getByTestId('reset-code')).toHaveCount(0)
  })

  test('super admin mencairkan refund: konfirmasi, body nominal & catatan, sisa saldo tampil (EP04-16)', async ({ page, mockApi }) => {
    mockApi.asRole('SUPER_ADMIN')
    let sentBody: unknown = null
    mockApi.on('GET', '/admin/users', ok(page1([makeAdminUser(11)])))
    mockApi.on('POST', '/admin/balance/11/refund-payout', (route) => {
      sentBody = route.request().postDataJSON()
      return ok({ deposit_balance: 70000, sales_balance: 0, deposit_held: 0, sales_held: 0 })
    })

    await gotoHydrated(page, '/admin/users')
    await main(page).getByRole('button', { name: 'Cairkan Refund' }).click()

    const dialog = page.getByRole('dialog', { name: 'Cairkan Refund ke Rekening' })
    await dialog.getByRole('button', { name: 'Potong Saldo' }).click()
    await expect(dialog.getByText('Nominal wajib diisi')).toBeVisible()

    await dialog.getByPlaceholder('Rp 0').fill('30000')
    await dialog.getByPlaceholder(/refund TX/).fill('Refund TX123 ke BCA 123 a.n. Budi')
    await dialog.getByRole('button', { name: 'Potong Saldo' }).click()
    await page.getByRole('button', { name: 'Ya, Potong' }).click()

    await expect(dialog.getByText(/Lanjutkan transfer manual/)).toBeVisible()
    await expect(dialog.getByText(/Rp\s?70\.000/)).toBeVisible()
    expect(sentBody).toEqual({ amount: 30000, notes: 'Refund TX123 ke BCA 123 a.n. Budi' })
  })

  test('pencairan ditolak BE (saldo kurang): pesan BE tampil di modal', async ({ page, mockApi }) => {
    mockApi.asRole('SUPER_ADMIN')
    mockApi.on('GET', '/admin/users', ok(page1([makeAdminUser(12)])))
    mockApi.on('POST', '/admin/balance/12/refund-payout', fail(400, 'Saldo tidak mencukupi, tersisa: 20000'))

    await gotoHydrated(page, '/admin/users')
    await main(page).getByRole('button', { name: 'Cairkan Refund' }).click()
    const dialog = page.getByRole('dialog', { name: 'Cairkan Refund ke Rekening' })
    await dialog.getByPlaceholder('Rp 0').fill('30000')
    await dialog.getByPlaceholder(/refund TX/).fill('Refund TX123')
    await dialog.getByRole('button', { name: 'Potong Saldo' }).click()
    await page.getByRole('button', { name: 'Ya, Potong' }).click()

    await expect(dialog.getByText('Saldo tidak mencukupi, tersisa: 20000')).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Potong Saldo' })).toBeVisible()
  })

  test('klik ganda saat konfirmasi hanya mengirim satu pencairan', async ({ page, mockApi }) => {
    mockApi.asRole('SUPER_ADMIN')
    let calls = 0
    mockApi.on('GET', '/admin/users', ok(page1([makeAdminUser(13)])))
    mockApi.on('POST', '/admin/balance/13/refund-payout', async () => {
      calls++
      await new Promise((r) => setTimeout(r, 800))
      return ok({ deposit_balance: 70000, sales_balance: 0, deposit_held: 0, sales_held: 0 })
    })

    await gotoHydrated(page, '/admin/users')
    await main(page).getByRole('button', { name: 'Cairkan Refund' }).click()
    const dialog = page.getByRole('dialog', { name: 'Cairkan Refund ke Rekening' })
    await dialog.getByPlaceholder('Rp 0').fill('30000')
    await dialog.getByPlaceholder(/refund TX/).fill('Refund TX123 ke BCA')
    await dialog.getByRole('button', { name: 'Potong Saldo' }).click()
    await page.getByRole('button', { name: 'Ya, Potong' }).dblclick()

    await expect(dialog.getByText(/Lanjutkan transfer manual/)).toBeVisible()
    await page.waitForTimeout(500)
    expect(calls).toBe(1)
  })

  test('409 DUPLICATE_PAYOUT: pesan BE tampil sebagai peringatan, bukan gagal, dan tombol potong hilang', async ({ page, mockApi }) => {
    mockApi.asRole('SUPER_ADMIN')
    const message = 'Pencairan dengan nominal dan catatan yang sama untuk user ini baru saja dicatat. Cek riwayat saldo; bila memang pencairan lain, bedakan catatannya.'
    mockApi.on('GET', '/admin/users', ok(page1([makeAdminUser(14)])))
    mockApi.on('POST', '/admin/balance/14/refund-payout', failCode(409, message, { code: 'DUPLICATE_PAYOUT' }))

    await gotoHydrated(page, '/admin/users')
    await main(page).getByRole('button', { name: 'Cairkan Refund' }).click()
    const dialog = page.getByRole('dialog', { name: 'Cairkan Refund ke Rekening' })
    await dialog.getByPlaceholder('Rp 0').fill('30000')
    await dialog.getByPlaceholder(/refund TX/).fill('Refund TX123 ke BCA')
    await dialog.getByRole('button', { name: 'Potong Saldo' }).click()
    await page.getByRole('button', { name: 'Ya, Potong' }).click()

    await expect(dialog.getByText('Pencairan sudah tercatat')).toBeVisible()
    await expect(dialog.getByText(message)).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Potong Saldo' })).toHaveCount(0)
  })
})

test.describe('Super admin: tambah admin (CS)', () => {
  test('admin biasa tidak melihat tombol Tambah Admin', async ({ page, mockApi }) => {
    mockApi.asRole('ADMIN')
    mockApi.on('GET', '/admin/users', ok(page1([makeAdminUser(30)])))

    await gotoHydrated(page, '/admin/users')

    await expect(main(page).getByText('user30@test.local', { exact: false })).toBeVisible()
    await expect(main(page).getByRole('button', { name: 'Tambah Admin' })).toHaveCount(0)
  })

  test('super admin membuat admin; password tampil sekali dan hilang saat modal ditutup', async ({ page, mockApi }) => {
    mockApi.asRole('SUPER_ADMIN')
    let sentBody: unknown = null
    let created = false
    mockApi.on('GET', '/admin/users', () => ok(page1(created
      ? [makeAdminUser(31, { email: 'cs.rina@contoh.test', username: 'cs_rina', role: 'ADMIN' })]
      : [])))
    mockApi.on('POST', '/admin/users/admins', (route) => {
      sentBody = route.request().postDataJSON()
      created = true
      return ok({ user_id: 31, username: 'cs_rina', email: 'cs.rina@contoh.test', role: 'ADMIN', temporary_password: 'Xk7mPq2rTz9a' })
    })

    await gotoHydrated(page, '/admin/users')
    await main(page).getByRole('button', { name: 'Tambah Admin' }).click()
    const dialog = page.getByRole('dialog')

    // alasan terlalu pendek ditolak di FE tanpa request
    await dialog.getByPlaceholder('Mis. cs_rina').fill('cs_rina')
    await dialog.getByPlaceholder('email kerja CS').fill('cs.rina@contoh.test')
    await dialog.getByPlaceholder('Mis. CS baru untuk shift pagi').fill('baru')
    await dialog.getByRole('button', { name: 'Buat Akun' }).click()
    await expect(dialog.getByText('Alasan minimal 10 karakter')).toBeVisible()
    expect(sentBody).toBeNull()

    await dialog.getByPlaceholder('Mis. CS baru untuk shift pagi').fill('  CS baru untuk shift pagi  ')
    await dialog.getByRole('button', { name: 'Buat Akun' }).click()

    await expect(dialog.getByTestId('temporary-password')).toHaveText('Xk7mPq2rTz9a')
    await expect(dialog.getByText('Simpan password ini sekarang')).toBeVisible()
    expect(sentBody).toEqual({ username: 'cs_rina', email: 'cs.rina@contoh.test', reason: 'CS baru untuk shift pagi' })

    await dialog.getByRole('button', { name: 'Tutup' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    // selama modal terbuka konten di luarnya aria-hidden; daftar yang dimuat ulang baru bisa dicek setelah ditutup
    await expect(main(page).getByText('cs.rina@contoh.test', { exact: false })).toBeVisible()
    await main(page).getByRole('button', { name: 'Tambah Admin' }).click()
    await expect(page.getByRole('dialog').getByTestId('temporary-password')).toHaveCount(0)
    await expect(page.getByRole('dialog').getByPlaceholder('Mis. cs_rina')).toHaveValue('')
  })

  test('email sudah terdaftar: pesan BE tampil dan form tetap terisi', async ({ page, mockApi }) => {
    mockApi.asRole('SUPER_ADMIN')
    mockApi.on('GET', '/admin/users', ok(page1([])))
    mockApi.on('POST', '/admin/users/admins', fail(400, 'Email sudah terdaftar'))

    await gotoHydrated(page, '/admin/users')
    await main(page).getByRole('button', { name: 'Tambah Admin' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByPlaceholder('Mis. cs_rina').fill('cs_dua')
    await dialog.getByPlaceholder('email kerja CS').fill('lama@contoh.test')
    await dialog.getByPlaceholder('Mis. CS baru untuk shift pagi').fill('CS pengganti shift malam')
    await dialog.getByRole('button', { name: 'Buat Akun' }).click()

    await expect(dialog.getByText('Email sudah terdaftar')).toBeVisible()
    await expect(dialog.getByTestId('temporary-password')).toHaveCount(0)
    await expect(dialog.getByPlaceholder('email kerja CS')).toHaveValue('lama@contoh.test')
  })
})
