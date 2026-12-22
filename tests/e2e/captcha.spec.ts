import { test, expect, ok, fail, failCode, gotoHydrated } from './support/fixtures'
import { blockTurnstileScript, failTurnstile, manualTurnstile, solveTurnstile, turnstileState } from './support/turnstile'
import type { Page } from '@playwright/test'

// Cloudflare Turnstile di daftar, login & minta kode reset (BE EP02-22, T-75). Token sekali pakai: setelah BE menolak, widget
// wajib di-reset supaya percobaan berikutnya membawa token baru. BE fail-closed: Cloudflare gangguan = 503, kecuali admin
// menyalakan setting publik TURNSTILE_BYPASS: widget disembunyikan dan permintaan dikirim tanpa token.

const main = (page: Page) => page.getByRole('main')
const INVALID_MSG = 'Verifikasi keamanan gagal atau sudah kedaluwarsa. Ulangi verifikasi lalu coba lagi.'
const UNAVAILABLE_MSG = 'Verifikasi keamanan sedang gangguan. Coba lagi beberapa saat lagi.'
const BYPASS_ON = ok([{ key: 'TURNSTILE_BYPASS', value: 'true' }])

async function fillLogin(page: Page, password = 'password123') {
  await main(page).locator('#email').fill('masuk@test.local')
  await main(page).locator('#password').fill(password)
}

async function fillRegister(page: Page) {
  await page.locator('#fullname').fill('Tes Daftar')
  await page.locator('#email').fill('daftar@test.local')
  await page.locator('#username').fill('tesdaftar')
  await page.locator('#password').fill('password123')
  await page.locator('#confirmPassword').fill('password123')
  await page.getByTestId('register-terms-checkbox').check()
}

test.describe('Turnstile di register', () => {
  test('tombol Daftar menunggu token; token dikirim sebagai captcha_token', async ({ page, mockApi }) => {
    await manualTurnstile(page)
    let body: any = null
    mockApi.on('POST', '/user/register', (route) => { body = route.request().postDataJSON(); return ok(null) })

    await gotoHydrated(page, '/register')
    await fillRegister(page)
    const submit = main(page).getByRole('button', { name: 'Daftar' })
    await expect(main(page).getByTestId('turnstile')).toContainText('turnstile-stub')
    await expect(submit).toBeDisabled()
    expect((await turnstileState(page)).sitekey).toBe('1x00000000000000000000AA')

    await solveTurnstile(page, 'token-dari-cloudflare')
    await submit.click()

    await expect(page).toHaveURL(/\/login$/)
    expect(body).toMatchObject({ email: 'daftar@test.local', accepted_terms: true, captcha_token: 'token-dari-cloudflare' })
  })

  test('400 CAPTCHA_INVALID: pesan BE tampil, widget di-reset, percobaan kedua membawa token baru', async ({ page, mockApi }) => {
    const sent: string[] = []
    let calls = 0
    mockApi.on('POST', '/user/register', (route) => {
      sent.push(route.request().postDataJSON().captcha_token)
      return ++calls === 1 ? failCode(400, INVALID_MSG, { code: 'CAPTCHA_INVALID' }) : ok(null)
    })

    await gotoHydrated(page, '/register')
    await fillRegister(page)
    await main(page).getByRole('button', { name: 'Daftar' }).click()

    await expect(page.getByText(INVALID_MSG).first()).toBeVisible()
    await expect(page).toHaveURL(/\/register$/)
    expect((await turnstileState(page)).resets).toBe(1)

    await main(page).getByRole('button', { name: 'Daftar' }).click()
    await expect(page).toHaveURL(/\/login$/)
    expect(sent).toEqual(['turnstile-token-1', 'turnstile-token-reset-1'])
  })

  test('error lain (email terdaftar) juga me-reset widget karena token sudah terpakai', async ({ page, mockApi }) => {
    mockApi.on('POST', '/user/register', failCode(400, 'Email sudah terdaftar', {}))

    await gotoHydrated(page, '/register')
    await fillRegister(page)
    await main(page).getByRole('button', { name: 'Daftar' }).click()

    await expect(page.getByText('Email sudah terdaftar').first()).toBeVisible()
    expect((await turnstileState(page)).resets).toBe(1)
  })

  test('503 CAPTCHA_UNAVAILABLE (Cloudflare gangguan): pesan BE tampil, tetap di halaman register', async ({ page, mockApi }) => {
    mockApi.on('POST', '/user/register', failCode(503, UNAVAILABLE_MSG, { code: 'CAPTCHA_UNAVAILABLE' }))

    await gotoHydrated(page, '/register')
    await fillRegister(page)
    await main(page).getByRole('button', { name: 'Daftar' }).click()

    await expect(page.getByText(UNAVAILABLE_MSG).first()).toBeVisible()
    await expect(page).toHaveURL(/\/register$/)
  })

  test('script Cloudflare gagal dimuat: pesan tampil, tombol Daftar tetap nonaktif, BE tidak dipanggil', async ({ page, mockApi }) => {
    await blockTurnstileScript(page)
    let calls = 0
    mockApi.on('POST', '/user/register', () => { calls++; return ok(null) })

    await gotoHydrated(page, '/register')
    await fillRegister(page)

    await expect(main(page).getByTestId('turnstile-error')).toContainText('Verifikasi keamanan gagal dimuat')
    await expect(main(page).getByRole('button', { name: 'Daftar' })).toBeDisabled()
    expect(calls).toBe(0)
  })

  test('widget error setelah token didapat: token dibuang dan tombol kembali nonaktif', async ({ page }) => {
    await gotoHydrated(page, '/register')
    await fillRegister(page)
    const submit = main(page).getByRole('button', { name: 'Daftar' })
    await expect(submit).toBeEnabled()

    await failTurnstile(page)

    await expect(main(page).getByTestId('turnstile-error')).toContainText('Verifikasi keamanan gagal')
    await expect(submit).toBeDisabled()
  })
})

