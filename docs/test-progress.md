# Progres Pengujian E2E

Daftar lengkap modul, halaman, dan fungsi yang perlu dites E2E (Playwright, `tests/e2e/`), beserta statusnya.
Sumber daftar: semua halaman di `app/pages/` dan semua fungsi di `docs/api-map.md`.
Detail bug ada di `docs/test-findings.md` (ID `F-xx`).

**Legenda**

| Simbol | Arti |
|---|---|
| ✅ | Sudah dites, lolos |
| 🐞 | Sudah dites, ada bug yang diketahui (`test.fail` + ID temuan) |
| ⬜ | Belum dites |
| ➖ | Tidak perlu E2E khusus (halaman statis / tidak dipakai di UI) |

Prioritas untuk yang belum dites: **P1** (alur uang/status, wajib), **P2** (fitur utama pendukung), **P3** (tampilan/admin jarang dipakai).

Saat menambah tes: ubah status di sini, perbarui ringkasan, dan catat bug baru di `docs/test-findings.md`.

---

## Ringkasan

| # | Modul | Spec | Status | Prioritas sisa | Catatan |
|---|---|---|---|---|---|
| 1 | Auth: login & guard rute | `auth.spec.ts`, `session.spec.ts`, `register-logout.spec.ts` | ✅ | — | F-01 (kredensial bocor ke URL) sudah diperbaiki. F-02 selesai (tanpa peringatan hydration di `/login`). `/guarantee` & `/penalty` wajib login (F-19 selesai). Area `/admin/**` & `/seller/**` tidak dirender di server sehingga kerangka panel tidak terlihat sebelum 403 (F-112). |
| 2 | Profil buyer | `profile.spec.ts` | ✅ | — | Label password lama (F-56), username diabaikan BE (F-57), HP/alamat tak bisa dikosongkan (F-58), format avatar (F-59), gagal muat (F-60), autocomplete password (F-76). |
| 3 | Katalog publik (beranda, kategori, produk, merchant, pencarian) | `catalog.spec.ts` | ✅ | — | Data katalog dimuat di klien (`server: false`), cukup `mockApi`. Ulasan produk tidak pernah dimuat (F-44, selesai). |
| 4 | Keranjang & checkout | `checkout.spec.ts` | ✅ | — | F-03 & F-04 selesai (saldo dibandingkan dengan total termasuk biaya aplikasi). Ubah qty, hapus item, multi-toko, voucher dicek ulang (F-72). |
| 5 | Pembayaran buyer | `payment.spec.ts` | ✅ | — | F-05 (nominal transfer = total tagihan) & F-08 (keterangan deposit PAID/EXPIRED) selesai. Batalkan checkout transfer manual (F-103). Daftar `/payment`: nominal subtotal (F-61), label status (F-62), ganti per halaman (F-63). Payment orang lain/tidak ada → halaman 403 "Anda tidak dapat mengakses halaman ini" (F-111). |
| 6 | Transaksi buyer | `transaction.spec.ts` | ✅ | — | F-11, F-17, F-18 selesai. Tarik pengajuan batal lewat konfirmasi (F-12). Pesanan orang lain/tidak ada → halaman 403 (F-111). |
| 7 | Garansi (buyer & seller) | `guarantee.spec.ts` | ✅ | — | F-21 selesai (`GuaranteeStatusBadge`). |
| 8 | Saldo, deposit & transfer | `balance.spec.ts` | ✅ | — | F-20, F-33, F-34 selesai. |
| 9 | Penalty (buyer, seller, admin) | `penalty.spec.ts` | ✅ | — | F-29–F-32 selesai (`/admin/penalty-user` dihapus, rule sesuai peran user). Status suspend memakai enum BE `SUSPENDED`/`PERMANENT_SUSPENDED` (F-77); tombol Lepas Suspend (T-54 BE). Label Penjual/Pembeli di rule form Kenakan Penalty (F-109). |
| 10 | Pesanan seller | `seller-order.spec.ts` | ✅ | — | F-10 & F-11 selesai. Ajukan arbitrase, kirim via file, kiriman otomatis dari stok. Pesanan toko lain → halaman 403 (F-111). |
| 11 | Penarikan dana & rekening bank seller | `withdrawal.spec.ts`, `bank-account.spec.ts` | 🐞 | — | `WD_FEE` diam-diam jatuh ke Rp 2.500 (F-23). |
| 12 | Produk seller | `seller-product.spec.ts` | ✅ | — | Teks menyesatkan (F-37), Edit produk SUSPEND (F-73), estimasi fee seller terverifikasi (F-75). |
| 13 | Stok seller | `seller-stock.spec.ts` | ✅ | — | Import CSV, detail & tambah ulang RETURNED. F-38 selesai (hitungan dari `GET /stock/my/summary`). |
| 14 | Verifikasi seller & daftar merchant | `verification.spec.ts`, `security.spec.ts`, `verification-photos-purged.spec.ts` | ✅ | — | F-40 selesai. |
| 15 | Dashboard & profil toko seller | `seller-dashboard.spec.ts`, `seller-profile.spec.ts` | ✅ | — | Dashboard: ringkasan dari endpoint, error per kartu, kartu Status Penalty Akun memakai poin terbaru dari `/user/penalty/stat` (F-102). Profil toko: field multipart, format logo (F-74). Riwayat penalty di `penalty.spec.ts`. |
| 16 | Pesanan admin (arbitrase, refund) | `admin-order.spec.ts` | ✅ | — | F-27 & F-28 selesai. Dashboard admin di `admin-dashboard.spec.ts` (F-69). |
| 17 | Pembayaran admin | `payment.spec.ts`, `admin-unprocessed-payment.spec.ts` | ✅ | — | F-06 ditutup (sesuai BE), F-07 selesai. |
| 18 | Penarikan dana admin | `withdrawal.spec.ts` | ✅ | — | F-22 & F-23 selesai (kartu statistik dari `GET /admin/withdrawal/summary`, biaya admin dari data penarikan). |
| 19 | Produk & stok admin (review, suspend) | `admin-product-reason.spec.ts`, `admin-product-status.spec.ts`, `admin-product-list.spec.ts`, `admin-product-view.spec.ts` | ✅ | — | F-42 selesai. Detail produk (F-75). `/admin/stock` di `admin-stock.spec.ts` (F-70). Halaman create/edit admin dihapus (F-43). |
| 20 | Verifikasi seller (admin) | `verification.spec.ts`, `admin-verification-revoke.spec.ts`, `admin-verification-badge.spec.ts` | ✅ | — | F-39 selesai. |
| 21 | Master data admin (kategori, tipe akun, voucher, metode/channel bayar) | `master-data.spec.ts` | ✅ | — | Status `SUSPENDED` vs enum BE `SUSPEND` di voucher (F-50) & metode pembayaran (F-51). Suspend kategori lewat Edit oleh ADMIN biasa (F-52, disengaja). |
| 22 | Keuangan admin (ringkasan, jurnal, kategori, failed journal) | `finance.spec.ts`, `admin-metrics.spec.ts` | ✅ | — | Total per kategori kini dari `category.balance` BE (F-48, termasuk perbaikan race condition di BE). Kategori otomatis di form jurnal (F-49). |
| 23 | System settings | `settings.spec.ts` | ✅ | — | Tautan dashboard ke salinan chat (F-53), default publik (F-54), gagal muat tampak kosong (F-55); key duplikat kini 409 di BE. |
| 24 | Chat (buyer, seller, admin) | `chat.spec.ts` | ✅ | — | Admin memakai endpoint percakapan seller. Pantau Chat admin (`/admin/chat-monitor`, hanya baca, BE EP06-13): cari, label Pembeli/Penjual, urut lama → baru, muat pesan lama, tanpa kotak kirim, error BE tampil. Pesan hilang saat gagal kirim (F-45, selesai). Chat dari halaman produk & toko (`ChatModalBuyer`) di `catalog.spec.ts`. |
| 25 | Notifikasi (buyer, seller, admin, broadcast) | `notification.spec.ts` | ✅ | — | Tipe broadcast tidak dikenal BE (F-46) & tandai semua tidak memperbarui daftar buyer (F-47), keduanya selesai. Kolom URL Tindakan di broadcast (F-106). |
| 26 | Badge/alerts sidebar & header, suara notifikasi admin/seller | `alerts.spec.ts`, `alert-sound.spec.ts` | ✅ | — | Null/0 disembunyikan, 99+, polling buyer 45 detik & jeda saat tab tersembunyi, admin/seller 20 detik & tetap jalan. Refresh setelah aksi di payment & withdrawal. Suara per badge yang naik (maks 3, umum hanya bila tidak ada suara khusus, chat sekali per menit), file belum ada → `notifikasi.mp3`, tombol on/off tersimpan, hanya satu tab berbunyi. Peringatan "Klik untuk suara" saat halaman belum diklik / suara ditolak browser. Pembeli: chat + umum hanya saat tab terlihat, saklar di drawer HP, diam bila panel seller terbuka di tab lain. |
| 28 | Pengguna admin: daftar & buka kunci login | `admin-user.spec.ts` | ✅ | — | Tombol hanya untuk `locked_until` di masa depan; alasan ≥ 5 karakter; `LOGIN_NOT_LOCKED` menutup modal & memuat ulang; akun ADMIN/SUPER_ADMIN hanya bisa dibuka super admin; 403 BE tampil di modal. |
| 29 | Super admin: kode reset password | `admin-user.spec.ts` | ✅ | — | Tombol hanya untuk super admin; alasan ≥ 5 karakter dikirim ter-trim; kode tampil lalu hilang saat modal ditutup; `NO_ACTIVE_RESET_CODE` memberi petunjuk di modal. |
| 30 | Super admin: pencairan refund tunai | `admin-user.spec.ts` | ✅ | — | Tombol hanya untuk super admin; nominal & catatan wajib; konfirmasi sebelum potong; body `{ amount, notes }`; sisa saldo tampil; error BE tampil di modal (EP04-16); klik ganda hanya satu request; 409 `DUPLICATE_PAYOUT` tampil sebagai peringatan. |
| 30a | Super admin: tambah admin (CS) | `admin-user.spec.ts` | ✅ | — | Tombol Tambah Admin hanya untuk super admin; alasan ≥ 10 karakter dicek di FE tanpa request; body ter-trim tanpa field opsional kosong; password sementara tampil sekali lalu hilang saat modal ditutup (form kosong lagi); daftar dimuat ulang; 400 BE (email terdaftar) tampil di modal dan form tetap terisi. |
| 31 | Admin: aktifkan kembali akun nonaktif (EP06-06) | `admin-user-activate.spec.ts` | ✅ | — | Label "Nonaktif (oleh pemilik)" dari `account_status = DEACTIVATED`; tombol Aktifkan + alasan ≥ 10 karakter (body `{ reason }` ter-trim) lalu daftar dimuat ulang; tombol disembunyikan untuk akun ADMIN/SUPER_ADMIN bila bukan super admin; 409 `ACCOUNT_NOT_DEACTIVATED` → peringatan, modal ditutup, daftar dimuat ulang. |
| 32 | Super admin: audit log aksi admin (EP06-05) | `admin-audit-log.spec.ts` | ✅ | — | Pelaku, aksi, dan detail payload tampil; filter aksi (huruf besar), email pelaku, ID user target dikirim sebagai query; menu hanya untuk super admin. |
| 33 | Admin: data seller (EP06-08) | `admin-seller-data.spec.ts` | ✅ | — | `/admin/guarantee` dengan filter status/toko (`?merchant_id=`)/transaksi; Detail di `/admin/users`: mutasi saldo, ringkasan seller + tautan produk/stok/garansi/withdrawal berfilter, rekening nomor penuh; `/admin/product?merchant_id=` dan `/admin/withdrawal?user_id=` mengirim filter dan menampilkan label filter. |
| 34 | Tata letak layar HP 412 px (F-84 laporan UAT BE, F-85 … F-89, F-94) | `mobile-layout.spec.ts` | ✅ | — | Daftar transaksi tanpa geser horizontal (status & Chat Penjual terlihat); baris tombol detail pesanan pembeli, seller, dan admin tidak terpotong (ID transaksi panjang); banner peringatan penalty tidak menyempit (grup tombol turun ke baris kedua); kotak "Tidak ada kategori" di beranda tetap di dalam card (F-85); menu drawer: tanpa Buat Merchant/Logout/Saldo Belanja untuk pengunjung, Dashboard Admin tanpa Saldo Belanja untuk ADMIN/SUPER_ADMIN (F-86, juga menu Profil desktop di `admin-dashboard.spec.ts`), tombol ☰ bukan warna `info` dan `--ui-info` = #284A6E (F-87), item tidak terpotong di 412/360 px (F-89); bar filter 17 halaman daftar admin: jumlah per halaman, Refresh, dan tombol aksi sebaris di 360 px (F-88, daftar `ADMIN_BARS`); kartu `/category` tidak bertumpuk atau keluar latar di 360/412 px (F-94); hero beranda di 360 px: kedua tombol sebaris, kotak logo disembunyikan. |
| 35 | Tata letak layar HP 412 px: halaman seller dan pembeli (F-90, F-92) | `mobile-seller.spec.ts`, `mobile-buyer.spec.ts`, `mobile-chat.spec.ts` | ✅ | — | Form buat/edit produk, profil, dan Buat Merchant satu kolom selebar layar dengan kotak unggah di dalam layar; status dan tombol Terima/Tolak daftar pesanan seller terlihat; Refresh detail pembayaran tidak terdorong keluar; tombol balasan cepat chat pembeli, seller, dan admin utuh di dalam kartu; keranjang: kuantitas, catatan, dan tombol hapus rata kanan sejajar header, ketukan di tepi tombol hapus tetap menghapus (F-92). |
| 36 | Tata letak layar HP 412 px: detail produk dan stok admin (F-91) | `mobile-admin.spec.ts` | ✅ | — | Field detail produk admin satu kolom selebar layar (tidak terjepit oleh `col-span-2` tanpa prefix); di stok admin dengan filter toko, Refresh dan Reset tidak melar dan badge filter terlihat utuh. |
| 27 | Halaman statis | `static-pages.spec.ts`, `help-pages.spec.ts`, `legal.spec.ts` | ✅ | — | SLA & jam CS (F-66), muat sebagian (F-67), konten contoh & kontak hardcoded (F-71), favicon, logo Adsentral di sidebar admin/seller (klik ke dashboard). |
| 37 | Judul tab browser (F-95) | `page-title.spec.ts` | ✅ | — | Setiap halaman punya judul (cek file `pages/`), judul ada di HTML dari server dan kata kunci pencarian di-escape, judul per area (pembeli, seller, admin), nama produk/toko, berganti saat pindah menu, halaman 403 role-guard (F-113). |
| 38 | Mode Libur toko (PL-04 tahap 1, BE T-72) | `shop-holiday.spec.ts` | ✅ | — | Detail produk toko libur: "Toko Sedang Libur", tombol beli hilang, Chat Penjual tetap ada; toko buka: tombol beli tampil; halaman toko libur: keterangan libur, produk tetap tampil. Seller disuspend penalti (`is_suspended`): detail produk "Toko Sedang Ditangguhkan" tanpa tombol beli, halaman toko berketerangan sama (F-110). |
| 39 | Bagian produk beranda (PL-04 tahap 2) | `catalog.spec.ts`, `mobile-layout.spec.ts` | ✅ | — | Terlaris, Rekomendasi, Baru Ditambahkan berurutan dari `/products/home`; bagian kosong tidak tampil; semua kosong: keterangan; di 360 px judul dan Lihat Semua tetap di dalam card. Lihat Semua membuka daftar semua produk di `/category` (F-97); panah daftar kategori di dalam card (F-98). Mock: `homeSections()` di `support/fixtures.ts`. |
| 40 | Foto dan nama di sidebar panel (F-96) | `panel-avatar.spec.ts` | ✅ | — | Admin tanpa foto: inisial; dengan foto: foto tampil; seller: logo toko, inisial bila file logo hilang; foto/nama baru dari `/profile` langsung tampil tanpa refresh. |
| 41 | Foto pengguna di pesanan dan chat admin (F-99, F-100) | `user-avatar.spec.ts` | ✅ | — | Detail pesanan pembeli/seller/admin: foto pembeli dan logo toko, inisial bila kosong, admin selalu inisial; daftar transaksi pembeli; chat admin (daftar dan header); tidak ada gambar dari situs luar; tanpa titik hijau dan "Aktif" palsu di pesanan, ketiga chat, dan logo toko di detail produk (F-100). |
| 42 | Nama ikon (F-101) | `icons.spec.ts` | ✅ | — | Semua nama ikon `i-…` di `app/` ada di koleksi yang dibundel (cek file, tanpa browser). |

