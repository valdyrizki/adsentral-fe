# CLAUDE.md

Panduan untuk Claude Code saat bekerja di repo ini.

## Prinsip kerja

Prinsip ini mengutamakan ketelitian daripada kecepatan. Untuk tugas sepele, pakai pertimbangan.

1. **Pikirkan dulu.** Nyatakan asumsi. Bila permintaan punya beberapa tafsir dengan hasil berbeda, atau ada yang belum jelas, tanyakan, jangan memilih diam-diam. Bila ada cara yang lebih sederhana, katakan dan bantah bila perlu.
2. **Utamakan kesederhanaan.** Tulis kode paling sedikit yang menyelesaikan masalah: tanpa fitur, konfigurasi, atau abstraksi sekali pakai yang tidak diminta, dan tanpa penanganan error untuk skenario yang mustahil. Penanganan `isStaleActionError` dan pencegahan klik ganda pada aksi pesanan atau uang bukan berlebihan.
3. **Ubah seperlunya.** Setiap baris yang berubah harus bisa ditelusuri ke permintaan. Jangan merapikan atau me-refactor kode di sekitarnya, dan ikuti gaya yang ada. Kode mati di luar tugas cukup dilaporkan; hapus hanya import, variabel, atau fungsi yang menjadi tidak terpakai karena perubahan sendiri.
4. **Kerja dengan target yang bisa diverifikasi.** Ubah tugas menjadi kriteria sukses: "tambah validasi" → tulis tes E2E input tidak valid lalu buat lulus; "refactor" → `npm run build` dan tes E2E terkait lulus sebelum dan sesudah. Untuk tugas beberapa langkah, tulis rencana singkat `langkah → cara verifikasi`.

## Commands

```bash
npm run dev        # Dev server di http://localhost:3000
npm run build      # Build produksi (SSR) — dipakai juga sebagai verifikasi
npm run preview    # Preview hasil build
npm run test:e2e   # Tes E2E Playwright (otomatis start nuxt dev :3100 + mock BE :3199)
npm run test:e2e:ui      # Playwright UI mode (debug interaktif)
npm run test:e2e:report  # Buka laporan HTML run terakhir
npx playwright test -g "login"   # Jalankan tes yang judulnya cocok
```

Belum ada lint/unit test. Verifikasi perubahan dengan `npm run build` (cek error TypeScript/template) dan `npm run test:e2e`; untuk perubahan UI jalankan juga `npm run dev` lalu cek di browser.

### Tes E2E (`tests/e2e/`)