test.describe('Turnstile di login', () => {
  test('tombol Masuk menunggu token; gagal login me-reset widget dan percobaan kedua membawa token baru', async ({ page, mockApi }) => {
    await manualTurnstile(page)
    const bodies: any[] = []
    mockApi.on('POST', '/user/login', (route) => { bodies.push(route.request().postDataJSON()); return fail(401, 'Email atau password salah') })

    await gotoHydrated(page, '/login')
    await fillLogin(page)
    const submit = main(page).getByRole('button', { name: 'Masuk' })
    await expect(main(page).getByTestId('turnstile')).toContainText('turnstile-stub')
    await expect(submit).toBeDisabled()

    await solveTurnstile(page, 'token-login-1')
    await submit.click()
    await expect(page.getByText('Periksa kembali email dan password Anda').first()).toBeVisible()
    expect(bodies).toEqual([{ email: 'masuk@test.local', password: 'password123', captcha_token: 'token-login-1' }])
    expect((await turnstileState(page)).resets).toBe(1)
    await expect(submit).toBeDisabled() // token lama sudah terpakai

    await solveTurnstile(page, 'token-login-2')
    await submit.click()
    await expect.poll(() => bodies.length).toBe(2)
    expect(bodies[1].captcha_token).toBe('token-login-2')
  })

  test('400 CAPTCHA_INVALID: pesan BE tampil (bukan "password salah") dan widget di-reset', async ({ page, mockApi }) => {
    mockApi.on('POST', '/user/login', failCode(400, INVALID_MSG, { code: 'CAPTCHA_INVALID' }))

    await gotoHydrated(page, '/login')
    await fillLogin(page)
    await main(page).getByRole('button', { name: 'Masuk' }).click()

    await expect(page.getByText(INVALID_MSG).first()).toBeVisible()
    await expect(page.getByText('Periksa kembali email dan password Anda')).toHaveCount(0)
    await expect(page).toHaveURL(/\/login$/)
    expect((await turnstileState(page)).resets).toBe(1)
  })

  test('503 CAPTCHA_UNAVAILABLE (Cloudflare gangguan): pesan BE tampil', async ({ page, mockApi }) => {
    mockApi.on('POST', '/user/login', failCode(503, UNAVAILABLE_MSG, { code: 'CAPTCHA_UNAVAILABLE' }))

    await gotoHydrated(page, '/login')
    await fillLogin(page)
    await main(page).getByRole('button', { name: 'Masuk' }).click()

    await expect(page.getByText(UNAVAILABLE_MSG).first()).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  })
})