Total saat ini: **653 tes** di 60 spec, tanpa tes `test.fail` (semua bug yang punya tes sudah diperbaiki) (2026-12-30, tampilan dashboard, pembayaran, dan penalti (F-114 sampai F-117): 5 tes baru; `admin-dashboard`, `seller-dashboard`, `payment`, `penalty`, `mobile-*`, `page-title`, `static-pages`, `settings` 155 lulus terhadap build produksi. Sebelumnya 2026-12-29, penanda kontak juga mengenali huruf mirip angka seperti `o8I8283888I2` dan "wawa" + nomor: 16 kasus baru di `admin-product-contact.spec.ts`, 7 merah di kode lama; `admin-product-*`, `mobile-admin`, `security` 74 lulus terhadap build produksi. Sebelumnya hari yang sama, penanda nomor HP/WA/email di review produk admin: 29 tes baru `admin-product-contact.spec.ts`, termasuk peringatan di dialog Setujui; `admin-product-*`, `mobile-admin`, `mobile-layout`, `security`, `catalog`, `page-title`, `icons` 137 lulus terhadap build produksi. Sebelumnya hari yang sama, judul tab halaman 403 role-guard (F-113): 2 tes baru `page-title.spec.ts`; `page-title`, `auth`, `payment`, `transaction`, `seller-order` 120 lulus. Sebelumnya 2026-12-26, status withdrawal `PROCESSING` + Mulai Transfer massal: 4 tes baru `withdrawal.spec.ts`, 5 tes lama disesuaikan; spec itu 21 lulus, spec terkait (`admin-seller-data`, `alerts`, `admin-dashboard`, `alert-sound`, `page-title`, `mobile-layout`, `balance`, `admin-audit-log`, `static-pages`) 97 lulus. Sebelumnya 2026-12-25, Pantau Chat admin (BE EP06-13): 3 tes baru `chat.spec.ts`; spec yang menyentuh layout admin, legal, dan ikon (`chat`, `legal`, `icons`, `page-title`, `mobile-admin`, `static-pages`, `panel-avatar`) 46 lulus. Sebelumnya 2026-12-24, halaman akses ditolak untuk pesanan/pembayaran orang lain (F-111) dan panel admin/seller tanpa render server (F-112): 7 tes baru (`transaction.spec.ts` 2, `seller-order.spec.ts` 1, `payment.spec.ts` 2 menggantikan 1 tes lama ditambah 1, `auth.spec.ts` 2); `page-title.spec.ts` kini me-mock data pesanan karena detail tanpa data menjadi halaman 403. Suite penuh 591 lulus; 3 tes judul tab yang gagal karena itu diperbaiki lalu spec-nya 8 lulus. Sebelumnya 2026-12-24, alamat produk `/product/{id}-{slug}` (PL-08): 4 tes baru `catalog.spec.ts`, 7 pengecekan tautan produk disesuaikan; suite penuh 587 lulus. Sebelumnya 2026-12-24, toko yang ditangguhkan di halaman produk & toko (F-110): 2 tes baru `shop-holiday.spec.ts`; spec yang membuka halaman produk atau toko (`catalog`, `mobile-buyer`, `page-title`, `shop-holiday`, `user-avatar`, `verification`, `checkout`) 97 lulus. Sebelumnya 2026-12-23, label Penjual/Pembeli di form Kenakan Penalty (F-109): 1 tes baru `penalty.spec.ts`, spec itu 31 lulus, tes penalty di `mobile-layout.spec.ts` 3 lulus. Sebelumnya 2026-12-22, URL Tindakan di broadcast (F-106): 1 tes baru `notification.spec.ts`, spec itu 8 lulus. Sebelumnya 2026-12-22, Turnstile di login (BE EP02-22): 4 tes baru `captcha.spec.ts`, tes "submit sebelum hidrasi" di `auth.spec.ts` kini mengirim form langsung karena tombol Masuk menunggu token; spec yang memakai form login 162 lulus. Sebelumnya 2026-12-21, saklar darurat `TURNSTILE_BYPASS`: 2 tes baru `captcha.spec.ts`, terkait 38 lulus. Sebelumnya 2026-12-21, Cloudflare Turnstile di daftar & lupa password (BE EP02-22): 9 tes baru `captcha.spec.ts`, stub script Cloudflare otomatis di semua tes; suite penuh 573 lulus. Sebelumnya 2026-12-21, diskusi ditutup sebelum dibayar (F-104): 1 tes baru masing-masing di `transaction.spec.ts`, `seller-order.spec.ts`, `admin-order.spec.ts`; spec itu + `mobile-buyer`, `mobile-seller`, `mobile-admin`, `chat` 89 lulus. Sebelumnya 2026-12-20, batalkan checkout transfer manual (F-103): 2 tes baru `payment.spec.ts`; `payment`, `balance`, `transaction`, `admin-unprocessed-payment`, `checkout` 83 lulus, `mobile-layout` 40 lulus. Sebelumnya 2026-12-20, poin aktif di dashboard seller (F-102): 3 tes baru `seller-dashboard.spec.ts`; spec yang membuka dashboard seller atau menampilkan poin penalty (`seller-dashboard`, `mobile-layout`, `penalty`, `auth`, `page-title`, `static-pages`, `panel-avatar`, `mobile-seller`) 127 lulus, 1 tes `page-title` gagal navigasi `ERR_ABORTED` lalu lulus saat spec diulang. Sebelumnya 2026-12-17, status online palsu (F-100): 8 tes baru `user-avatar.spec.ts`; suite penuh 556 lulus. Sebelumnya 2026-12-17, foto pengguna di pesanan dan chat admin (F-99): 8 tes baru `user-avatar.spec.ts`; suite penuh 548 lulus. Sebelumnya 2026-12-17, foto di sidebar panel (F-96): 5 tes baru `panel-avatar.spec.ts`; suite penuh sebelum digabung dengan F-97/F-98: 531 lulus, 2 tes `withdrawal.spec.ts` terhenti karena browser tes crash dan lulus saat spec diulang; sesudah digabung, build dan 125 tes terkait lulus. Juga 1 tes `icons.spec.ts` (nama ikon ada di koleksi yang dibundel). Sebelumnya 2026-12-17, Lihat Semua & panah kategori (F-97, F-98): 2 tes baru `catalog.spec.ts`, 4 tes baru `mobile-layout.spec.ts`; suite penuh 534 lulus. Sebelumnya 2026-12-16, bagian produk beranda (PL-04 tahap 2): `catalog.spec.ts` dan `mobile-layout.spec.ts`; suite penuh 528 lulus. Sebelumnya 2026-12-16, Mode Libur & produk beranda: 4 tes baru `shop-holiday.spec.ts`, `admin-dashboard.spec.ts` memeriksa Total Produk dari `/products/all`; suite penuh 524 lulus. Sebelumnya 2026-12-16, judul tab browser (F-95): 8 tes baru `page-title.spec.ts`; suite penuh 518 lulus sebelum digabung dengan hero beranda, sesudahnya `page-title` + `catalog` + `mobile-layout` + `static-pages` lulus. Sebelumnya 2026-12-16, hero beranda: 1 tes baru `catalog.spec.ts`, 1 tes baru `mobile-layout.spec.ts`; spec yang membuka beranda (`catalog`, `mobile-layout`, `static-pages`, `admin-dashboard`, `auth`, `delete-account`, `register-logout`, `checkout`) 114 lulus. Sebelumnya 2026-12-16, kartu `/category` di HP (F-94): 2 tes baru `mobile-layout.spec.ts`; `mobile-layout` + `catalog` 53 lulus. Sebelumnya 2026-12-16, klik logo sidebar admin/seller ke dashboard: 2 tes baru `static-pages.spec.ts`; suite penuh 508 lulus. Sebelumnya 2026-12-16, logo sidebar admin/seller: 2 tes baru `static-pages.spec.ts`; suite penuh 506 lulus. Sebelumnya 2026-12-15, favicon dan logo header/footer: 1 tes baru `static-pages.spec.ts`, 1 tes baru `mobile-layout.spec.ts` (header pengunjung 360 px, merah di header lama: 397 px); suite penuh 504 lulus. Sebelumnya 2026-12-13, suara pembeli & peringatan izin suara: 5 tes baru `alert-sound.spec.ts`; suite penuh 501 lulus, 1 tes multi-tab gagal karena lock tab yang ditutup belum dilepas browser, lalu tes multi-tab menunggu perpindahan lock (`lockState`) dan `alert-sound` + `alerts` lulus 4× berturut-turut. Sebelumnya 2026-12-13, suara notifikasi: 5 tes `alert-sound.spec.ts` + 1 tes polling admin/seller di `alerts.spec.ts`; suite penuh 496 lulus, 1 tes `forgot-password.spec.ts` gagal navigasi `ERR_ABORTED` karena server dev tersendat dan lulus saat spec diulang. Sebelumnya 2026-12-12: suite penuh 487 lulus; sesudahnya 2 tes chat HP dipindah ke `mobile-chat.spec.ts` dan 1 tes chat admin ditambah, spec HP + `chat.spec.ts` lulus; 2026-12-13: 2 tes `mobile-admin.spec.ts` ditambah, spec admin terkait + `mobile-layout.spec.ts` lulus; 1 tes keranjang HP ditambah ke `mobile-buyer.spec.ts`, spec HP + `checkout.spec.ts` lulus).