- BE **tidak dipakai**. Request browser ke `/backend/*` dicegat fixture `mockApi` (`support/fixtures.ts`); request tanpa handler dibalas 404 dan dicatat di `mockApi.unhandled`. Request SSR diarahkan ke `support/mock-backend.mjs` (refresh 401, lainnya 503).
- Default fixture = pengunjung. `mockApi.asRole('SELLER')` mensimulasikan sesi aktif (refresh → token, profil, saldo, alerts). Daftarkan respons per tes dengan `mockApi.on('GET', '/path', ok(data))`; helper `ok`, `fail`, `emptyPage`, `makeUser`.
- Sebelum mengisi form/klik, buka halaman dengan `gotoHydrated(page, path)`. Klik sebelum hidrasi tidak memanggil handler Vue.
- Scope selector ke `getByRole('main')` (header punya tombol serupa). Teks toast muncul ganda (live region), jadi pakai `.first()`.
- Script Cloudflare Turnstile otomatis diganti stub di semua tes (fixture `turnstileStub`, `support/turnstile.ts`): widget memberi token `turnstile-token-<n>` sendiri; `manualTurnstile`/`solveTurnstile` untuk mengatur kapan token muncul, `blockTurnstileScript` untuk script gagal dimuat. Site key uji diisi di `playwright.config.ts`.
- Keranjang (`cart`, persist) disimpan di cookie. Isi lewat `seedCart(context, items)` dari `support/cart.ts`, beserta `makeProduct`, `makeBalance`, `PAYMENT_METHODS`.
- Bug/potensi masalah yang ditemukan saat menulis tes dicatat di `docs/test-findings.md` (diperbaiki setelah semua tes selesai).
- Spec yang ada: `auth.spec.ts` (login, guard rute), `checkout.spec.ts` (saldo, transfer manual, payment gateway + fee, voucher, sinkron keranjang, error BE), `payment.spec.ts` (daftar & detail pembayaran buyer, konfirmasi/tolak admin), `seller-order.spec.ts` (terima/tolak, kirim orderan, pengajuan batal), `transaction.spec.ts` (daftar & filter transaksi buyer, selesaikan/tolak pesanan, tangguhkan, ajukan & tarik pembatalan, penilaian, diskusi pesanan). `guarantee.spec.ts` (klaim garansi buyer, daftar/detail klaim, terima/tolak/kirim garansi seller). `withdrawal.spec.ts` (tarik dana & batal oleh seller, tandai selesai/tolak & detail anomali oleh admin). `admin-order.spec.ts` (daftar pesanan admin, cancel arbitrage, refund, selesaikan paksa, diskusi admin). `penalty.spec.ts` (CRUD & toggle penalty rule, kenakan/batalkan penalty & detail user oleh admin, status suspend enum BE, lepas suspend, riwayat & banner penalty buyer/seller). `balance.spec.ts` (riwayat & buat/batal deposit buyer, mutasi saldo, transfer saldo jualan ke belanja). `security.spec.ts` (rate limit & kunci akun di login/register/profil, batas password 72 byte, format foto verifikasi, URL file presigned 1 jam). `session.spec.ts` (refresh token & retry, 401 serentak, antrean refresh antar-tab, refresh gagal 400/401/403, ganti password tetap login). `forgot-password.spec.ts` (minta & konfirmasi kode reset, jawaban seragam, 429 per kasus). `admin-user.spec.ts` (daftar pengguna admin, buka kunci login, kode reset super admin). `admin-metrics.spec.ts` (metrik bulanan admin: kartu, rasio, rentang, error). `admin-verification-badge.spec.ts` (badge Verifikasi Akun). `admin-product-reason.spec.ts` (tolak/suspend produk dengan alasan wajib). `admin-product-status.spec.ts` (aksi status produk ditolak 409 karena status basi). `admin-product-list.spec.ts` (daftar & filter produk admin, setujui dari halaman review). `catalog.spec.ts` (beranda, detail produk & keranjang, alamat produk `/product/{id}-{slug}`, ulasan, kategori, toko, pencarian). `chat.spec.ts` (chat buyer, seller, admin). `notification.spec.ts` (notifikasi buyer/seller, kirim & broadcast admin). `finance.spec.ts` (ringkasan, kategori, jurnal, jurnal gagal admin). `master-data.spec.ts` (voucher, metode & channel bayar, tipe akun, kategori produk admin). `settings.spec.ts` (system settings admin, tautan dashboard). `profile.spec.ts` (profil buyer: tampil, ubah, ganti password, avatar). `admin-dashboard.spec.ts` (dashboard admin dari alerts & metrik). `admin-stock.spec.ts` (stok semua seller, badge ringkasan). `seller-dashboard.spec.ts` (ringkasan dashboard seller). `alerts.spec.ts` (badge null/99+, polling 45 detik buyer, 20 detik admin/seller). `alert-sound.spec.ts` (suara notifikasi admin/seller/pembeli: pemetaan, cadangan file, tombol on/off, satu tab, peringatan izin suara; `HTMLMediaElement.play` dan `navigator.userActivation` diganti lewat `addInitScript`; `page.clock` berlaku untuk seluruh context). `static-pages.spec.ts` (smoke halaman statis, Hubungi Kami, konten tanpa data contoh, favicon, logo sidebar admin/seller dan kliknya ke dashboard). `page-title.spec.ts` (judul tab browser; merah bila ada halaman tanpa `label` atau `useHead`). `panel-avatar.spec.ts` (foto/logo dan nama di kiri bawah sidebar panel). `user-avatar.spec.ts` (foto pembeli/logo toko atau inisial di pesanan dan chat admin). `seller-profile.spec.ts` (profil toko seller), `shop-holiday.spec.ts` (Mode Libur toko). `admin-product-view.spec.ts` (detail produk admin, estimasi fee). `admin-verification-revoke.spec.ts` (cabut verifikasi KTP). `admin-user-activate.spec.ts` (aktifkan kembali akun nonaktif). `admin-audit-log.spec.ts` (audit log super admin). `admin-seller-data.spec.ts` (garansi admin, detail seller, filter toko/user). `seller-product.spec.ts` (daftar, buat, edit, tangguhkan/aktifkan produk seller; field multipart dibaca dengan `formField`). `seller-stock.spec.ts` (daftar/filter/hapus stok, tambah satu item & konfirmasi duplikat, edit, akun massal cek `dryRun` → simpan, banyak file). `verification.spec.ts` (verifikasi KTP seller, review admin, daftar toko). `bank-account.spec.ts` (rekening bank seller). `admin-unprocessed-payment.spec.ts` (pembayaran tidak terproses). `register-logout.spec.ts` (register & logout). `captcha.spec.ts` (Cloudflare Turnstile di register & lupa password). `mobile-layout.spec.ts` (tata letak 412 px: daftar & detail pesanan, banner penalty; `test.use({ viewport })` + cek elemen di dalam layar). Data payment & transaksi: `support/payment.ts` (`makePayment`, `makeTx`). Error berkode BE: `failCode(status, message, { code, retryAfterSeconds })`.
- Bug yang sudah diketahui tapi belum diperbaiki: tandai tesnya dengan `test.fail()` + rujukan ID temuan, lalu hapus anotasinya setelah diperbaiki. Pastikan dulu (jalankan tanpa anotasi) bahwa tes gagal karena bugnya, bukan karena selector.
  Cara cepat: salin spec ke `tests/e2e/tmp-verify.spec.ts` dengan `sed 's/^  test\.fail(/  test(/'` (atau hapus baris `test.fail()`), jalankan dengan `-g "F-"`, cek pesan gagalnya, lalu hapus file sementara itu.
