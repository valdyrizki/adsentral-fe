import { test, expect, ok, fail, homeSections, gotoHydrated, type MockApi } from './support/fixtures'
import { makeProduct, type MockProduct } from './support/cart'
import type { BrowserContext, Page } from '@playwright/test'

const main = (page: Page) => page.getByRole('main')

const pageOf = (content: unknown[], over: Record<string, unknown> = {}) => ({
  page: 0, size: 20, total_elements: content.length, total_pages: 1, last: true, content, ...over,
})

const CATEGORIES = [
  { id: 3, name: 'Game', slug: 'game', description: '', image_url: '', status: 'ACTIVE', ceated_at: '2026-01-01T00:00:00', updated_at: null },
  { id: 4, name: 'Streaming', slug: 'streaming', description: '', image_url: '', status: 'ACTIVE', ceated_at: '2026-01-01T00:00:00', updated_at: null },
]

const MERCHANT = {
  id: 10, name: 'Toko Tes', slug: 'toko-tes', description: 'Toko akun terpercaya', logo_url: '', banner_url: '',
  average_rating: 4.5, review_count: 12, status: 'ACTIVE', created_at: '2026-01-01T00:00:00', verified_seller: true,
}

const review = (id: number, over: Record<string, unknown> = {}) => ({
  id, transaction_id: `TX-${id}`, product_id: 1, reviewed_user_id: 2, reviewed_username: 'seller',
  reviewer_id: 100 + id, reviewer_username: `pembeli${id}`, user_type: 'BUYER', rating: 5, comment: `Mantap ${id}`,
  created_at: '2026-11-01T10:00:00', updated_at: null, ...over,
})

async function cartItems(context: BrowserContext) {
  const c = (await context.cookies()).find((x) => x.name === 'cart')
  return c ? JSON.parse(decodeURIComponent(c.value)).items as { product_id: number; quantity: number }[] : []
}

/** Mock halaman detail produk; `reviewQueries` mencatat parameter tiap request ulasan */
function mockProductPage(mockApi: MockApi, product: MockProduct, reviews: unknown[] = []) {
  const reviewQueries: URLSearchParams[] = []
  mockApi
    .on('GET', `/product/${product.id}`, ok(product))
    .on('GET', `/merchant/get/${product.merchant_id}`, ok(MERCHANT))
    .on('GET', `/review/product/${product.id}`, (_r, url) => {
      reviewQueries.push(url.searchParams)
      return ok(pageOf(reviews))
    })
  return reviewQueries
}