---

## 1. Auth — `auth.spec.ts`

| Skenario | Status | Catatan |
|---|---|---|
| Form login tampil untuk pengunjung | ✅ | |
| Validasi email tidak valid tanpa memanggil API | ✅ | |
| Submit sebelum hidrasi tidak membocorkan kredensial ke URL | ✅ | F-01 (sudah diperbaiki) |
| Kredensial salah → toast gagal | ✅ | |
| Login sukses per role → diarahkan ke dashboard masing-masing | ✅ | |
| Pengunjung ke rute terlindungi → `/login` | ✅ | `/guarantee`, `/penalty`, `/merchant/create` (F-19, F-40) |
| User login tidak bisa buka `/login` | ✅ | |
| Buyer ditolak masuk `/admin*` dan `/seller*` | ✅ | |
| Tanpa peringatan hydration/definePageMeta di `/login` | ✅ | F-02 (selesai) |
| Register (`registerUser`): tombol nonaktif tanpa S&K, body + `accepted_terms`, validasi email & konfirmasi password, error email terpakai | ✅ | `register-logout.spec.ts` |
| Logout (`/user/logout`): sesi dibersihkan, redirect, rute seller tertutup lagi; BE gagal tetap logout | ✅ | `register-logout.spec.ts` |
| Refresh token: 401 `TOKEN_EXPIRED` → refresh → retry sekali, hasil retry sampai ke pemanggil | ✅ | `session.spec.ts` |
| 401 serentak → satu refresh; dua tab → refresh diantrekan (Web Locks) | ✅ | `session.spec.ts`; tes dua tab menunggu hidrasi kedua tab dan `test.slow()` (dulu flaky saat suite paralel, 2026-12-03) |
| Refresh gagal (400/401/403) → `clearAuth()`, redirect `/login` + pesan "Sesi berakhir", tanpa loop | ✅ | `session.spec.ts` |
| Forgot password: halaman `/forgot-password` (lihat baris "Lupa password" di bawah) | ✅ | `forgot-password.spec.ts` |
| Login 429 `RATE_LIMITED`: pesan, tombol dikunci + hitung mundur, tanpa auto-retry | ✅ | `security.spec.ts` |
| Login 403 `ACCOUNT_LOCKED`: pesan, hitung mundur, link lupa kata sandi | ✅ | `security.spec.ts` |
| Tombol login aktif lagi setelah hitung mundur habis | ✅ | `security.spec.ts` |
| Register 429 `RATE_LIMITED` | ✅ | `security.spec.ts` |
| Lupa password: minta kode → pesan netral + WA admin, 429 `RATE_LIMITED`, email tidak valid; kode benar → password tampil, 400 di bawah input kode, 429 tanpa kode → hubungi admin, 429 `RATE_LIMITED`; link dari login | ✅ | `forgot-password.spec.ts` |
| Password baru maks 72 byte: register 73 karakter & ganti password 80 byte ditolak di klien, 72 byte `é` dikirim utuh, pesan 400 BE tetap tampil, login tidak dibatasi | ✅ | `security.spec.ts` |
| Cloudflare Turnstile (BE EP02-22) di register, login & lupa password: tombol menunggu token, `captcha_token` terkirim, widget di-reset setelah error apa pun dan percobaan kedua membawa token baru, 400 `CAPTCHA_INVALID`, 503 `CAPTCHA_UNAVAILABLE`, script gagal dimuat, error-callback membuang token; konfirmasi kode tanpa token, widget dipasang lagi di "Minta kode baru"; login gagal menampilkan pesan BE untuk `CAPTCHA_INVALID`/`CAPTCHA_UNAVAILABLE`, bukan "password salah"; `TURNSTILE_BYPASS` = `true`: widget tidak tampil dan daftar/login/minta kode tanpa `captcha_token` | ✅ | `captcha.spec.ts` |
| Foto verifikasi seller: `accept` JPG/PNG/WEBP, 400 `FILE_MUST_BE_IMAGE` tampil sebagai "Foto harus berformat JPG, PNG, atau WEBP." | ✅ | `security.spec.ts` |