- Tes `test.fail` yang mengecek "sesuatu TIDAK muncul" rawan lolos palsu (`toHaveCount(0)` langsung lolos sebelum elemen sempat muncul). Tunggu dulu (`waitForTimeout`) baru hitung.
- Jika Playwright gagal start dengan "Another Nuxt dev server is already running" padahal tidak ada server (lock basi, PID sudah dipakai proses lain), jalankan dengan `NUXT_IGNORE_LOCK=1 npx playwright test`.

## Review kritis sebelum melapor selesai

Wajib untuk perubahan yang menyentuh uang (checkout, saldo, withdrawal), status, hak akses, kontrak API, atau data sensitif. Review diff sendiri dengan tujuan mencari alasan terkuat perubahan ini belum layak rilis. Anggap bisa gagal sampai ada bukti sebaliknya; kode yang hanya benar di jalur sukses adalah kelemahan nyata.

Periksa berurutan:

- **Hak akses:** `role-guard`, daftar rute di `auth-redirect`, menu per peran. Guard FE hanya mengatur tampilan; jangan mengandalkannya sebagai pengaman data.
- **Uang dan data:** nominal, fee, atau voucher yang berbeda dari perhitungan BE; kredensial atau token yang tersimpan, tercatat di log, atau ikut terkirim ke klien lewat SSR.
- **Kegagalan sebagian:** klik ganda atau retry pada mutasi, respons error setelah aksi sebagian berhasil, refresh token yang gagal, state yang tidak dimuat ulang setelah aksi.
- **Konkurensi:** status basi saat BE sudah berubah (403/409 lewat `isStaleActionError`), respons lama menimpa yang baru, polling badge, stok keranjang yang berubah sebelum checkout.
- **Kondisi tepi:** data kosong, null, loading, timeout, BE gangguan, dan hasil SSR yang berbeda dari klien (hydration).
- **Kontrak dan versi:** `types/` dan `composables/api/` sesuai `openapi.yaml`; status baru belum punya label di `*StatusBadge`; mock E2E lulus padahal berbeda dari BE asli; kompatibilitas dengan BE yang sedang berjalan.
- **Keamanan tampilan:** HTML dari user wajib lewat `isomorphic-dompurify` sebelum dirender.
- **Keterlacakan:** error yang tertelan tanpa toast atau pesan yang jelas bagi user.