test.describe('Turnstile dilewati admin (TURNSTILE_BYPASS)', () => {
  test('login: widget tidak tampil, tombol aktif tanpa token, request tanpa captcha_token', async ({ page, mockApi }) => {
    await manualTurnstile(page)
    let body: any = null
    mockApi
      .on('GET', '/system/settings/public', BYPASS_ON)
      .on('POST', '/user/login', (route) => { body = route.request().postDataJSON(); return fail(401, 'Email atau password salah') })

    await gotoHydrated(page, '/login')
    await fillLogin(page)
    await expect(main(page).getByTestId('turnstile')).toHaveCount(0)
    await main(page).getByRole('button', { name: 'Masuk' }).click()

    await expect.poll(() => body).toEqual({ email: 'masuk@test.local', password: 'password123' })
  })

  test('daftar: widget tidak tampil, tombol aktif tanpa token, request tanpa captcha_token', async ({ page, mockApi }) => {
    await manualTurnstile(page) // stub tidak memberi token sendiri: tombol aktif hanya karena bypass
    let body: any = null
    mockApi
      .on('GET', '/system/settings/public', BYPASS_ON)
      .on('POST', '/user/register', (route) => { body = route.request().postDataJSON(); return ok(null) })

    await gotoHydrated(page, '/register')
    await fillRegister(page)
    await expect(main(page).getByTestId('turnstile')).toHaveCount(0)
    await main(page).getByRole('button', { name: 'Daftar' }).click()

    await expect(page).toHaveURL(/\/login$/)
    expect(body).toMatchObject({ email: 'daftar@test.local', accepted_terms: true })
    expect(body).not.toHaveProperty('captcha_token')
  })

  test('lupa password: widget tidak tampil, minta kode tanpa captcha_token', async ({ page, mockApi }) => {
    await manualTurnstile(page)
    let resetBody: any = null
    mockApi
      .on('GET', '/system/settings/public', BYPASS_ON)
      .on('POST', '/user/password/reset', (route) => { resetBody = route.request().postDataJSON(); return ok(null) })

    await gotoHydrated(page, '/forgot-password')
    await main(page).locator('#reset-email').fill('a@test.local')
    await expect(main(page).getByTestId('turnstile')).toHaveCount(0)
    await main(page).getByRole('button', { name: 'Minta Kode Reset' }).click()

    await expect(main(page).locator('#reset-code')).toBeVisible()
    expect(resetBody).toEqual({ email: 'a@test.local' })
  })
})

test.describe('Turnstile di lupa password', () => {
  test('minta kode membawa captcha_token; konfirmasi kode tidak; "Minta kode baru" memasang widget lagi', async ({ page, mockApi }) => {
    let resetBody: any = null
    let confirmBody: any = null
    mockApi
      .on('POST', '/user/password/reset', (route) => { resetBody = route.request().postDataJSON(); return ok(null) })
      .on('POST', '/user/password/confirm', (route) => { confirmBody = route.request().postDataJSON(); return failCode(400, 'Kode reset salah atau sudah tidak berlaku', {}) })

    await gotoHydrated(page, '/forgot-password')
    await main(page).locator('#reset-email').fill('a@test.local')
    await main(page).getByRole('button', { name: 'Minta Kode Reset' }).click()

    await expect(main(page).locator('#reset-code')).toBeVisible()
    expect(resetBody).toEqual({ email: 'a@test.local', captcha_token: 'turnstile-token-1' })
    await expect(main(page).getByTestId('turnstile')).toHaveCount(0)

    await main(page).locator('#reset-code').fill('123456')
    await main(page).getByRole('button', { name: 'Reset Password' }).click()
    await expect(main(page).getByTestId('reset-code-error')).toBeVisible()
    expect(confirmBody).toEqual({ email: 'a@test.local', code: '123456' })

    await main(page).getByRole('button', { name: 'Minta kode baru' }).click()
    await expect(main(page).getByTestId('turnstile')).toContainText('turnstile-stub')
    await expect(main(page).getByRole('button', { name: 'Minta Kode Reset' })).toBeEnabled()
    expect((await turnstileState(page)).renders).toBe(2)
  })

  test('400 CAPTCHA_INVALID: pesan BE tampil di form dan widget di-reset', async ({ page, mockApi }) => {
    mockApi.on('POST', '/user/password/reset', failCode(400, INVALID_MSG, { code: 'CAPTCHA_INVALID' }))

    await gotoHydrated(page, '/forgot-password')
    await main(page).locator('#reset-email').fill('a@test.local')
    await main(page).getByRole('button', { name: 'Minta Kode Reset' }).click()

    await expect(main(page).getByText(INVALID_MSG)).toBeVisible()
    await expect(main(page).locator('#reset-code')).toHaveCount(0)
    expect((await turnstileState(page)).resets).toBe(1)
  })

  test('tombol Minta Kode Reset menunggu token', async ({ page }) => {
    await manualTurnstile(page)

    await gotoHydrated(page, '/forgot-password')
    const submit = main(page).getByRole('button', { name: 'Minta Kode Reset' })
    await expect(main(page).getByTestId('turnstile')).toContainText('turnstile-stub')
    await expect(submit).toBeDisabled()

    await solveTurnstile(page)
    await expect(submit).toBeEnabled()
  })
})