## 2. Profil buyer — `pages/profile`

| Skenario | Status |
|---|---|
| Profil tampil (`fetchMe`), gagal muat | ✅ |
| Ubah profil (`updateProfile`): validasi, body multipart, kosongkan HP/alamat, ganti password, avatar, error BE | ✅ |
| Ganti password 403 `ACCOUNT_LOCKED`: pesan tampil, tidak logout (`security.spec.ts`) | ✅ |
| Ganti password sukses: tetap login, pesan perangkat lain dikeluarkan, isian dikosongkan (`session.spec.ts`) | ✅ |
| Label profil dan menu akun berbahasa Indonesia ("Info Akun", "Riwayat Pesanan", "Pengaturan") | ✅ |

## 3. Katalog publik

| Halaman / fungsi | Status | Catatan |
|---|---|---|
| Beranda `/`: hero ("Jelajahi produk" menggulir ke `#produk`, "Cara beli" ke `/panduan-belanja`), bagian produk Terlaris/Rekomendasi/Baru Ditambahkan (`fetchHomeProducts`), preview kategori, belum ada produk, error BE | ✅ | |
| `/category/[id]` (`fetchProductsByCategoryId`), kosong; `/category`: semua produk, pilih kategori, Hapus filter, kosong | ✅ | |
| `/product/[id]`: detail, ulasan & filter rating, jumlah & rata-rata ulasan dari produk, balasan penjual (`seller_reply`), tambah ke keranjang (cookie), Beli Sekarang, batas stok, info merchant (juga saat halaman dibuka langsung) | ✅ | F-44 (selesai), T-65 BE (selesai), F-82 laporan UAT BE (selesai) |
| Alamat produk `/product/{id}-{slug}` (PL-08): tautan memakai nama (aksen/emoji dibuang); alamat lama `/product/1` dan slug lama diganti (replace, query tetap) tanpa memuat ulang produk; `canonical`; Beli Sekarang tetap ke `/cart` walau penggantian alamat masih berjalan (manifest ditahan); parameter tanpa ID → tidak ditemukan | ✅ | PL-08 BE |
| `/merchant/[id]`: profil toko & produk (`fetchMerchantById`, `fetchProductsByMerchantId`) | ✅ | |
| `/search`: kata kunci, kosong | ✅ | Urutan (sort) belum |
| Produk habis/nonaktif tidak bisa ditambah ke keranjang; AUTO stok 0 tetap bisa | ✅ | |