Aturan temuan:

- Laporkan hanya yang material, tanpa komentar gaya atau penamaan.
- Tiap temuan memuat `file:baris`, apa yang bisa salah, kenapa jalur itu rentan, dampaknya, dan perbaikan konkret.
- Dasarkan pada kode atau output tool. Tandai bila hanya inferensi, dan cek `docs/domain-glossary.md` serta dokumen BE terkait sebelum menyebut perilaku janggal sebagai bug.
- Satu temuan kuat lebih baik daripada banyak temuan lemah. Bila tidak ada temuan, katakan aman.

## Environment

File `.env` (tidak di-commit):

```
NUXT_PUBLIC_API_BASE=/backend            # default; semua request FE lewat proxy /backend
NUXT_PUBLIC_BACKEND_URL=http://<host>:8080   # target devProxy (/backend → <url>/api) & URL file/gambar
NUXT_BACKEND_INTERNAL_URL=http://adsentral-be-dev:8080  # target proxy server di Docker; WAJIB URL jaringan Docker internal, bukan domain publik
NUXT_PUBLIC_TURNSTILE_SITE_KEY=           # site key Cloudflare Turnstile (daftar, login & lupa password, BE EP02-22); kosong di dev = widget tidak tampil; setting publik TURNSTILE_BYPASS=true juga menyembunyikannya (useCaptchaRequired)
```

Proxy `/backend/* → <BE>/api/*` ada dua: `nitro.devProxy` (dev, dengan cookie rewrite ke localhost) dan `server/middleware/proxy.ts` (runtime/Docker, memakai `runtimeConfig.backendInternalUrl`). Proxy runtime meneruskan `X-Forwarded-For` (rantai masuk + IP peer); BE memakainya untuk rate limit per IP dan hanya mempercayainya dari alamat internal, jadi lewat domain publik semua user berbagi satu kuota. Deploy lewat `Dockerfile` + `docker-compose.yml` (network eksternal `proxy`). Image dibangun di VPS (RAM ±4 GB, dipakai juga BE dan DB): `Dockerfile` membatasi heap build 2048 MB, dan itu hanya cukup karena sourcemap server production dimatikan dan JSON ikon dieksternalkan (`icon.serverBundle.externalizeIconsJson`) di `nuxt.config.ts`. Menambah koleksi ikon, menyalakan sourcemap server, atau dependensi server besar = ukur ulang build di container Linux berbatas RAM (2026-12-13: RSS puncak ±2,1 GB). Staging `https://dev.adsentral.com` memakai `docker-compose-staging.yml` (proxy tetap ke `adsentral-be-staging`; langkah pasang di repo BE `docs/ops/deployment.md` §9.1).

## Arsitektur

Nuxt 4 (Vue 3, SSR) + Nuxt UI 4 + Pinia. Frontend marketplace akun digital dengan peran **buyer**, **SELLER**, **ADMIN**, **SUPER_ADMIN**. Backend terpisah (repo lain); FE hanya konsumen API.

### Struktur `app/`

