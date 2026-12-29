import { test, expect, ok, gotoHydrated } from './support/fixtures'
import { makeProduct } from './support/cart'
import { contactSegments, findContacts } from '../../app/utils/contactHighlight'
import type { Page } from '@playwright/test'

const main = (page: Page) => page.getByRole('main')
const FEES = [{ key: 'TRX_FEE', value: '10' }, { key: 'TRX_FEE_VERIFIED', value: '5' }]
const pageOf = (content: unknown[]) => ({
  page: 0, size: 20, total_elements: content.length, total_pages: 1, last: true, content,
})

test.describe('Deteksi nomor HP, WA, dan email', () => {
  for (const [text, found] of [
    ['hubungi 081234567890 ya', ['081234567890']],
    ['hubungi 0812-3456-7890 ya', ['0812-3456-7890']],
    ['hubungi +62 812 3456 7890.', ['+62 812 3456 7890']],
    ['hubungi (0812) 3456.7890', ['0812) 3456.7890']],
    ['hubungi 0 8 1 2 3 4 5 6 7 8 9', ['0 8 1 2 3 4 5 6 7 8 9']],
    ['hubungi o81234567890', ['o81234567890']],
    ['hubungi wawa o8I8283888I2.', ['wawa o8I8283888I2']],
    ['hubungi o8I8283888I2', ['o8I8283888I2']],
    ['hubungi 0812345678I2', ['0812345678I2']],
    ['hubungi 08l2-34S6-789O', ['08l2-34S6-789O']],
    ['hubungi 0 8 I 2 3 4 5 6 7 8 9', ['0 8 I 2 3 4 5 6 7 8 9']],
    ['hubungi +62 B12 3456 789O', ['+62 B12 3456 789O']],
    ['WA 8I234567B90', ['WA 8I234567B90']],
    ['hubungi 081234567890 bisa', ['081234567890']],
    ['hubungi 081234567890 si admin', ['081234567890']],
    ['hubungi 081234567890ya', ['081234567890']],
    ['luar negeri +60 12-345 6789', ['+60 12-345 6789']],
    ['WA 0800-000-000', ['WA 0800-000-000']],
    ['chat wa: 81234567890', ['wa: 81234567890']],
    ['order via WhatsApp saja', ['WhatsApp']],
    ['nomor HP ada di profil', ['nomor HP']],
    ['klik wa.me/6281234567890', ['wa.me/6281234567890']],
    ['email toko.saya@gmail.com', ['toko.saya@gmail.com']],
    ['email toko(at)gmail.com', ['toko(at)gmail.com']],
  ] as const) {
    test(`terdeteksi: ${text}`, () => expect(findContacts(text)).toEqual(found))
  }

  for (const text of [
    'Harga Rp 800.000.000 nego', 'Harga Rp100.000.812.345', 'ID halaman 100081234567890', 'dibuat 08-12-2026 10:00',
    'garansi 1x24 jam, stok 10', 'Fanpage usia 1-4 tahun, 08 follower', 'satuan @ 5.000', 'follow @tokosaya', 'warna hijau, wadah, dewa',
    'toko wawa, stok 10', 'kode OB12345678', 'kode 08BLISS', 'usia 08 bulan isi 5 akun', 'model B08S1234567', 'soblos 8888 iblis',
  ]) {
    test(`bukan kontak: ${text}`, () => expect(findContacts(text)).toEqual([]))
  }

  test('potongan teks utuh bila digabung kembali', () => {
    const text = 'WA 0812 3456 7890 atau a@b.com sekarang'
    expect(contactSegments(text).map(s => s.text).join('')).toBe(text)
    expect(contactSegments(text).filter(s => s.contact).map(s => s.text)).toEqual(['WA 0812 3456 7890', 'a@b.com'])
  })
})

test('Review Produk: kontak di nama ditandai, kontak di deskripsi muncul sebagai peringatan', async ({ page, mockApi }) => {
  mockApi.asRole('ADMIN').on('GET', '/products/all', ok(pageOf([
    makeProduct(7, { name: 'Akun FB 081234567890', status: 'REVIEW', description: '<p>Email toko@gmail.com</p><p>Email toko@gmail.com</p>' }),
    makeProduct(8, { name: 'Akun Canva', status: 'REVIEW', description: '<p>Garansi 1x24 jam</p>' }),
  ])))

  await gotoHydrated(page, '/admin/product/review')
  await expect(main(page).getByRole('link', { name: 'Akun FB 081234567890' }).locator('mark')).toHaveText('081234567890')
  const warning = main(page).getByTestId('contact-warning')
  await expect(warning).toHaveCount(1) // produk tanpa kontak tidak diberi peringatan
  await expect(warning.locator('mark')).toHaveText(['081234567890', 'toko@gmail.com'])
  await expect(warning).toContainText('Terindikasi mencantumkan kontak pribadi:')
})