## 4. Keranjang & checkout — `checkout.spec.ts`

| Skenario | Status | Catatan |
|---|---|---|
| Checkout pakai saldo (`createTransaction`) → daftar transaksi | ✅ | |
| Akun admin: checkout nonaktif, tanpa ikon keranjang di header | ✅ | EP04-09 |
| Saldo kurang (termasuk biaya aplikasi) → tombol checkout nonaktif; saldo dimuat ulang → tombol ikut berubah | ✅ | F-03, F-04 (selesai) |
| Transfer manual → halaman pembayaran | ✅ | |
| Payment gateway: channel & biaya | ✅ | |
| Voucher valid (`checkVoucher`) / tidak valid | ✅ | |
| Sinkron stok (`getProductsByIds`): produk nonaktif, harga berubah, qty dikurangi | ✅ | |
| Checkout gagal di BE → pesan & keranjang tetap | ✅ | |
| Pengunjung tidak bisa checkout | ✅ | |
| Daftar voucher publik (`fetchPublicVouchers`): format diskon, pilih/lepas, tolakan BE | ✅ | F-68 (format Rupiah) |
| Ubah qty / hapus item / keranjang multi-merchant; voucher dicek ulang | ✅ | F-72 |
| Keranjang kosong: pesan kosong tanpa rincian biaya; kolom "Catatan untuk penjual"; dialog checkout menyebut total dan metode bayar | ✅ | observasi S4 laporan UAT BE |

## 5. Pembayaran buyer — `payment.spec.ts`

| Skenario | Status | Catatan |
|---|---|---|
| Detail transfer manual: rincian, rekening, countdown, WhatsApp, nominal = total tagihan | ✅ | F-05 (selesai) |
| Batas bayar lewat / `expired_at` null | ✅ | |
| Payment gateway: kode bayar, QR, tombol bayar | ✅ | |
| Sudah dibayar: instruksi disembunyikan; deposit PAID/EXPIRED berketerangan | ✅ | F-08 (selesai) |
| Batalkan deposit + 409 | ✅ | |
| Batalkan checkout transfer manual (`/payment/cancel`), semua pesanan ikut batal; Tripay & sudah dibayar tanpa tombol | ✅ | F-103 (selesai) |
| Payment tidak ditemukan | ✅ | |
| Daftar pembayaran `/payment` (`fetchMyPayments`): total tagihan, status, batas bayar, cari, pagination | ✅ | F-61, F-62, F-63 |
| Upload bukti bayar (`uploadPaymentProof`) | ➖ | Belum dipakai di UI |