- `pages/` — routing berbasis file. Area: `admin/` (layout `admin`), `seller/` (layout `seller`), selebihnya buyer/publik (layout `default`). Halaman statis: `tentang-kami`, `karir`, `syarat-ketentuan`, `kebijakan-privasi`, `pusat-bantuan`, `panduan-*`, `hubungi-kami`, `blog`.
- `layouts/` — `default.vue`, `admin.vue`, `seller.vue`. Menu sidebar admin/seller (beserta badge) didefinisikan di layout masing-masing.
- `composables/api/` — satu file per domain (`useXxxApi`), **semua HTTP call ada di sini**.
- `composables/` — composable UI: `useConfirm` (dialog konfirmasi global), `useAlertsPolling`, `useTxListFilters`, `usePaymentNow`, `useStockDuplicateCheck`, `useAccountTypes`.
- `stores/` — `auth`, `alerts`, `balance`, `cart`, `category`, `merchant` (legacy), `payment-method`, `system-setting`.
- `types/` — interface request/response, dikelompokkan per domain (`types/<domain>/XxxResponse.ts`). Wrapper standar: `WebResponse<T>` dan `PageResponse<T>`.
- `components/app/` — komponen layout & shared (Header, Sidebar, `ConfirmDialog`, `TransactionStatusBadge`, `PaymentStatusBadge`, `CopyButton`, `LoadingSkeleton`, …). `components/form/` — modal/form (penalty, refund, reject, arbitrase, garansi, withdrawal, `RichTextEditor` berbasis TipTap). `components/stock/` — input & status stok akun. `components/seller/`, `components/verification/`, `components/bank-account/`, `components/u/` (`InputCurrency`, `PaymentMethodSelector`).
- `utils/` (auto-import) — `apiError.ts`, `pendingCountBadge.ts`, `txStatusFilter.ts`, `paymentDeadline.ts`, `txConfirmDeadline.ts`, `walletSource.ts`, `imageUrl.ts`, `slug.ts`, `productPath.ts` (alamat halaman produk `/product/123-akun-ml-epic`, PL-08), `sellerOrderSummary.ts`, `password.ts` (validasi password baru: 8 karakter–72 byte).
- `helper/` — `imageHelper.ts` (validasi gambar: maks 5 MB, JPG/PNG/WEBP, maks 1500×1500), `stockAccountHelper.ts`, `stringHelper.ts`.
- `plugins/auth-init.client.ts` — restore sesi saat load (lihat Autentikasi).

### API layer

`composables/api/useApi.ts` membuat instance `$fetch` dengan:
- `baseURL` = `runtimeConfig.public.apiBase` (`/backend`), `credentials: 'include'`
- header **`X-API-TOKEN`** berisi access token dari auth store (bukan `Authorization: Bearer`)
- 401 `TOKEN_EXPIRED` → `authStore.refresh()` (single-flight dalam tab, Web Locks antar-tab) lalu retry sekali dan hasil retry dikembalikan ke pemanggil; 401 lain atau refresh gagal → `clearAuth()` + toast "Sesi berakhir" + redirect `/login` (kecuali di halaman publik). Jangan pindahkan logika ini ke hook `onResponseError`: nilai baliknya diabaikan ofetch.

Pola composable domain (contoh nyata: `voucher.ts`):

```ts
export const useXxxApi = () => {
  const api = useApi()
  const fetchAll = async (params?: { page?: number; size?: number; keyword?: string }) => {
    const res = await api<WebResponse<PageResponse<XxxResponse>>>('/admin/xxx', { query: { page: params?.page ?? 0, size: params?.size ?? 20 } })
    if (res.status !== 'success') throw new Error(res.message)
    return res.data!
  }
  return { fetchAll }
}
```

- Path API **tanpa** prefix `/api` (proxy yang menambahkannya). Pagination 0-based.
- Di halaman/komponen: GET memakai `useAsyncData(key, () => xxxApi.fetch...())`; mutasi memanggil fungsi composable langsung. Jangan memanggil `$fetch` mentah dari halaman.
- Error: tampilkan pesan BE dengan `apiErrorMessage(err, 'fallback')` lewat `useToast()`. `useApi` sudah memasang pesan BE ke `err.message`/`err.statusMessage` (status, `data`, `response` tetap), jadi kode lama yang menampilkan salah satunya ikut benar. Untuk aksi pesanan/pembayaran, `isStaleActionError(err)` (403/409) berarti status sudah berubah di BE → tampilkan pesan lalu reload data, jangan retry. `rethrowApiError` tersedia untuk `.catch()`.

### Autentikasi & otorisasi

