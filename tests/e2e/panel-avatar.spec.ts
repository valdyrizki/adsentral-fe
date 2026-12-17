import { test, expect, ok, gotoHydrated, makeUser } from './support/fixtures'
import type { Page } from '@playwright/test'

// Nama dan gambar akun di kiri bawah sidebar panel admin/seller (F-96)
const footer = (page: Page) => page.locator('[id^="dashboard-sidebar"][data-collapsed] [data-slot="footer"]')

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
// 40 px: naturalWidth dibagi kerapatan srcset 2x, jadi gambar 1 px terbaca 0
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="teal"/></svg>'
const PHOTO = 'https://cdn.contoh.test/avatars/pemilik.png'
const LOGO = 'https://cdn.contoh.test/logos/toko.png'

const serveImages = (page: Page) =>
  page.route('https://cdn.contoh.test/**', (route) => route.fulfill({ contentType: 'image/svg+xml', body: SVG }))

const expectLoaded = async (page: Page, src: string) => {
  const img = footer(page).locator('img')
  await expect(img).toHaveAttribute('src', src)
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)
}

const MERCHANT = { id: 10, name: 'Juragan Akun', slug: 'juragan-akun', logo_url: LOGO, banner_url: null, is_holiday: false, status: 'ACTIVE' }

test.describe('Foto dan nama di sidebar panel (F-96)', () => {
  test('admin tanpa foto: inisial nama, bukan lingkaran kosong', async ({ page, mockApi }) => {
    mockApi.asRole('ADMIN', { full_name: 'Budi Santoso' })
    await gotoHydrated(page, '/admin/notification')

    await expect(footer(page).getByText('Budi Santoso')).toBeVisible()
    await expect(footer(page).getByText('BS', { exact: true })).toBeVisible()
    await expect(footer(page).locator('img')).toHaveCount(0)
  })

  test('admin dengan foto: fotonya tampil', async ({ page, mockApi }) => {
    await serveImages(page)
    mockApi.asRole('ADMIN', { full_name: 'Budi Santoso', avatar_url: PHOTO })
    await gotoHydrated(page, '/admin/notification')

    await expectLoaded(page, PHOTO)
  })

  test('seller: logo toko sesuai nama toko, bukan foto pribadi pemilik', async ({ page, mockApi }) => {
    await serveImages(page)
    mockApi.asRole('SELLER', { avatar_url: PHOTO }).on('GET', '/merchant/my', ok(MERCHANT))
    await gotoHydrated(page, '/seller/profile')

    await expect(footer(page).getByText('Juragan Akun')).toBeVisible()
    await expectLoaded(page, LOGO)
  })

  test('seller dengan file logo hilang: inisial nama toko', async ({ page, mockApi }) => {
    await page.route('https://cdn.contoh.test/**', (route) => route.fulfill({ status: 404, body: '' }))
    mockApi.asRole('SELLER').on('GET', '/merchant/my', ok(MERCHANT))
    await gotoHydrated(page, '/seller/profile')

    await expect(footer(page).getByText('JA', { exact: true })).toBeVisible()
  })

  test('foto dan nama yang baru disimpan di Profil langsung tampil di panel tanpa refresh', async ({ page, mockApi }) => {
    await serveImages(page)
    let user = makeUser('ADMIN', { full_name: 'Budi Santoso' })
    mockApi.asRole('ADMIN')
      .on('GET', '/user/profile', () => ok(user))
      .on('PATCH', '/user/profile', () => {
        user = makeUser('ADMIN', { full_name: 'Budi Baru', avatar_url: PHOTO })
        return ok(user)
      })
    await gotoHydrated(page, '/admin/notification')
    await footer(page).getByText('Budi Santoso').click()
    await expect(page).toHaveURL('/profile')

    const m = page.getByRole('main')
    await expect(m.locator('#full_name')).toHaveValue('Budi Santoso')
    await m.locator('input[type="file"]').first().setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: PNG })
    await m.getByRole('button', { name: 'Simpan' }).click()
    await expect(page.getByText('Berhasil Simpan User').first()).toBeVisible()

    await page.goBack()
    await expect(page).toHaveURL('/admin/notification')
    await expect(footer(page).getByText('Budi Baru')).toBeVisible()
    await expectLoaded(page, PHOTO)
  })
})