for (const path of ['/admin/product/review', '/admin/product']) {
  test(`${path}: dialog Setujui mengingatkan bila ada kontak`, async ({ page, mockApi }) => {
    const activated: number[] = []
    const activate = (id: number) => () => { activated.push(id); return ok(makeProduct(id)) }
    mockApi.asRole('ADMIN')
      .on('GET', '/products/all', ok(pageOf([
        makeProduct(7, { name: 'Akun FB', status: 'REVIEW', description: '<p>WA 0800-000-000</p>' }),
        makeProduct(8, { name: 'Akun Canva', status: 'REVIEW', description: '<p>Garansi 1x24 jam</p>' }),
      ])))
      .on('PATCH', '/product/admin/activate/7', activate(7))
      .on('PATCH', '/product/admin/activate/8', activate(8))

    await gotoHydrated(page, path)
    const approve = main(page).getByRole('button', { name: 'Setujui' })
    const dialog = page.getByRole('dialog', { name: 'Setujui Produk?' })

    await approve.nth(0).click()
    await expect(dialog).toContainText('terindikasi mencantumkan kontak pribadi (WA 0800-000-000)')
    await expect(dialog.getByRole('button', { name: 'Ya, Setujui' })).toHaveCount(0)
    await dialog.getByRole('button', { name: 'Batal' }).click()
    await expect(dialog).toBeHidden()
    expect(activated).toEqual([])

    await approve.nth(0).click()
    await dialog.getByRole('button', { name: 'Tetap Setujui' }).click()
    await expect(dialog).toBeHidden()

    await approve.nth(1).click()
    await expect(dialog).not.toContainText('kontak pribadi')
    await dialog.getByRole('button', { name: 'Ya, Setujui' }).click()
    await expect.poll(() => activated).toEqual([7, 8])
  })
}

test('Detail produk admin: kontak ditandai di nama, deskripsi, distributor, dan pesan otomatis', async ({ page, mockApi }) => {
  mockApi.asRole('ADMIN')
    .on('GET', '/system/settings/public', ok(FEES))
    .on('GET', '/product/admin/7', ok(makeProduct(7, {
      name: 'Akun FB wa.me/62812', distributor: 'a@b.com', status: 'REVIEW', delivery_type: 'AUTO',
      // nomor dipecah tag, dua paragraf tidak digabung, tautan WA disembunyikan di balik teks biasa, teks HTML tidak jadi tag
      description: '<p>Chat 0812<strong>3456</strong>7890</p><p>0812</p><p>34567890</p>'
        + '<p><a href="https://wa.me/62812">klik di sini</a> &lt;img src=x onerror="window.__xss=1"&gt;</p>',
      auto_config: { title: 'Akun', description: 'Komplain ke 081299998888', file_url: null, file_name: null },
    })))

  await gotoHydrated(page, '/admin/product/view/7')
  const m = main(page)
  const desc = m.locator('div.prose')
  await expect(desc.locator('mark')).toHaveText(['0812', '3456', '7890', 'klik di sini'])
  await expect(desc.locator('strong')).toHaveText('3456')
  await expect(desc).toContainText('<img src=x onerror="window.__xss=1">')
  await expect(desc.locator('img')).toHaveCount(0)
  await expect(m.getByText('Akun FB wa.me/62812').locator('mark')).toHaveText('wa.me/62812')
  await expect(m.locator('mark', { hasText: 'a@b.com' }).last()).toBeVisible()
  await expect(m.getByText('Komplain ke 081299998888').locator('mark')).toHaveText('081299998888')
  await expect(m.getByTestId('contact-warning').locator('mark'))
    .toHaveText(['wa.me/62812', '081234567890', 'https://wa.me/62812', 'a@b.com', '081299998888'])
})

test('Detail produk admin tanpa kontak: tanpa tanda dan peringatan', async ({ page, mockApi }) => {
  mockApi.asRole('ADMIN')
    .on('GET', '/system/settings/public', ok(FEES))
    .on('GET', '/product/admin/8', ok(makeProduct(8, { description: '<p>Garansi 1x24 jam, harga Rp 80.000</p>' })))

  await gotoHydrated(page, '/admin/product/view/8')
  await expect(main(page).getByText('Garansi 1x24 jam')).toBeVisible()
  await expect(main(page).locator('mark')).toHaveCount(0)
  await expect(main(page).getByTestId('contact-warning')).toHaveCount(0)
})