- Access token **hanya di memori** (`stores/auth.ts`, tanpa persist). Refresh token ada di cookie HttpOnly.
- `plugins/auth-init.client.ts`: saat load memanggil `POST /user/refresh` → set token → `loadUserProfile()` + `balanceStore.loadBalance()` → `setInitialized()`. Middleware wajib menunggu `authStore.isInitializing`.
- Getter peran: `isAuthenticated`, `isSeller`, `isAdmin`, `isSuperAdmin`, `isAnyAdmin`.
- `middleware/role-guard.global.ts`: `/seller*` butuh SELLER, `/admin*` butuh ADMIN/SUPER_ADMIN, `/superadmin*` butuh SUPER_ADMIN.
- `middleware/auth-redirect.global.ts`: user login dilarang ke `/login`, `/register`, `/forgot-password`; `/transaction`, `/balance`, `/profile`, `/chat`, `/payment` butuh login. **Halaman buyer baru yang butuh login harus ditambahkan ke daftar ini.**

### Badge / alerts

Angka badge sidebar & header berasal dari satu sumber: `stores/alerts.ts` (`GET /admin/alerts`, `/seller/alerts`, `/alerts`), di-poll oleh `useAlertsPolling(scope)` di tiap layout: buyer tiap 45 detik (berhenti saat tab tersembunyi), admin & seller tiap 20 detik dan tetap jalan di latar belakang demi suara notifikasi. Field `null` = gagal/belum dimuat → badge disembunyikan. Setelah aksi yang mengubah hitungan, panggil `useAlertsStore().refresh()`. Helper tampilan di `utils/pendingCountBadge.ts` (`pendingCountBadge`, `countBadge`, `sumKnownCounts`, `withCollapsedChips`). Menambah badge baru = field baru di `types/AlertsResponse.ts` + menu di layout.

Suara notifikasi admin, seller & pembeli: `useAlertSound(scope)` di layout memutar suara saat angka badge naik. Pemetaan field → file `public/sounds/<nama>.mp3` ada di `utils/alertSound.ts` (file belum ada → `notifikasi.mp3` → bip; maks 3 suara per putaran; chat maks sekali per menit). Pembeli sengaja hanya `chat-baru` + `notifikasi` dan hanya berbunyi saat tab terlihat (polling pembeli berhenti di latar belakang; keputusan pemilik 2026-12-13). Browser menolak suara sampai halaman diklik sekali sejak dibuka/di-refresh: selama itu `needsInteraction` true dan `AppAlertSoundButton` tampil sebagai peringatan kuning "Klik untuk suara" dengan ikon kursor-klik, bukan speaker dicoret yang terbaca "mati" (kliknya membuka izin, bukan mematikan); `navigator.userActivation` dipalsukan di tes karena Playwright selalu menganggap halaman sudah diklik. Bila beberapa tab terbuka, hanya pemegang Web Lock yang berbunyi; tab baru ikut antre setelah diklik, tab yang ditolak browser melepas giliran, dan tab pembeli diam selama lock panel seller dipegang tab lain. Tombol on/off: `AppAlertSoundButton` (kendali lewat inject dari layout) di navbar admin/seller (slot `#right`; `UDashboardNavbar` Nuxt UI 4 tidak punya slot `#actions`, lihat F-93) dan header pembeli desktop; di HP pembeli saklarnya di drawer (`AppSidebar`). Pilihannya disimpan di `localStorage`. File suara dibuat dengan ElevenLabs (suara "Nara - Clear, Professional", model `eleven_v4`, flow "Adsentral - suara notifikasi admin & seller"); suara baru sebaiknya memakai suara yang sama.

### State

Hanya `cart` dan `merchant` yang memakai `persist: true`. Store lain dimuat ulang dari API. Cart mendukung multi-merchant dan sinkron stok ke BE sebelum checkout.

### UI