## 6. Transaksi buyer — `transaction.spec.ts`

| Skenario | Status | Catatan |
|---|---|---|
| Daftar, tombol bayar UNPAID | ✅ | |
| Filter status dari URL & pencarian ID | ✅ | F-18 (selesai) |
| Status ditolak BE (400) → filter kembali "Semua" | ✅ | |
| Tombol daftar: tanpa placeholder, "Tangguhkan" ke detail | ✅ | F-16 (selesai) |
| Tombol aksi sesuai status | ✅ | |
| `UNPAID`: kotak pesan diganti keterangan diskusi dibuka setelah pembayaran | ✅ | F-104 (selesai) |
| Selesaikan pesanan (`fetchAcceptOrder`) + 409 | ✅ | |
| Tolak hasil kiriman (`fetchRejectOrder`) | ✅ | |
| Ajukan arbitrase (`fetchArbitrageRequest`) | ✅ | |
| Ajukan & tarik pembatalan | ✅ | |
| Kirim penilaian (`fetchCreateReview`) | ✅ | |
| Edit penilaian (`fetchUpdateReview`): form terisi, simpan tanpa ubah tidak menimpa | ✅ | F-17 (selesai) |
| Batas ubah penilaian (`editable_until`, 30 hari): form ubah disembunyikan, keterangan batas tampil; masih dalam batas tetap tampil | ✅ | BE 2026-12-03 |
| Countdown UNPAID tanpa / dengan `expired_at` | ✅ | F-11 (selesai) |
| Diskusi order sisi buyer: tampil per peran, kirim pesan + file, pesan kosong, tolakan BE, pesan baru di halaman terakhir, gagal muat | ✅ | F-64, F-65 (juga di seller & admin) |

## 7. Garansi — `guarantee.spec.ts`

| Skenario | Status | Catatan |
|---|---|---|
| Ajukan klaim: validasi, body, status | ✅ | |
| Klaim ditolak BE | ✅ | F-20 (selesai) |
| Masa garansi habis / produk tanpa garansi | ✅ | |
| Garansi DONE: balasan & file pengganti | ✅ | |
| File garansi presigned: URL berlaku dibuka langsung; kedaluwarsa → "memuat ulang" + URL baru; tetap kedaluwarsa → tidak membuka error R2 | ✅ | `security.spec.ts` |
| Daftar → detail klaim buyer | ✅ | F-21 (selesai) |
| `/guarantee` tanpa login | ✅ | F-19 (selesai) |
| Seller: daftar + countdown review | ✅ | |
| Seller: terima / tolak klaim | ✅ | |
| Seller: terima klaim basi (409) | ✅ | F-20 (selesai) |
| Seller: kirim garansi manual & via stok | ✅ | |

## 8. Saldo, deposit & transfer — `balance.spec.ts`

| Skenario | Status | Catatan |
|---|---|---|
| Saldo, riwayat deposit, mutasi saldo | ✅ | |
| Deposit payment gateway / transfer manual | ✅ | |
| Deposit: metode pertama terpilih otomatis | ✅ | F-33 (selesai) |
| Deposit ditolak BE (400) | ✅ | F-20 (selesai) |
| Batalkan deposit / batal basi (409) | ✅ | F-20 (selesai) |
| Riwayat deposit & mutasi saldo gagal dimuat | ✅ | F-34 (selesai) |
| Pengunjung → `/login` | ✅ | |
| Transfer saldo jualan ke belanja: validasi, body, kartu saldo | ✅ | |
| Catatan kosong tidak dikirim / saldo 0 → tombol nonaktif | ✅ | |
| Transfer ditolak BE | ✅ | F-20 (selesai) |

## 9. Penalty — `penalty.spec.ts`

| Skenario | Status | Catatan |
|---|---|---|
| Rule: daftar, tambah, edit, nonaktifkan | ✅ | |
| Rule: normalisasi ID, edit dibatalkan | ✅ | F-29 (selesai) |
| Rule: ID duplikat (409) | ✅ | F-20 (selesai) |
| Manage: daftar user, kenakan penalty, batalkan penalty | ✅ | |
| Manage: filter "Semua", label WARNING | ✅ | F-30 (selesai) |
| Manage: header slideover basi, riwayat gagal dimuat | ✅ | F-31 (selesai) |
| Buyer: banner & riwayat; seller: riwayat | ✅ | |
| Kenakan penalty: rule sesuai peran user (`/admin/penalty-user` dihapus) | ✅ | F-32 (selesai) |
| Kenakan penalty: rule otomatis (`AUTO`) hanya tampil untuk super admin | ✅ | BE menolak 403 untuk admin biasa |
| Kenakan penalty: rule bernama sama ("Kalah arbitrase/sengketa") dibedakan label Penjual/Pembeli | ✅ | F-109 (selesai) |
| Status `SUSPENDED`/`PERMANENT_SUSPENDED` dari BE: label daftar & slideover, kartu Disuspend/Permanen, filter, banner buyer, dashboard seller | ✅ | F-77 (selesai) |
| Lepas suspend: tombol hanya saat tersuspend, alasan wajib, body tanpa/dengan `points` (0-7), daftar dimuat ulang, error BE di modal, klik ganda satu request | ✅ | T-54 (BE) |
| Penalty dibatalkan admin (`cancelled_at`) berlabel "Dibatalkan admin", bukan "Kedaluwarsa"; kartu "Tidak Aktif" | ✅ | observasi S4 laporan UAT BE |

## 10. Pesanan seller — `seller-order.spec.ts`

| Skenario | Status | Catatan |
|---|---|---|
| Daftar: terima/tolak, countdown, filter | ✅ | |
| Tolak basi (409) | ✅ | |
| Detail: terima (+409), tolak (+409 menutup modal) | ✅ | F-13 (selesai) |
| `UNPAID`: kotak pesan diganti keterangan diskusi dibuka setelah pembayaran | ✅ | F-104 (selesai) |
| Kirim orderan → DELIVERED, kirim pesan | ✅ | F-14 (selesai di EP04-03) |
| Tombol "Kirim Orderan" per status (PAID/IN_PROGRESS/REJECT/ARBITRAGE saja) | ✅ | EP04-03 |
| Pesan kosong | ✅ | F-10 (selesai) |
| Setujui / tolak pengajuan batal lewat dialog konfirmasi | ✅ | F-12 (selesai) |
| Countdown pengajuan batal dari `cancel_requested_at` | ✅ | EP04-04 |
| PAID tanpa tombol "Batalkan" placeholder | ✅ | F-09 (selesai) |
| Countdown UNPAID tanpa `expired_at` | ✅ | F-11 (selesai) |
| Seller ajukan arbitrase (`fetchArbitrageRequest`) | ✅ | |
| Kirim orderan via file / stok otomatis | ✅ | |
| Batas ubah penilaian seller (`editable_until`, 30 hari): form ubah disembunyikan setelah batas | ✅ | BE 2026-12-03 |

## 11. Penarikan dana & rekening bank seller — `withdrawal.spec.ts`