test.describe('Beranda', () => {
  const section = (page: Page, title: string) =>
    main(page).locator('section', { has: page.getByRole('heading', { name: title, exact: true }) })

  test('kategori & tiga bagian produk tampil berurutan dengan tautan ke detail', async ({ page, mockApi }) => {
    mockApi
      .on('GET', '/categories', ok(CATEGORIES))
      .on('GET', '/products/home', ok(homeSections({
        best_sellers: [1, 2, 3, 4, 5, 6].map((id) => makeProduct(id, { name: `Akun Laris ${id}`, sell_price: 25000 })),
        recommended: [makeProduct(11, { name: 'Akun Netflix' })],
        newest: [makeProduct(21, { name: 'Akun Spotify', delivery_type: 'STOCKING' })],
      })))

    await gotoHydrated(page, '/')
    const m = main(page)
    await expect(m.getByRole('link', { name: /Game/ }).first()).toHaveAttribute('href', '/category/3')
    await expect(section(page, 'Terlaris').locator('a', { hasText: 'Akun Laris' })).toHaveCount(6)
    await expect(section(page, 'Terlaris').locator('a', { hasText: 'Akun Laris 1' })).toHaveAttribute('href', '/product/1-akun-laris-1')
    await expect(section(page, 'Terlaris').getByText('25.000').first()).toBeVisible()
    await expect(section(page, 'Terlaris').getByRole('link', { name: 'Lihat Semua' })).toHaveAttribute('href', '/category?sort=terlaris#produk')
    await expect(section(page, 'Rekomendasi').locator('a', { hasText: 'Akun Netflix' })).toHaveAttribute('href', '/product/11-akun-netflix')
    await expect(section(page, 'Baru Ditambahkan').locator('a', { hasText: 'Akun Spotify' })).toHaveAttribute('href', '/product/21-akun-spotify')
    const titles = await m.locator('#produk').getByRole('heading', { level: 2 }).allTextContents()
    expect(titles.map((t) => t.trim())).toEqual(['Terlaris', 'Rekomendasi', 'Baru Ditambahkan'])
  })

  test('bagian kosong tidak tampil (awal go-live: belum ada penjualan)', async ({ page, mockApi }) => {
    mockApi
      .on('GET', '/categories', ok([]))
      .on('GET', '/products/home', ok(homeSections({ recommended: [makeProduct(1, { name: 'Akun Netflix' })] })))

    await gotoHydrated(page, '/')
    await expect(section(page, 'Rekomendasi').locator('a', { hasText: 'Akun Netflix' })).toBeVisible()
    await expect(section(page, 'Terlaris')).toHaveCount(0)
    await expect(section(page, 'Baru Ditambahkan')).toHaveCount(0)
  })

  test('belum ada produk sama sekali: keterangan kosong, tanpa error', async ({ page, mockApi }) => {
    mockApi.on('GET', '/categories', ok([])).on('GET', '/products/home', ok(homeSections()))

    await gotoHydrated(page, '/')
    await expect(main(page).getByText('Belum ada produk tersedia saat ini')).toBeVisible()
    await expect(main(page).getByText('Terjadi Kesalahan')).toHaveCount(0)
  })

  test('hero: "Jelajahi produk" menggulir ke daftar produk, "Cara beli" membuka panduan belanja', async ({ page, mockApi }) => {
    mockApi
      .on('GET', '/categories', ok(CATEGORIES))
      .on('GET', '/products/home', ok(homeSections({ recommended: [makeProduct(1, { name: 'Akun Netflix' })] })))

    await gotoHydrated(page, '/')
    const m = main(page)
    await expect(m.getByRole('heading', { level: 1 })).toHaveText('Akun iklan & aset digital, siap pakai.')
    await expect(m.locator('a', { hasText: 'Akun Netflix' })).not.toBeInViewport()

    await m.getByRole('link', { name: 'Jelajahi produk' }).click()
    await expect(m.locator('a', { hasText: 'Akun Netflix' })).toBeInViewport()
    await expect(page).toHaveURL(/\/#produk$/)

    await m.getByRole('link', { name: 'Cara beli' }).click()
    await expect(page).toHaveURL(/\/panduan-belanja$/)
  })

  test('BE gagal: pesan error tampil, bukan daftar kosong', async ({ page, mockApi }) => {
    mockApi
      .on('GET', '/categories', ok(CATEGORIES))
      .on('GET', '/products/home', fail(500, 'Internal Server Error'))

    await gotoHydrated(page, '/')
    await expect(main(page).getByText('Belum ada produk tersedia saat ini')).toHaveCount(0)
    await expect(main(page).getByText('Terjadi Kesalahan').first()).toBeVisible()
  })
})

test.describe('Detail produk', () => {
  test('info produk & toko; tambah ke keranjang tersimpan; melebihi stok ditolak', async ({ page, context, mockApi }) => {
    const product = makeProduct(1, { name: 'Akun Netflix', sell_price: 25000, stock: 3, min_qty: 1, max_qty: 5 })
    mockProductPage(mockApi, product)

    await gotoHydrated(page, '/product/1')
    const m = main(page)
    await expect(m.getByRole('heading', { name: 'Akun Netflix' }).or(m.getByText('Akun Netflix').first())).toBeVisible()
    await expect(m.getByText('Toko Tes').first()).toBeVisible()
    await expect(m.getByText('5 pcs')).toBeVisible() // batas maksimal

    await m.getByRole('button', { name: 'Masukan Keranjang' }).click()
    await expect(page.getByText('Berhasil masukan produk ke keranjang').first()).toBeVisible()
    await expect.poll(() => cartItems(context)).toEqual([expect.objectContaining({ product_id: 1, quantity: 1 })])

    // stok 3: total di keranjang tidak boleh melebihi stok
    await m.getByRole('spinbutton').fill('3')
    await m.getByRole('button', { name: 'Masukan Keranjang' }).click()
    await expect(page.getByText(/Stock tidak cukup/).first()).toBeVisible()
    await expect.poll(() => cartItems(context)).toEqual([expect.objectContaining({ product_id: 1, quantity: 1 })])
  })

  test('F-82: dibuka langsung (tautan/muat ulang), kartu toko tetap memuat data toko', async ({ page, mockApi }) => {
    mockProductPage(mockApi, makeProduct(1))

    await gotoHydrated(page, '/product/1')
    const m = main(page)
    await expect(m.getByText('(12 ulasan)')).toBeVisible()
    await expect(m.getByText('Bergabung :').locator('..')).toContainText('1 Jan 2026')
    await expect(m.getByText('Toko baru')).toHaveCount(0)
  })

  test('"Beli Sekarang" memasukkan ke keranjang lalu membuka /cart', async ({ page, context, mockApi }) => {
    const product = makeProduct(1)
    mockProductPage(mockApi, product)
    mockApi.on('GET', '/payment/methods', ok([])).on('GET', '/voucher/public', ok([])).on('POST', '/products/ids', ok([product]))

    await gotoHydrated(page, '/product/1')
    await main(page).getByRole('button', { name: 'Beli Sekarang' }).click()

    await expect(page).toHaveURL(/\/cart$/)
    expect(await cartItems(context)).toEqual([expect.objectContaining({ product_id: 1, quantity: 1 })])
  })

  test('stok habis (STOCKING): keterangan tampil, tombol beli tidak ada', async ({ page, mockApi }) => {
    mockProductPage(mockApi, makeProduct(1, { delivery_type: 'STOCKING', stock: 0 }))

    await gotoHydrated(page, '/product/1')
    await expect(main(page).getByText('Produk ini sedang tidak tersedia', { exact: false })).toBeVisible()
    await expect(main(page).getByRole('button', { name: 'Masukan Keranjang' })).toHaveCount(0)
    await expect(main(page).getByRole('button', { name: 'Beli Sekarang' })).toHaveCount(0)
    await expect(main(page).getByRole('button', { name: 'Chat Penjual' })).toBeVisible()
  })

  test('produk AUTO stok 0 tetap bisa dibeli (dikirim otomatis)', async ({ page, mockApi }) => {
    mockProductPage(mockApi, makeProduct(1, { delivery_type: 'AUTO', stock: 0 }))

    await gotoHydrated(page, '/product/1')
    await expect(main(page).getByRole('button', { name: 'Masukan Keranjang' })).toBeVisible()
  })

  for (const [status, title] of [['REVIEW', 'Produk Sedang Direview'], ['SUSPEND', 'Produk Disuspend'], ['INACTIVE', 'Produk Tidak Tersedia']] as const) {
    test(`produk ${status}: keterangan status tampil, tidak bisa dibeli`, async ({ page, mockApi }) => {
      mockProductPage(mockApi, makeProduct(1, { status }))

      await gotoHydrated(page, '/product/1')
      await expect(main(page).getByText(title).first()).toBeVisible()
      await expect(main(page).getByRole('button', { name: 'Masukan Keranjang' })).toHaveCount(0)
      await expect(main(page).getByRole('button', { name: 'Beli Sekarang' })).toHaveCount(0)
    })
  }

  test('ulasan pembeli tampil; filter rating dikirim ke BE', async ({ page, mockApi }) => {
    const queries = mockProductPage(mockApi, makeProduct(1, { review_count: 2 }), [review(1), review(2, { rating: 4, comment: 'Oke 2' })])

    await gotoHydrated(page, '/product/1')
    await expect(main(page).getByText('( 2 ulasan )')).toBeVisible()
    await main(page).getByRole('tab', { name: 'Review Pembeli' }).click()
    // F-44: ulasan dimuat saat halaman dibuka, tanpa harus mengubah filter dulu
    await expect(main(page).getByText('Mantap 1')).toBeVisible()
    await expect(main(page).getByText('pembeli2')).toBeVisible()

    await main(page).getByRole('button', { name: /^4/ }).first().click()
    await expect.poll(() => queries.at(-1)?.get('rating')).toBe('4')
  })

  test('T-65: jumlah & rata-rata ulasan dari produk, balasan penjual dari seller_reply', async ({ page, mockApi }) => {
    // BE hanya mengirim ulasan pembeli; balasan penjual menempel di ulasannya
    const reply = review(90, { user_type: 'SELLER', reviewer_username: 'seller', comment: 'Terima kasih kak' })
    mockApi
      .on('GET', '/product/1', ok(makeProduct(1, { average_rating: 4.2, review_count: 4 })))
      .on('GET', '/merchant/get/10', ok(MERCHANT))
      .on('GET', '/review/product/1', (_r, url) => ok(url.searchParams.get('rating') === '4'
        ? pageOf([review(3, { rating: 4, comment: 'Oke 3' })])
        : pageOf([review(1, { seller_reply: reply }), review(2)], { total_elements: 4 })))

    await gotoHydrated(page, '/product/1')
    // rata-rata semua ulasan pembeli (dari produk), bukan dari ulasan di halaman yang sedang tampil (5,0)
    await expect(main(page).getByText('4.2').first()).toBeVisible()
    await expect(main(page).getByText('( 4 ulasan )')).toBeVisible()
    await main(page).getByRole('tab', { name: 'Review Pembeli' }).click()
    await expect(main(page).getByText('Terima kasih kak')).toBeVisible()

    await main(page).getByRole('button', { name: /^4/ }).first().click()
    await expect(main(page).getByText('Oke 3')).toBeVisible()
    await expect(main(page).getByText('( 4 ulasan )'), 'jumlah tidak ikut filter').toBeVisible()
  })
})

test.describe('Alamat produk /product/{id}-{slug} (PL-08)', () => {
  /** Mock detail produk yang menghitung berapa kali produk diambil dari BE */
  function mockCounted(mockApi: MockApi, product: MockProduct) {
    const calls = { product: 0 }
    mockApi
      .on('GET', `/product/${product.id}`, () => { calls.product++; return ok(product) })
      .on('GET', `/merchant/get/${product.merchant_id}`, ok(MERCHANT))
      .on('GET', `/review/product/${product.id}`, ok(pageOf([])))
    return calls
  }

  test('alamat lama /product/1 diganti ke alamat lengkap tanpa menambah riwayat dan tanpa memuat ulang produk', async ({ page, mockApi }) => {
    // aksen, emoji, dan tanda baca dibuang seperti SlugUtil BE
    const calls = mockCounted(mockApi, makeProduct(1, { name: 'Akun ML Épic 🔥 Sultan!!' }))

    await gotoHydrated(page, '/product/1')
    await expect(page).toHaveURL(/\/product\/1-akun-ml-epic-sultan$/)
    await expect(main(page).getByText('Akun ML Épic 🔥 Sultan!!').first()).toBeVisible()
    await page.waitForTimeout(500)
    expect(calls.product).toBe(1)

    // replace, bukan push: Kembali tidak berhenti di /product/1 lalu dialihkan lagi
    await page.goBack()
    await expect(page).toHaveURL('about:blank')
  })

  test('slug lama (produk diganti nama) diganti ke nama sekarang, query tetap; canonical ke alamat lengkap', async ({ page, mockApi }) => {
    mockCounted(mockApi, makeProduct(1, { name: 'Akun Netflix Premium' }))

    await gotoHydrated(page, '/product/1-akun-netflix?ref=wa')
    await expect(page).toHaveURL(/\/product\/1-akun-netflix-premium\?ref=wa$/)
    const origin = new URL(page.url()).origin
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${origin}/product/1-akun-netflix-premium`)
  })

  test('tautan lama: "Beli Sekarang" tetap membuka /cart walau penggantian alamat masih berjalan', async ({ page, context, mockApi }) => {
    mockCounted(mockApi, makeProduct(1, { name: 'Akun Netflix' }))
    // Penggantian alamat = navigasi pertama di browser, yang mengambil manifest aplikasi. Selama navigasi itu berjalan,
    // navigateTo lain diabaikan Nuxt, jadi klik di jeda ini dulu tidak berpindah ke /cart
    let release!: () => void
    const held = new Promise<void>((resolve) => { release = resolve })
    await page.route('**/_nuxt/builds/meta/**', async (route) => { await held; await route.continue() })

    await gotoHydrated(page, '/product/1')
    const click = main(page).getByRole('button', { name: 'Beli Sekarang' }).click()
    await page.waitForTimeout(1000)
    release()
    await click

    await expect(page).toHaveURL(/\/cart$/)
    expect(await cartItems(context)).toEqual([expect.objectContaining({ product_id: 1, quantity: 1 })])
  })

  test('alamat tanpa ID di depan: "Produk tidak ditemukan"', async ({ page }) => {
    await gotoHydrated(page, '/product/akun-netflix')
    await expect(main(page).getByText('Produk tidak ditemukan atau telah dihapus.')).toBeVisible()
    await expect(page).toHaveURL(/\/product\/akun-netflix$/)
  })
})

test.describe('Kategori, toko & pencarian', () => {
  test('/category tanpa kategori: semua produk sesuai urutan di URL; pilih kategori menyaring, Hapus filter kembali', async ({ page, mockApi }) => {
    const all: URLSearchParams[] = []
    const inGame: URLSearchParams[] = []
    mockApi
      .on('GET', '/categories', ok(CATEGORIES))
      .on('GET', '/products', (_r, url) => {
        all.push(url.searchParams)
        return ok(pageOf([makeProduct(1, { name: 'Akun Netflix' }), makeProduct(7, { name: 'Akun Mobile Legends' })]))
      })
      .on('GET', '/product/category/3', (_r, url) => {
        inGame.push(url.searchParams)
        return ok(pageOf([makeProduct(7, { name: 'Akun Mobile Legends' })]))
      })

    await gotoHydrated(page, '/category?sort=terlaris')
    const m = main(page)
    await expect(m.getByRole('heading', { name: 'Semua Produk' })).toBeVisible()
    await expect(m.locator('a', { hasText: 'Akun Netflix' })).toHaveAttribute('href', '/product/1-akun-netflix')
    expect(all.at(-1)?.get('sort')).toBe('terlaris')
    await expect(m.getByRole('button', { name: 'Hapus filter' })).toHaveCount(0)

    await m.locator('.cursor-pointer', { hasText: 'Game' }).click()
    await expect(m.getByRole('heading', { name: 'Produk di kategori Game' })).toBeVisible()
    await expect(m.locator('a', { hasText: 'Akun Netflix' })).toHaveCount(0)
    expect(inGame.at(-1)?.get('sort')).toBe('terlaris')

    await m.getByRole('button', { name: 'Hapus filter' }).click()
    await expect(m.getByRole('heading', { name: 'Semua Produk' })).toBeVisible()
    await expect(m.locator('a', { hasText: 'Akun Netflix' })).toBeVisible()
  })

  test('/category tanpa kategori dan belum ada produk: keterangan kosong tanpa menyebut kategori', async ({ page, mockApi }) => {
    mockApi.on('GET', '/categories', ok(CATEGORIES)).on('GET', '/products', ok(pageOf([])))

    await gotoHydrated(page, '/category')
    await expect(main(page).getByText('Belum ada produk tersedia saat ini')).toBeVisible()
  })

  test('/category/[id]: produk kategori dari BE', async ({ page, mockApi }) => {
    const queries: URLSearchParams[] = []
    mockApi
      .on('GET', '/categories', ok(CATEGORIES))
      .on('GET', '/product/category/3', (_r, url) => {
        queries.push(url.searchParams)
        return ok(pageOf([
          makeProduct(7, { name: 'Akun Mobile Legends', category_id: 3 }),
          makeProduct(9, { name: 'Akun Habis', category_id: 3, delivery_type: 'STOCKING', stock: 0 }),
        ]))
      })

    await gotoHydrated(page, '/category/3')
    await expect(main(page).locator('a', { hasText: 'Akun Mobile Legends' })).toHaveAttribute('href', '/product/7-akun-mobile-legends')
    // stok habis tetap tampil di kategori, diberi tanda (di beranda tidak pernah dikirim BE)
    await expect(main(page).getByText('Stok Habis')).toHaveCount(1)
    expect(queries.length).toBeGreaterThan(0)
  })

  test('/category/[id] kosong: keterangan "Tidak ada produk"', async ({ page, mockApi }) => {
    mockApi.on('GET', '/categories', ok(CATEGORIES)).on('GET', '/product/category/4', ok(pageOf([])))

    await gotoHydrated(page, '/category/4')
    await expect(main(page).getByText('Tidak ada produk').first()).toBeVisible()
  })

  test('/merchant/[id]: profil toko & produknya', async ({ page, mockApi }) => {
    mockApi
      .on('GET', '/merchant/get/10', ok(MERCHANT))
      .on('GET', '/products/merchant/10', ok(pageOf([makeProduct(8, { name: 'Akun Canva' })])))

    await gotoHydrated(page, '/merchant/10')
    await expect(main(page).getByText('Toko Tes').first()).toBeVisible()
    await expect(main(page).locator('a', { hasText: 'Akun Canva' })).toHaveAttribute('href', '/product/8-akun-canva')
  })

  test('/search?q=: kata kunci dikirim ke BE; tanpa hasil tampil keterangan', async ({ page, mockApi }) => {
    const keywords: string[] = []
    mockApi.on('GET', '/products', (_r, url) => {
      keywords.push(url.searchParams.get('keyword') ?? '')
      return ok(pageOf(url.searchParams.get('keyword') === 'netflix' ? [makeProduct(1, { name: 'Akun Netflix' })] : []))
    })

    await gotoHydrated(page, '/search?q=netflix')
    await expect(main(page).locator('a', { hasText: 'Akun Netflix' })).toBeVisible()
    expect(keywords).toContain('netflix')

    await gotoHydrated(page, '/search?q=tidakada')
    await expect(main(page).getByText('Tidak ada produk yang cocok dengan', { exact: false })).toBeVisible()
  })
})

test.describe('Chat penjual dari halaman produk & toko', () => {
  const field = (raw: string, name: string) => raw.match(new RegExp(`name="${name}"\r\n\r\n([^\r]*)`))?.[1] ?? null

  test('produk: pesan < 5 karakter ditolak; kirim membawa productId & merchantId lalu membuka percakapannya di /chat', async ({ page, mockApi }) => {
    mockApi.asRole('BUYER')
    mockProductPage(mockApi, makeProduct(1))
    let raw = ''
    const conversation = {
      id: 77, buyer_id: 1, buyer_username: 'buyer_test', buyer_avatar_url: null,
      merchant: { id: 10, name: 'Toko Lain', slug: 'toko-lain', logo_url: '', banner_url: '', description: '', status: 'ACTIVE' },
      created_at: '2026-12-03T08:00:00', last_message: 'Masih ada stok kak?', last_message_at: '2026-12-03T08:00:00',
      last_sender_id: 1, last_sender_type: 'BUYER', buyer_unread_count: 0, seller_unread_count: 1,
    }
    const sentChat = {
      id: 1, conversation_id: 77, senderId: 1, sender_type: 'BUYER', message: 'Masih ada stok kak?', product: null,
      transaction: null, file: null, status: 'SENT', created_at: '2026-12-03T08:00:00', updated_at: '2026-12-03T08:00:00',
    }
    mockApi
      .on('POST', '/chat/send', (route) => { raw = route.request().postDataBuffer()?.toString('latin1') ?? ''; return ok(sentChat) })
      .on('GET', '/chat/buyer/conversation', ok(pageOf([conversation])))
      .on('GET', '/chat/conversation/77', ok(pageOf([sentChat])))
      .on('GET', '/products/merchant/10', ok(pageOf([])))

    await gotoHydrated(page, '/product/1')
    await main(page).getByRole('button', { name: 'Chat Penjual' }).first().click()
    const dialog = page.getByRole('dialog', { name: 'Kirim pesan ke penjual' })
    const send = dialog.getByRole('button', { name: /Kirim/ }).last()
    await dialog.getByPlaceholder('Tulis pesanmu untuk penjual disini...').fill('halo')
    await expect(send).toBeDisabled()
    await dialog.getByPlaceholder('Tulis pesanmu untuk penjual disini...').fill('Masih ada stok kak?')
    await send.click()

    await expect(page.getByText('Pesan terkirim').first()).toBeVisible()
    // Observasi UAT S4: dulu /chat terbuka tanpa percakapan terpilih, pembeli harus mencarinya sendiri
    await expect(page).toHaveURL(/\/chat\?conversation=77$/)
    await expect(main(page).getByPlaceholder('Ketik pesan...')).toBeVisible()
    expect(field(raw, 'productId')).toBe('1')
    expect(field(raw, 'merchantId')).toBe('10')
    expect(field(raw, 'senderType')).toBe('BUYER')
    expect(field(raw, 'message')).toBe('Masih ada stok kak?')
  })

  test('tamu: diarahkan ke login dengan redirect, tidak mengirim', async ({ page, mockApi }) => {
    mockProductPage(mockApi, makeProduct(1))
    let calls = 0
    mockApi.on('POST', '/chat/send', () => { calls++; return ok({ id: 1 }) })

    await gotoHydrated(page, '/product/1')
    await main(page).getByRole('button', { name: 'Chat Penjual' }).first().click()
    const dialog = page.getByRole('dialog', { name: 'Kirim pesan ke penjual' })
    await dialog.getByPlaceholder('Tulis pesanmu untuk penjual disini...').fill('Masih ada stok kak?')
    await dialog.getByRole('button', { name: /Kirim/ }).last().click()

    await expect(page).toHaveURL(/\/login\?redirect=(\/|%2F)product(\/|%2F)1-produk-tes-1$/)
    expect(calls).toBe(0)
  })

  test('toko: kirim tanpa productId; tolakan BE tampil', async ({ page, mockApi }) => {
    mockApi.asRole('BUYER')
      .on('GET', '/merchant/get/10', ok(MERCHANT))
      .on('GET', '/products/merchant/10', ok(pageOf([makeProduct(8, { name: 'Akun Canva' })])))
    let raw = ''
    mockApi.on('POST', '/chat/send', (route) => { raw = route.request().postDataBuffer()?.toString('latin1') ?? ''; return fail(400, 'Tidak bisa chat ke toko sendiri') })

    await gotoHydrated(page, '/merchant/10')
    await main(page).getByRole('button', { name: 'Chat Penjual' }).first().click()
    const dialog = page.getByRole('dialog', { name: 'Kirim pesan ke penjual' })
    await dialog.getByPlaceholder('Tulis pesanmu untuk penjual disini...').fill('Halo, buka sampai jam berapa?')
    await dialog.getByRole('button', { name: /Kirim/ }).last().click()

    await expect(page.getByText('Tidak bisa chat ke toko sendiri').first()).toBeVisible()
    expect(field(raw, 'productId')).toBeNull()
    expect(field(raw, 'merchantId')).toBe('10')
    await expect(page).toHaveURL(/\/merchant\/10$/)
  })
})