- Nuxt UI 4 (`UButton`, `UModal`, `UTable`, `UBadge`, `NavigationMenu`, dst.), Tailwind v4 via `assets/css/main.css` (`@import "tailwindcss"`, `@nuxt/ui`, typography). Warna tema di `app.config.ts` (primary `brand` teal, secondary/neutral `navy`, info `navy` shade 700 = biru baja #284A6E); skala warnanya di `main.css` sesuai palet Navy/Teal `docs/Adsentral-Canvas-Desain.pdf`. Pakai `primary-*`/`navy-*`, jangan `blue-*`/`sky-*`/`teal-*` bawaan Tailwind. Color mode dimatikan. Favicon (`public/favicon.svg`, `favicon.ico`, `apple-touch-icon.png`; tautan di `app.head` `nuxt.config.ts`) memakai simbol logo final dari PDF yang sama; ubah ketiganya bersamaan. Logo di halaman: `<AppLogo>` (header, mengecil di HP) atau `<AppLogo small>` (footer; sidebar admin/seller dengan `subtitle` dan `symbol-only` saat diciutkan, dibungkus `ULink` ke dashboard panelnya); simbol besar di hero beranda (`AppHero`) juga memakainya. Warnanya mengikuti class teks: `text-white` di latar navy, `text-navy-900` di latar putih; wordmark Public Sans 800 dimuat lewat `fonts` di `nuxt.config.ts`.
- Ikon: Iconify (`i-lucide-*`, `i-heroicons-*`, `i-mdi-*`, …) — koleksi yang dibundel ada di `nuxt.config.ts`.
- Konfirmasi aksi: `useConfirm()`, bukan `window.confirm`.
- Mata uang: `components/u/InputCurrency` / `v-money3`; masking: `maska`; tanggal: `dayjs`; HTML dari user disanitasi dengan `isomorphic-dompurify`.

## Docs

Baca sesuai kebutuhan sebelum mengerjakan fitur terkait:

- `docs/domain-glossary.md` — istilah bisnis, daftar status & alurnya (transaksi, garansi, stok, payment, withdrawal, penalty), batas waktu otomatis, aktor tiap aksi. **Baca ini sebelum menyentuh logika status.**
- `docs/api-map.md` — peta endpoint BE → fungsi composable → halaman/komponen pemakai, per domain. Pakai untuk mencari lokasi fitur sebelum grep.
- `docs/test-progress.md` — checklist lengkap modul/fungsi yang harus dites E2E beserta statusnya. Perbarui setiap menambah tes.
- `docs/conventions.md` — resep (fitur CRUD admin, badge menu), pola halaman list/aksi/modal, dan daftar komponen & helper yang wajib dipakai ulang. **Baca sebelum membuat halaman atau komponen baru.**

## Konvensi

- Semua teks UI, pesan toast, dan komentar kode dalam **Bahasa Indonesia**.
- Status dari BE dikirim sebagai string (UPPER_SNAKE_CASE); label & warna badge status didefinisikan di komponen `*StatusBadge` terkait — pakai ulang, jangan buat mapping baru.
- Field response BE memakai `snake_case`; ikuti apa adanya di interface `types/`.
- Fitur baru umumnya: type di `types/<domain>/` → fungsi di `composables/api/<domain>.ts` → halaman di `pages/` → menu di layout (+ badge bila perlu).
- Saat menambah/mengubah status, aturan bisnis, atau batas waktu, perbarui `docs/domain-glossary.md` di commit yang sama. Begitu juga `docs/api-map.md` saat menambah/mengubah endpoint atau pemakainya.
- Halaman legal (`/syarat-ketentuan`, `/kebijakan-privasi`, `/kebijakan-refund-garansi`, `/produk-terlarang`) merender `app/legal/*.md`, salinan draf repo BE `docs/legal`: **jangan diedit tangan**, perbarui draf BE lalu `node scripts/sync-legal.mjs "<repo BE>/docs/legal"`. Isian `[NAMA BADAN USAHA]` dst. dan banner Draf diatur di `app/legal/config.ts`; teks SLA CS lewat komponen `AppSlaNote` (EP08-05). FAQ `/pusat-bantuan`, `/panduan-belanja`, `/panduan-berjualan` ditulis tangan: angka dan alurnya wajib sesuai draf legal; ubah fee/timer/alur → perbarui juga halaman ini (`tests/e2e/help-pages.spec.ts`).
- Pesan commit dalam Bahasa Indonesia: judul ringkasan per fitur, body berisi poin per fitur.