| Skenario | Status | Catatan |
|---|---|---|
| Kartu saldo & riwayat penarikan | ✅ | |
| Rincian dana tertahan (escrow / penarikan) + fallback BE lama | ✅ | EP04-07 |
| Ajukan penarikan: validasi, biaya, body; ditolak BE | ✅ | F-23 dicatat |
| Belum ada rekening → form nonaktif | ✅ | |
| Batalkan penarikan / batal basi (409) | ✅ | F-20 (selesai) |
| Penarikan `PROCESSING`: label Sedang Ditransfer, tanpa tombol Batalkan, form menolak pengajuan baru; batal ditolak BE (400) karena CS sudah mulai transfer | ✅ | 2026-12-26 |
| `/seller/bank-account`: tambah (404 = belum ada), ubah dengan data lama, badge cocok nama KTP, validasi | ✅ | `bank-account.spec.ts` |
| Rekening bank: pesan BE saat simpan ditolak, gagal muat (500) | ✅ | F-41 (selesai) |

## 12. Produk seller — `pages/seller/product/*`

| Skenario | Status |
|---|---|
| Daftar produk + ringkasan (`fetchMyProduct`, `fetchProductSummary`), keterangan & aksi per status, pencarian | ✅ |
| Buat produk (`createProduct`): validasi wajib, slug, estimasi pendapatan `TRX_FEE`, multipart MANUAL/STOCKING, wajib konfigurasi AUTO, tolak banner bukan gambar | ✅ |
| Edit produk (`fetchMyProductById`, `updateProduct`): form terisi, PATCH multipart, produk tidak ditemukan | ✅ (AUTO: F-36 selesai) |
| Aktifkan / tangguhkan produk, daftar & ringkasan dimuat ulang | ✅ |
| Produk ditolak (NONACTIVE) / SUSPEND: arahan & aksi dibatasi (alasan hanya di notifikasi) | ✅ F-73 |

## 13. Stok seller — `pages/seller/stock/*`, `components/stock/*`

| Skenario | Status |
|---|---|
| Daftar stok (`getMyAllStockItems`): hitungan status, tautan transaksi, aksi hanya item ACTIVE, filter akun/status, reset | ✅ |
| Tambah stok satuan (`addProductStockItem`): pilih produk STOCKING, tombol nonaktif bila kosong, multipart akun + catatan, UID dari nama file, 409 `ACCOUNT_DUPLICATE_SENT` → konfirmasi + `allowDuplicate`, 409 `ACCOUNT_DUPLICATE_ACTIVE` | ✅ |
| Edit item (`updateProductStockItem`): hanya field berubah, 409 item sudah terkirim → muat ulang | ✅ |
| Bulk akun: cek `dryRun` lalu simpan, pilihan per baris & `on_duplicate`, data berubah → cek ulang, baris INVALID, `STOCK_CHECK_OUTDATED` | ✅ |
| Bulk file: mode biasa per file; mode UID dari nama file (cek kirim nama saja, simpan + `onDuplicates` berpasangan) | ✅ |
| Hapus satu / bulk delete stok (item dilewati, 403 pesan BE & pilihan dipertahankan) | ✅ |

## 14. Verifikasi seller & daftar merchant

| Skenario | Status |
|---|---|
| `/merchant/create`: daftar jadi seller (`registerMerchant`, FormData), nama < 5 karakter, logo wajib, GIF ditolak, pesan BE, wajib login | ✅ |
| `/seller/verification`: UNVERIFIED (termasuk setelah dicabut), validasi form, multipart tanpa agama, foto bukan gambar, pesan BE, REJECTED + Submit Ulang, PENDING, VERIFIED | ✅ |
| `/seller/verification/history` | ✅ |

## 15. Dashboard & profil toko seller

| Skenario | Status |
|---|---|
| `/seller/dashboard`: ringkasan order/produk/keuangan, kartu Status Penalty Akun (F-102), banner penalty, grafik pendapatan (F-114) | ✅ `seller-dashboard.spec.ts` (penalty di `penalty.spec.ts`) |
| `/seller/profile`: ubah merchant (`updateMerchant`) | ✅ `seller-profile.spec.ts` (F-74) |

## 16. Pesanan admin — `admin-order.spec.ts`

| Skenario | Status | Catatan |
|---|---|---|
| Daftar: filter ARBITRAGE dari badge, link detail, semua status, "Semua Status" tanpa parameter | ✅ | F-28 (selesai) |
| Error daftar | ✅ | F-26 (pesan BE) |
| Cancel arbitrage, refund, selesaikan paksa, refund 409 | ✅ | |
| `UNPAID`: kotak pesan diganti keterangan diskusi dibuka setelah pembayaran | ✅ | F-104 (selesai) |
| Refund 400: modal tetap terbuka dengan pesan BE | ✅ | F-24 (selesai) |
| Tombol refund/selesaikan hanya saat `ARBITRAGE` | ✅ | F-25 selesai (EP04-02) |
| Diskusi admin: kirim pesan / pesan kosong | ✅ | F-27 (selesai) |
| `/admin/dashboard`: statistik & ringkasan | ✅ `admin-dashboard.spec.ts` | F-69, F-114, F-116 |

## 17. Pembayaran admin

| Skenario | Status | Catatan |
|---|---|---|
| Tombol konfirmasi hanya untuk UNPAID manual/deposit | ✅ | |
| Konfirmasi dari daftar + 409; tolak dari detail; batal di dialog | ✅ | F-06 (ditutup) |
| Filter "Semua Status" | ✅ | F-07 (selesai) |
| `/admin/payments/unprocessed`: tab status, normalisasi camelCase, detail RESOLVED, tandai selesai (catatan wajib, ter-trim), 409 → muat ulang, error muat; kolom Pembeli; Kembalikan ke Saldo hanya super admin (pembeli + nominal di dialog, catatan wajib ter-trim, 409 → muat ulang) (F-80) | ✅ | `admin-unprocessed-payment.spec.ts` |

## 18. Penarikan dana admin — `withdrawal.spec.ts`

| Skenario | Status | Catatan |
|---|---|---|
| Daftar: estimasi pakai `WD_FEE`, filter | ✅ | F-23 dicatat |
| Tandai selesai / tolak; selesai basi (409) | ✅ | F-20 (selesai) |
| Mulai Transfer massal (centang semua yang menunggu, konfirmasi, body `{ ids }`, yang dilewati dilaporkan) dan dari detail; Tandai Selesai hanya untuk `PROCESSING`; peringatan saat menolak yang sedang ditransfer | ✅ | 2026-12-26 |
| Tandai selesai: referensi transfer wajib, body `{ admin_notes }` (daftar & detail); referensi tampil untuk COMPLETED | ✅ | F-78 (selesai) |
| Detail: peringatan anomali (tanpa deposit, `amount` penarikan), biaya admin COMPLETED | ✅ | F-22 (selesai) |

## 19. Produk & stok admin

| Skenario | Status |
|---|---|
| `/admin/product`: daftar, pencarian, filter status ("Semua Status" tanpa parameter), filter toko dari URL | ✅ `admin-product-list.spec.ts` (F-42 selesai) |
| `/admin/product/review`: nomor HP, WA, dan email di nama/deskripsi ditandai (`utils/contactHighlight.ts`) | ✅ `admin-product-contact.spec.ts` |
| `/admin/product/review`: tolak dengan alasan wajib (≥ 10 karakter, body `{ reason }`) | ✅ `admin-product-reason.spec.ts` |
| `/admin/product`: suspend dengan alasan wajib, pesan error BE tampil dan dialog tetap terbuka | ✅ `admin-product-reason.spec.ts` |
| Aktifkan/suspend ditolak 409 (status basi, EP06-03): pesan BE tampil, dialog ditutup, daftar dimuat ulang | ✅ `admin-product-status.spec.ts` |
| `/admin/product/review`: hanya REVIEW, setujui lewat konfirmasi, daftar dimuat ulang | ✅ `admin-product-list.spec.ts` |
| `/admin/product/view/[id]` | ✅ `admin-product-view.spec.ts` (F-75, deskripsi disanitasi F-81), kontak ditandai `admin-product-contact.spec.ts` |
| `/admin/product/create`, `edit` | ✅ dihapus (F-43), rute 404 di `admin-product-view.spec.ts` |
| `/admin/stock`: daftar stok semua seller, filter, badge ringkasan | ✅ `admin-stock.spec.ts` (F-70) |

## 20. Verifikasi seller (admin)

| Skenario | Status |
|---|---|
| `/admin/verification`: daftar default PENDING, filter status & email | ✅ |
| Detail: setujui / tolak (alasan wajib, ter-trim) / edit user terverifikasi (NIK kosong tidak dikirim) / cabut | ✅ |

## 21. Master data admin

| Halaman | Skenario | Status |
|---|---|---|
| `/admin/category` | Suspend: terkunci untuk ADMIN, SUPER_ADMIN dengan konfirmasi | ✅ (tambah/edit belum) |
| `/admin/account-type` | Tipe default tanpa tombol ubah, tambah (nama di-trim) + pesan duplikat BE | ✅ |
| `/admin/voucher` | Filter status (F-50), tambah persen + pesan BE, suspend/aktifkan | ✅ (edit & validasi tanggal belum) |
| `/admin/payment-method` | Filter Suspended, edit status (F-51) | ✅ (tambah & toggle belum) |
| `/admin/payment-channel` | Sinkron Tripay, edit fee | ✅ |

## 22. Keuangan admin — `pages/admin/finance/*`

| Skenario | Status |
|---|---|
| Ringkasan & saldo (`fetchSummary`, `fetchBalance`) | ✅ |
| Metrik bulanan (`fetchMonthlyMetrics`): kartu + perubahan, rincian & rasio, ganti rentang, error BE | ✅ `admin-metrics.spec.ts` |
| Kategori: tambah, nominal saldo dari BE | ✅ (edit/toggle belum) |
| Jurnal: daftar (void dicoret, SYSTEM tanpa Void), kategori form tanpa otomatis, void dengan alasan | ✅ (simpan jurnal baru belum) |
| Failed journal: catat ulang, abaikan (catatan wajib), pesan BE | ✅ |

## 23. System settings — `pages/admin/settings/*`

| Skenario | Status |
|---|---|
| Tambah (default privat, pesan duplikat BE), edit (key terkunci), hapus dengan konfirmasi, gagal muat | ✅ |
| Setting publik dipakai FE (biaya aplikasi, `WD_FEE`, kontak) | Sebagian (tersirat di checkout & withdrawal) |

## 24. Chat

| Skenario | Status |
|---|---|
| Buyer `/chat`: daftar percakapan, buka, kirim pesan (body multipart), tombol nonaktif saat kosong, gagal kirim | ✅ |
| Chat dari halaman produk / merchant (`ChatModalBuyer`); sesudah kirim `/chat?conversation=<id>` membuka percakapannya | ✅ `catalog.spec.ts` |
| Chat Pembeli dari detail pesanan seller (`ChatModalSeller`); sesudah kirim `/seller/chat?conversation=<id>` membuka percakapannya | ✅ `seller-order.spec.ts` |
| Seller `/seller/chat`, admin `/admin/chat`: balas, gagal kirim | ✅ |
| Admin `/admin/chat-monitor` (Pantau Chat): semua percakapan, cari pembeli/toko, buka tanpa kotak kirim, muat pesan lama, error BE | ✅ |

## 25. Notifikasi

| Skenario | Status |
|---|---|
| Buyer: daftar, tandai dibaca, tandai semua dibaca, error; seller: daftar | ✅ |
| Admin: kirim notifikasi ke user (validasi, cari user, body) & broadcast (tipe sesuai enum BE, pesan BE, URL Tindakan di-trim dan kosong = `null` (F-106)) | ✅ |

## 26. Badge / alerts

| Skenario | Status |
|---|---|
| Badge sidebar admin/seller & header buyer dari `/admin/alerts`, `/seller/alerts`, `/alerts` | Sebagian (refresh setelah aksi sudah dicek di payment & withdrawal) |
| Badge Verifikasi Akun (`pending_verifications`), null disembunyikan | ✅ `admin-verification-badge.spec.ts` |
| Cabut verifikasi aktif dengan alasan; tombol Cabut/Edit hanya untuk `active_verification`; 404 tampil + muat ulang (EP06-07) | ✅ `admin-verification-revoke.spec.ts` |
| Field `null` → badge disembunyikan; polling 45 detik (buyer), 20 detik tanpa jeda tab tersembunyi (admin/seller) | ✅ `alerts.spec.ts` |
| Suara notifikasi admin/seller/pembeli: pemetaan per badge, prioritas maks 3, cadangan file, jeda chat, tombol on/off, satu tab (Web Lock), peringatan izin suara, pembeli hanya saat tab terlihat | ✅ `alert-sound.spec.ts` |

## 27. Halaman statis

`tentang-kami`, `karir`, `syarat-ketentuan`, `kebijakan-privasi`, `pusat-bantuan`, `panduan-belanja`, `panduan-berjualan`, `hubungi-kami` (pakai `fetchPublicSystemSettingByGroup`), `blog`.
Smoke test + isi `hubungi-kami`, Tentang Kami, Blog, Karir — ✅ `static-pages.spec.ts`.

---

## Urutan pengerjaan yang disarankan

1. **P1:** selesai 2026-11-19 (produk & stok seller, verifikasi seller + admin, daftar toko, rekening bank, unprocessed payment, register/logout, daftar & review produk admin).
2. **P2:** ~~katalog publik~~, ~~chat~~, ~~notifikasi~~, ~~keuangan admin~~, ~~master data admin~~, ~~system settings~~, ~~profil~~, ~~`/payment`~~, ~~diskusi buyer~~, ~~keranjang, arbitrase & kiriman seller, produk ditolak/suspend, profil toko, detail produk admin, chat produk, stok (CSV, RETURNED)~~ (selesai).
3. **P3:** ~~dashboard~~, ~~`/admin/stock`~~, ~~polling badge~~, ~~smoke test halaman statis~~ (selesai).
