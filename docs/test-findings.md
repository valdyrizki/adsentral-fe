# Temuan Pengujian E2E

Daftar bug dan potensi masalah yang ditemukan saat menulis tes Playwright (`tests/e2e/`).
Perbaikan dikerjakan setelah seluruh tes selesai ditulis. Saat memperbaiki sebuah temuan, ubah statusnya,
isi kolom "Perbaikan", dan tambahkan tes regresi bila memungkinkan.

Status: `TERBUKA` · `PERLU KONFIRMASI` (menyangkut aturan bisnis, tanya dulu) · `SELESAI`

## Rencana & catatan

- **Cakupan tes** (modul yang sudah/belum dites, prioritas): lihat **`docs/test-progress.md`**. Dokumen ini hanya berisi bug.
- **Rencana perbaikan:** tahap 1 selesai 2026-11-19 (F-09, F-16, F-20, F-35, F-36, F-41); tahap 2 (F-19, F-24, F-26, F-33, F-34, F-39, F-40); tahap 3 (F-10, F-27, F-29, F-30, F-31); tahap 4 (F-07, F-11, F-17), semua `test.fail` sudah dibuka; tahap 5 (F-03, F-13, F-37); tahap 6, setelah konfirmasi (F-04, F-05, F-06, F-08, F-12, F-14, F-18, F-22, F-28, F-32); tahap 7 (F-23, dengan endpoint BE baru); tahap 8 (F-02, F-21, F-38 dengan endpoint BE baru, sisa F-32). Dari tes P1/P2: F-42, F-44, F-45, F-46, F-47, F-48, F-49, F-50, F-51, F-53, F-54, F-55, F-56, F-57, F-58, F-59, F-60, F-61, F-62, F-63, F-64, F-65 (selesai); dari P3: F-66, F-67, F-68, F-69, F-70, F-71 (selesai); sisa P2: F-72, F-73, F-74, F-75 (selesai), F-43 (selesai, halaman dihapus), F-52 (selesai, suspend kategori level ADMIN). Awalnya dimulai dari **F-20 + F-26** (pakai `rethrowApiError` di
  composable + `isStaleActionError` → reload di halaman), karena satu pola ini menutup banyak tes `test.fail`.
  Temuan `PERLU KONFIRMASI` ditanyakan dulu ke tim BE/bisnis sebelum diubah.
- **Setelah memperbaiki temuan:** ubah statusnya di sini menjadi `SELESAI`, hapus `test.fail` di spec, dan ubah 🐞 → ✅
  di `docs/test-progress.md`.
- **Keamanan:** file `editor` dulu berisi data akun (UID, password, 2FA, email) dan masih ada di riwayat git.
  Sudah dikosongkan; akun terkait perlu ganti password/2FA, dan riwayat bisa dibersihkan dengan `git filter-repo`
  bila disepakati.

## Ringkasan

| ID | Area | Judul | Prioritas | Status | Catatan |
|---|---|---|---|---|---|
| F-01 | Login | Kredensial bocor ke URL jika form ter-submit sebelum hidrasi | Tinggi | SELESAI | Sudah diperbaiki: `@submit.prevent` + `method="post"`. Tes regresi di `auth.spec.ts`. |
| F-02 | Login | Hydration mismatch di halaman `/login` | Rendah | SELESAI | `definePageMeta()` dihapus dari komponen `components/form/login.vue` (tidak berefek di komponen; layout sudah diatur `pages/login/index.vue`). Tes `auth.spec.ts` memastikan `/login` tanpa peringatan hydration/definePageMeta di console; peringatan hydration mismatch tidak muncul lagi. |
| F-03 | Keranjang | `depositBalance` tidak reaktif, pengecekan saldo bisa memakai nilai lama | Sedang | SELESAI | Cek saldo memakai `balanceStore.depositBalance` langsung (tanpa destructure), jadi tombol ikut berubah saat saldo dimuat ulang. Tes regresi di `checkout.spec.ts`. |
| F-04 | Keranjang | Pengecekan saldo mengabaikan biaya aplikasi | Sedang | SELESAI | Dikonfirmasi dari BE: bayar SALDO memotong `total_amount` (subtotal + FEE_APP − diskon). Cek saldo keranjang memakai `orderTotal`. Tes regresi di `checkout.spec.ts`; aturan dicatat di `docs/domain-glossary.md`. |
| F-05 | Pembayaran (buyer) | Nominal transfer di info rekening/WhatsApp ≠ Total Tagihan | Tinggi | SELESAI | Dikonfirmasi dari BE: yang ditransfer `total_amount` (termasuk kode unik). Instruksi transfer & pesan WhatsApp memakai `total_amount ?? amount`. Assertion ditambahkan di `payment.spec.ts`. |
| F-06 | Pembayaran (admin) | "Tolak" memanggil `/payment/cancel`, bukan `/payment/reject` | Sedang | SELESAI | Ditutup sesuai desain BE (EP04-14): tidak ada `/payment/reject`, "Tolak" = `/payment/cancel` → `CANCELLED`. `fetchRejectPayment` (endpoint tidak ada) dan `uploadPaymentProof` tidak dipakai; dibiarkan sebagai kode mati, hapus bila ingin bersih-bersih. |
| F-07 | Pembayaran (admin) | Filter "Semua Status" mengirim `status=ALL` ke BE | Sedang | SELESAI | Filter "Semua Status" tidak lagi mengirim `status` (pola yang sama dengan F-30). |
| F-08 | Pembayaran (buyer) | Deposit berstatus `PAID` tidak menampilkan keterangan apa pun | Rendah | SELESAI | Status deposit di BE hanya UNPAID/PAID/EXPIRED/CANCELLED. Blok `DONE`/`COMPLETE` diganti `PAID`, blok `REJECTED` diganti `EXPIRED` ("Pembayaran kedaluwarsa"). Tes: deposit EXPIRED, dan tes 409 kini memakai `PAID`. |
| F-09 | Pesanan seller | Tombol "Batalkan" (PAID) memanggil placeholder `addToCart` | Tinggi | SELESAI | Tombol "Batalkan" placeholder dihapus; pembatalan lewat "Tolak Pesanan". Tes diubah jadi regresi. |
| F-10 | Pesanan seller | Validasi pesan kosong memakai `window.alert()` | Rendah | SELESAI | Pesan kosong tampil sebagai toast, bukan `alert()`; sekaligus di halaman transaksi buyer (pesan kosong dan gagal kirim). |
| F-11 | Pesanan seller & transaksi buyer | Countdown UNPAID/PAID langsung "habis" bila `expired_at`/`paid_at` null | Sedang | SELESAI | Countdown UNPAID di halaman seller & buyer memakai `getPaymentExpiry` (`expired_at`, atau `created_at` + 24 jam seperti scheduler BE); tombol bayar buyer tetap tampil. Countdown konfirmasi PAID tanpa `paid_at` tidak diubah (status PAID selalu punya `paid_at`). |
| F-12 | Pesanan seller | Aksi permanen tanpa dialog konfirmasi (terima pesanan, terima pembatalan) | Sedang | SELESAI | Dialog konfirmasi untuk Terima Pesanan (daftar & detail), Setujui/Tolak Pembatalan (seller), dan Tarik Pengajuan Pembatalan (buyer); label diganti dan ikon setujui dibedakan. Tes: "Batal" di dialog tidak memanggil BE. |
| F-13 | Pesanan seller | Tolak 409 di halaman detail tidak menutup modal (daftar menutup) | Rendah | SELESAI | Tolak 403/409 di halaman detail menutup modal lalu memuat ulang, sama dengan halaman daftar. Tes regresi di `seller-order.spec.ts`. |
| F-14 | Pesanan seller | Tombol "Kirim Orderan" tetap muncul di DELIVERED/DONE/ARBITRAGE | Rendah | SELESAI | Sudah diselesaikan EP04-03: tombol "Kirim Orderan" hanya untuk PAID/IN_PROGRESS/REJECT/ARBITRAGE, sama dengan whitelist BE (`requireDeliverable`). |
| F-15 | Pesanan seller | Kode mati di daftar pesanan (`handleReject`, tombol produk ACTIVE/INACTIVE) | Rendah | SELESAI | Bersih-bersih: hapus `handleReject`, tombol status produk & `console.log`. |
| F-16 | Transaksi buyer | Tombol "Batalkan", "Beli Lagi", "Tangguhkan" (daftar) memanggil placeholder `alert()` | Tinggi | SELESAI | "Beli Lagi" → halaman produk, "Tangguhkan" (daftar) → detail transaksi, "Batalkan" UNPAID dihapus (pembatalan dari halaman pembayaran, membatalkan seluruh isi pembayaran). Tes diubah jadi regresi. |
| F-17 | Transaksi buyer | Form "Edit Penilaian" tidak terisi penilaian sebelumnya | Sedang | SELESAI | Form "Edit Penilaian" diisi dari review BUYER (`reviews.find(r => r.user_type === 'BUYER')`); edit tanpa perubahan mengirim nilai lama. Validasi komentar kosong tidak ditambah karena komentar opsional di BE. |
| F-18 | Transaksi buyer | Filter status buyer tidak punya `REJECT`, `REJECTED`, `CANCEL_REQUEST` | Rendah | SELESAI | BE menerima semua `TransactionStatus`. Filter buyer ditambah "Kiriman Ditolak" (REJECT), "Pengajuan Batal" (CANCEL_REQUEST), "Ditolak Penjual" (REJECTED). |
| F-19 | Garansi buyer | `/guarantee` tidak dilindungi login (tidak ada di `authRequiredRoutes`) | Sedang | SELESAI | `/guarantee` dan `/penalty` masuk `authRequiredRoutes`: pengunjung diarahkan ke `/login?redirect=...` tanpa memanggil BE. |
| F-20 | Garansi, withdrawal, penalty & deposit | Pesan error BE hilang (toast `[POST] "/backend/...": 409 Conflict` / "Conflict") & 409 tidak memuat ulang | Sedang | SELESAI | `useApi` memasang pesan BE ke `message` dan `statusMessage` error HTTP (status, `data`, `response` tetap); reload saat 403/409 ditambahkan di detail garansi seller dan batal deposit (penarikan sudah reload). |
| F-21 | Garansi | Label/warna status garansi diduplikasi di 5 tempat dengan teks berbeda | Rendah | SELESAI | Komponen `components/app/GuaranteeStatusBadge.vue` (prop `viewer` buyer/seller) dipakai di kelima tempat; label buyer kini seragam ("Menunggu Review Seller", "Sedang Diproses"), juga di detail transaksi. Typo "Kirim garansi garansi" diperbaiki. Duplikasi countdown/`downloadFile` dan skeleton saat `refresh()` belum disentuh. |
| F-22 | Withdrawal (admin) | Rumus "Potensi Anomali" menghitung saldo belanja (deposit) sebagai saldo yang bisa ditarik | Sedang | SELESAI | Estimasi = transaksi COMPLETE − `amount` penarikan COMPLETED (tanpa deposit), diberi label "Estimasi Maksimal" karena fee transaksi & transfer ke saldo belanja tidak ada di ringkasan. Tes regresi di `withdrawal.spec.ts`. |
| F-23 | Withdrawal | `WD_FEE` diam-diam jatuh ke Rp 2.500 bila setting gagal dimuat; kartu statistik admin hanya dari halaman aktif | Sedang | SELESAI | Kartu statistik `/admin/withdrawal` memakai endpoint BE baru `GET /admin/withdrawal/summary` (seluruh data). Biaya admin & jumlah diterima di daftar/detail/modal memakai `admin_fee`/`amount_received` yang ditetapkan BE saat pengajuan (bukan WD_FEE saat ini dengan fallback 2500); "Tandai Selesai" tidak lagi mengirim `admin_fee` (BE mengabaikannya). Ganti filter tidak memuat dua kali. Sisa: form penarikan seller masih memakai fallback 2500 bila setting gagal dimuat (sama dengan default BE). |
| F-24 | Pesanan admin | Refund/Selesaikan gagal (400) menutup modal, alasan yang diketik hilang | Sedang | SELESAI | Modal refund/selesaikan hanya ditutup saat berhasil atau status basi (403/409); error lain tampil di modal (`refundTxError`/`completexError`) dan alasan tetap. |
| F-25 | Pesanan admin | Tombol "Refund Transaksi"/"Selesaikan Transaksi" muncul di status final (REFUNDED, CANCELLED, REJECTED, EXPIRED) dan UNPAID | Sedang | SELESAI | Tombol hanya saat `ARBITRAGE`; BE menolak status lain (EP04-02). |
| F-26 | API layer | Banyak composable GET membuang pesan BE (`err.message` → `[GET] "/backend/...": 400 Bad Request`); `fetchCreateOrderDiscussion` bisa crash di `err.response._data` | Sedang | SELESAI | Pesan BE lewat `useApi`; `err.response._data` di `chat.ts`, `order-discussion.ts`, `review.ts`, `transaction.ts` diganti `rethrowApiError`; gangguan jaringan tampil "Tidak dapat terhubung ke server...". `DepositOld.vue` (tidak dipakai) masih memakai pola lama. |
| F-27 | Pesanan admin | Validasi pesan diskusi kosong memakai `window.alert()` (sama dengan F-10) | Rendah | SELESAI | Sama dengan F-10: toast "Pesan tidak boleh kosong". |
| F-28 | Pesanan admin | Filter status admin tidak lengkap; teks konfirmasi "Cancel Arbitrage" tidak formal & tujuan statusnya belum jelas | Rendah | SELESAI | Filter admin memakai `adminTxStatusFilters` (semua status BE), "Semua Status" tidak mengirim `status`, ganti filter satu request. Teks Indonesia: "Detail Pesanan", "Batalkan Arbitrase", dialog & toast menyebut transaksi kembali ke Dikirim (BE: `DELIVERED`, timer 24 jam diulang). Badge "Penjual Mengirim Pesanan" di bubble admin tidak mungkin muncul (BE hanya mengizinkan seller mengirim ORDER_DELIVERY/GUARANTEE). Kode mati Terima/Tolak di daftar admin dibiarkan. |
| F-29 | Penalty rule (admin) | Normalisasi Rule ID (kapital + underscore) tidak jalan; form edit menyimpan perubahan yang dibatalkan | Sedang | SELESAI | Normalisasi Rule ID lewat `watch` (kapital, spasi → underscore) + validasi `^[A-Z0-9_]+$`; modal edit diisi ulang setiap dibuka. |
| F-30 | Manage penalty (admin) | Filter "Semua" mengirim `status=ALL`; status `WARNING` tampil "Normal" (hijau) | Sedang | SELESAI | "Semua" tidak mengirim `status`; WARNING tampil "Peringatan" (kuning) di ketiga salinan mapping; filter/cari tidak lagi memuat dua kali. |
| F-31 | Manage penalty (admin) | Poin & status di header slideover detail user tidak diperbarui setelah penalty dibatalkan; error detail tidak ditangani | Rendah | SELESAI | Setelah batalkan penalty, header slideover memakai data user terbaru dari daftar; gagal memuat riwayat tampil pesan BE + tombol coba lagi. |
| F-32 | Penalty | Halaman `/admin/penalty-user` yatim (tanpa menu, duplikat `/admin/penalty`); statistik penalty user dihitung per halaman; rule target `BUYER` bisa dikenakan ke seller | Rendah | SELESAI | `/admin/penalty-user` dihapus (dan dari `docs/api-map.md`). Modal kenakan penalty hanya menampilkan rule yang cocok dengan peran user, sama dengan `requireRuleFitsUser` di BE. Kartu "Poin Aktif" di `/penalty` & `/seller/penalty` memakai `/user/penalty/stat` (sama dengan banner). Sisa (rendah): batas 100 rule di modal, kartu "Masih Aktif"/"Kedaluwarsa" masih per halaman (BE tidak punya hitungan), penalty yang dibatalkan admin tampil sebagai "Kedaluwarsa" (BE tidak membedakan). |
| F-33 | Deposit | Metode default `'QRIS'` bukan id metode mana pun → tombol "Deposit" nonaktif tanpa penjelasan | Rendah | SELESAI | Form deposit memilih otomatis metode non-SALDO pertama beserta channel aktif pertamanya. |
| F-34 | Deposit | Riwayat deposit gagal dimuat tampil "Belum ada riwayat deposit"; ref `error` tidak pernah diisi | Sedang | SELESAI | Riwayat deposit dan mutasi saldo memakai `error` dari `useAsyncData`: gagal muat tampil pesan BE dengan tombol "Coba lagi". |
| F-35 | Produk seller | Pesan error BE hilang saat buat/edit/tangguhkan/aktifkan produk (toast "Conflict" / "Bad Request") | Sedang | SELESAI | `useApi` memasang pesan BE ke `message` dan `statusMessage` error HTTP (status, `data`, `response` tetap). |
| F-36 | Produk seller | Edit produk Otomatis yang sudah punya file selalu ditolak "File lampiran otomatis wajib diupload" (cek field `auto_config_file_url` yang tidak ada) | Tinggi | SELESAI | Cek `product.auto_config?.file_url`. |
| F-37 | Produk seller | Teks menyesatkan: aktifkan produk berkata "diaktifkan" padahal masuk review; edit produk aktif tidak memberi tahu produk kembali ke review dan toast berkata "membuat product"/"Simpan User"; pesan banding WA selalu menyebut NONACTIVE walau SUSPEND; petunjuk upload "SVG/GIF, 2MB, 1024px" berbeda dengan validasi (JPG/PNG/WEBP, 5MB, 1500px) | Rendah | SELESAI | Toast aktifkan: "diajukan ke admin"; form edit produk ACTIVE menampilkan peringatan kembali ke review; toast simpan "Produk berhasil dibuat/diperbarui" / "Gagal menyimpan produk"; pesan banding WA menyebut status sebenarnya; petunjuk upload JPG/PNG/WEBP, 5 MB, 1500×1500; validasi gambar lewat toast, bukan `alert()`. Halaman produk admin (`admin/product/create`, `edit`) masih memakai `alert()` untuk validasi gambar. |
| F-38 | Stok seller | Badge "Aktif/Terkirim/Dikembalikan" di `/seller/stock` hanya menghitung item di halaman aktif, padahal tampil di sebelah total semua item | Rendah | SELESAI | Endpoint BE baru `GET /stock/my/summary` (jumlah seluruh stok seller per status, tanpa DELETED); badge di `/seller/stock` memakainya dan dimuat ulang setiap daftar berubah. |
| F-39 | Verifikasi (admin) | Setujui/tolak/edit verifikasi menampilkan "Bad Request", bukan pesan BE (NIK dipakai akun lain, sudah direview admin lain); status basi tidak memuat ulang; edit mengirim semua field walau tertulis "hanya field yang diubah" | Sedang | SELESAI | Pesan BE tampil; setujui/tolak yang gagal memuat ulang detail dan menutup modal bila sudah tidak PENDING; edit hanya mengirim field yang berubah (tanpa perubahan: tidak memanggil BE). |
| F-40 | Daftar toko | `/merchant/create`: logo tidak dicek padahal wajib di BE, nama kosong lolos, GIF diterima padahal BE menolak, pesan BE hilang ("Bad Request"/"Conflict"), pesan berbahasa Inggris, pengunjung tidak diarahkan ke login | Sedang | SELESAI | Validasi disamakan dengan BE (logo wajib, nama 5–50 setelah trim, deskripsi ≤ 1000, JPG/PNG/WEBP ≤ 2 MB), teks Indonesia, pesan BE di toast, `/merchant/create` wajib login. |
| F-41 | Rekening bank | Simpan rekening ditolak BE tampil "Bad Request" (pesan BE hilang); gagal memuat rekening (500/timeout) tampil "Belum ada rekening bank", bisa membuat seller mengira rekeningnya hilang | Sedang | SELESAI | Pesan BE tampil di form; `fetchBankAccount` hanya mengubah 404 jadi `null`, error lain tampil sebagai alert dengan tombol "Coba lagi". |

| F-42 | Produk admin | Filter "Semua Status" di `/admin/product` mengirim `status=ALL`; BE memetakan `status` ke enum sehingga 400 dan daftar gagal dimuat setelah admin kembali dari filter lain | Sedang | SELESAI | `getAllProductsAdmin` tidak mengirim `status` bila `'ALL'` (pola F-07/F-30). Tes regresi di `admin-product-list.spec.ts`. Halaman admin lain sudah menangani `'ALL'`. |
| F-43 | Produk admin | Halaman `/admin/product/create` dan `/admin/product/edit/[id]` tidak ditautkan dari mana pun dan memanggil `/product/create` & `/product/update/{id}` yang ber-`@CurrentSeller`; admin selalu ditolak 403. Halaman juga memakai `alert()` untuk validasi gambar | Rendah | SELESAI | Kedua halaman dihapus (2026-11-22, sesuai PRD FR-2.5: admin hanya meninjau produk). Tes regresi di `admin-product-view.spec.ts`. |
| F-44 | Detail produk | Ulasan tidak pernah dimuat saat halaman produk dibuka: "( 0 ulasan )" dan tab ulasan kosong sampai pengunjung mengubah filter | Sedang | SELESAI | Fetch ulasan juga memantau `product.id`. Tes regresi di `catalog.spec.ts`. |
| F-45 | Chat | Kirim pesan gagal (mis. ditolak BE) mengosongkan pesan yang diketik beserta lampirannya, di chat buyer, seller, dan admin | Rendah | SELESAI | Isian dikosongkan hanya saat terkirim. Tes regresi di `chat.spec.ts`. |
| F-46 | Notifikasi (admin) | Modal Broadcast menawarkan tipe `ORDER_UPDATE`, `PAYMENT_INFO`, `PENALTY_NOTICE` yang tidak ada di enum `NotificationType` BE; broadcast dengan tipe itu ditolak 400 | Sedang | SELESAI | Opsi disamakan dengan enum BE (INFO, SYSTEM_INFO, WARNING, URGENT, PROMOTION). Tes `notification.spec.ts` mengirim tiap opsi dan mencocokkannya dengan enum BE. |
| F-47 | Notifikasi (buyer) | Setelah "Tandai Semua Dibaca", penanda belum dibaca dan tombol "Tandai Dibaca" tetap tampil sampai halaman dimuat ulang | Rendah | SELESAI | `data` dari `useAsyncData` (shallowRef) diganti objeknya, bukan diubah item di dalamnya. Halaman seller/admin memakai `ref` biasa dan tidak terkena. |
| F-48 | Keuangan (admin) | Nominal saldo per kategori dihitung FE dengan menelusuri seluruh jurnal (hingga 100 request) dan diam-diam terpotong setelah 20.000 entri; di BE saldo kategori bisa meleset karena pembaruan baca-ubah-tulis tanpa lock | Sedang | SELESAI | BE: UPDATE atomik + `@DynamicUpdate` + SQL hitung ulang. FE memakai `category.balance`. Tes regresi di `finance.spec.ts` dan BE `FinanceCategoryBalanceConcurrencyIntegrationTest`. |
| F-49 | Keuangan (admin) | Form jurnal manual menawarkan kategori otomatis sistem, yang selalu ditolak BE (403) | Rendah | SELESAI | Kategori `is_auto` disaring dari pilihan. Tes regresi di `finance.spec.ts`. |
| F-50 | Voucher (admin) | Filter "Suspended" mengirim `status=SUSPENDED`, padahal enum BE `SUSPEND`: BE menjawab 400 dan daftar voucher tidak bisa disaring ke voucher yang disuspend | Rendah | SELESAI | Nilai filter & tipe `VoucherStatus` memakai `SUSPEND`. Tes regresi di `master-data.spec.ts`. |
| F-51 | Metode pembayaran (admin) | Halaman memakai `SUSPENDED`, padahal BE `SUSPEND`: filter & kartu "Suspended" selalu kosong/0, dan mengubah status ke Suspended lewat Edit ditolak BE | Rendah | SELESAI | Pilihan status, filter, kartu, dan tipe memakai `SUSPEND`. Tes regresi di `master-data.spec.ts`. |
| F-52 | Kategori produk (admin) | Suspend kategori khusus SUPER_ADMIN (`/category/suspend`), tetapi ADMIN biasa bisa memilih status Suspend (dan membatalkannya) lewat Edit (`/category/update`) | Rendah | SELESAI | Keputusan 2026-11-22: suspend kategori cukup level ADMIN (BE `@CurrentAdmin`), tombol nonaktifkan terbuka untuk semua admin. Tes di `master-data.spec.ts`; BE `CategorySuspendEndpointTest`. |
| F-53 | Navigasi admin | Tautan "System Settings" & "Kelola" di dashboard membuka `/admin/settings`, yang berisi salinan lama halaman chat; menu Settings → Members & Notifications mengarah ke halaman yang tidak ada (404) | Rendah | SELESAI | Tautan ke `/admin/settings/system`, halaman salinan dihapus, dua menu 404 dihapus. Tes regresi di `settings.spec.ts`. |
| F-54 | System settings (admin) | Form tambah setting mencentang "Tampilkan ke publik" secara default, sehingga setting baru langsung terbaca anonim bila admin lupa mencabutnya | Rendah | SELESAI | Default privat. Tes regresi di `settings.spec.ts`. |
| F-55 | System settings (admin) | Gagal memuat daftar setting ditampilkan sebagai "Belum ada system setting" | Rendah | SELESAI | Pesan error ditampilkan; Reload & simpan memakai `refresh()` agar status error ikut diperbarui. Tes regresi di `settings.spec.ts`. |
| F-56 | Profil buyer | Kolom password lama berlabel "Confirm Password" (sama dengan kolom konfirmasi), sehingga user mudah mengisi password baru di situ; tiap tebakan salah menambah hitungan kunci akun | Sedang | SELESAI | Label "Password Baru" & "Password Lama" (placeholder "Password saat ini"). Tes regresi di `profile.spec.ts`. |
| F-57 | Profil buyer | Username bisa diubah dan dikirim, tetapi BE mengabaikannya: toast "berhasil" lalu username kembali | Rendah | SELESAI | Field username dikunci (seperti email) dan tidak dikirim. Tes regresi di `profile.spec.ts`. |
| F-58 | Profil buyer | Mengosongkan nomor HP/alamat tidak dikirim (`if (value)`), sehingga data lama tetap tersimpan padahal toast "berhasil" | Sedang | SELESAI | String kosong dikirim; BE menyimpannya kosong (tes BE `updateUser_emptyPhoneAndAddress_clearsThem`). Tes regresi di `profile.spec.ts`. |
| F-59 | Profil buyer | Avatar: teks "SVG, PNG, JPG or GIF" dan validasi klien menerima GIF, padahal BE hanya JPG/PNG/WEBP | Rendah | SELESAI | Teks & validasi klien mengikuti BE. Tes regresi di `profile.spec.ts`. |
| F-60 | Profil buyer | Gagal memuat profil menampilkan form kosong tanpa pesan | Rendah | SELESAI | Pesan error tampil dan tombol Save dinonaktifkan sampai profil termuat. Tes regresi di `profile.spec.ts`. |
| F-61 | Pembayaran buyer (`/payment`) | Daftar menampilkan `amount` (subtotal), bukan `total_amount` yang dibayar (biaya, kode unik, diskon), sehingga beda dengan halaman detail dan nominal transfer | Sedang | SELESAI | Memakai `total_amount ?? amount`. Tes regresi di `payment.spec.ts`. |
| F-62 | Badge status pembayaran | `PaymentStatusBadge` (dipakai deposit & transaksi) menampilkan "Deposit Dibatalkan" untuk payment transaksi dan "Transaksi Expired" untuk deposit | Rendah | SELESAI | Label netral "Dibatalkan" & "Kedaluwarsa". Tes di `payment.spec.ts`, `balance.spec.ts` disesuaikan. |
| F-63 | Pembayaran buyer (`/payment`) | Ganti jumlah per halaman saat di halaman 2+ tetap meminta halaman itu, sehingga tampil "Belum ada pembayaran" | Rendah | SELESAI | Halaman kembali ke 1 saat jumlah per halaman diganti. Tes regresi di `payment.spec.ts`. |
| F-64 | Diskusi pesanan (buyer) | Gagal memuat diskusi tampil sebagai "Belum ada diskusi antara pembeli dan penjual" | Rendah | SELESAI | Pesan error tampil di halaman buyer, seller, dan admin. Tes regresi di `transaction.spec.ts`, `seller-order.spec.ts`, `admin-order.spec.ts`. |
| F-65 | Diskusi pesanan (buyer) | Diskusi urut lama → baru, 20 per halaman; setelah lebih dari 20 pesan, pesan yang baru dikirim ada di halaman berikutnya sehingga tampak tidak terkirim | Rendah | SELESAI | Setelah kirim, pindah ke halaman terakhir (buyer, seller, admin). Tes regresi di `transaction.spec.ts`, `seller-order.spec.ts`, `admin-order.spec.ts`. |
| F-66 | Hubungi Kami | Catatan email "Balas dalam 1×24 jam" (PRD: 1×24 jam **kerja**); jam layanan kosong di setting tampil "-" | Rendah | SELESAI | Memakai `CS_SLA_TEXT`; jam kosong → jam CS PRD (11.00–21.00 WIB). Tes di `static-pages.spec.ts`. |
| F-67 | Hubungi Kami | Kontak & media sosial dimuat dengan `Promise.all`: satu grup gagal → semua kontak tampil "-" | Rendah | SELESAI | `Promise.allSettled`. Tes regresi di `static-pages.spec.ts`. |
| F-68 | Keranjang | Subtotal & saldo di pilihan metode memakai `toLocaleString()` tanpa locale: di browser berbahasa Inggris tampil "Rp 50,000" / "Rp1,000,000" | Rendah | SELESAI | `toLocaleString('id-ID')`. Tes regresi di `checkout.spec.ts`. |
| F-69 | Dashboard admin | Semua angka dari 20 transaksi terbaru tanpa keterangan: "Perlu Ditinjau" (arbitrase) bisa 0 padahal ada kasus lama, "Total Pendapatan" & grafik hanya dari 20 baris | Sedang | SELESAI | Arbitrase dari `/admin/alerts` (`arbitrage_pending`), GMV & grafik dari `/admin/metrics/monthly`, rincian status berlabel "20 transaksi terbaru"; null → "-". Tes regresi di `admin-dashboard.spec.ts`. |
| F-70 | Stok admin (`/admin/stock`) | Badge Aktif/Terkirim/... dihitung dari halaman aktif, di samping total semua item | Rendah | SELESAI | Endpoint BE baru `GET /admin/stock/summary` (filter sama dengan daftar). Tes regresi di `admin-stock.spec.ts`. |
| F-71 | Halaman statis | Konten contoh: statistik karangan di Tentang Kami (10K+ produk, 99% kepuasan), 6 artikel blog contoh, 4 lowongan contoh; kontak hardcoded di header & Tentang Kami (`085855558813`, `support@adsentral.id`) berbeda dengan setting | Sedang | SELESAI | Statistik dihapus, blog & lowongan kosong, kontak dari setting `CONTACT` (`useContactSettings`). Tes regresi di `static-pages.spec.ts`. |
| F-72 | Keranjang | Diskon voucher tidak dicek ulang saat jumlah/item berubah: total yang ditampilkan beda dengan tagihan BE, voucher yang tidak lagi memenuhi minimal transaksi tetap terpasang lalu ditolak saat checkout | Sedang | SELESAI | Subtotal berubah → `checkVoucher` ulang (respons basi diabaikan); gagal → voucher dilepas dengan pesan BE. Tes regresi di `checkout.spec.ts`. |
| F-73 | Produk seller | Produk SUSPEND masih punya tombol Edit (BE menolak 409); keterangan NONACTIVE tidak menyebut bahwa perbaikan lewat Edit masuk review ulang dan alasan ada di notifikasi | Rendah | SELESAI | Edit disembunyikan untuk SUSPEND; keterangan diperbarui. Tes regresi di `seller-product.spec.ts`. |
| F-74 | Profil toko seller | Logo/banner: teks "JPG, PNG, GIF" dan validasi klien menerima GIF, padahal BE hanya JPG/PNG/WEBP | Rendah | SELESAI | Teks & validasi mengikuti BE. Tes regresi di `seller-profile.spec.ts`. |
| F-75 | Estimasi pendapatan produk | Biaya admin selalu dari `TRX_FEE` (fallback 5%), padahal BE memakai `TRX_FEE_VERIFIED` untuk seller terverifikasi KTP dan default `TRX_FEE` 10% | Sedang | SELESAI | `trxFeePercentFor` (sama dengan BE `resolveTrxFeePercent`) di detail produk admin, buat & edit produk seller; status verifikasi dimuat ulang dari BE. Tes regresi di `seller-product.spec.ts`, `admin-product-view.spec.ts`. |
| F-76 | Profil buyer | Kolom password di `/profile` tanpa atribut `autocomplete`: Chrome mengisi password tersimpan ke "Password Baru", sehingga Konfirmasi Password dan Password Lama ikut muncul dan simpan profil bisa gagal/membingungkan | Rendah | SELESAI | Ditemukan saat pilot UAT staging 2026-11-24 (laporan BE `docs/uat/laporan-2026-11-24.md`). Diperbaiki 2026-11-30: `autocomplete` new-password/current-password; tes di `profile.spec.ts`. |
| F-77 | Penalty (admin, buyer, seller) | Status suspend dibandingkan dengan `TEMPORARY`/`PERMANENT`, padahal BE mengirim `SUSPENDED`/`PERMANENT_SUSPENDED`: user tersuspend berlabel "Normal" di admin, filter suspend dikirim dengan nilai yang ditolak BE, kartu "Disuspend" ikut menghitung WARNING, banner pembeli dan dashboard seller tidak pernah menampilkan suspend. Mock E2E memakai nilai yang sama salahnya, jadi tes lolos | Tinggi | SELESAI | Tipe `UserSuspendStatus` dan semua pembanding mengikuti enum BE; kartu Disuspend hanya SUSPENDED/PERMANENT_SUSPENDED. Tes regresi di `penalty.spec.ts` (F-77). |
| F-78 | Penarikan dana admin | "Tandai Selesai" tidak punya kolom catatan: `approveWithdrawal` mengirim body kosong, sehingga referensi transfer (SOP S4 langkah 3: isi `admin_notes`) tidak pernah tersimpan; `admin_notes` withdrawal COMPLETED juga tidak ditampilkan | Sedang | SELESAI | Ditemukan saat pilot UAT-38 staging 2026-11-25 (audit `COMPLETE_WITHDRAWAL` berisi `notes: null`). Kini kolom "Referensi Transfer" wajib di kedua dialog; tampil di daftar dan detail COMPLETED. |
| F-79 | Checkout / pesan error penalti | BE menolak belanja dengan pesan berupa kode `SELLER_PENALTY_SUSPENDED` (seller tersuspend) atau `USER_PENALTY_SUSPENDED` (pembeli tersuspend); FE tidak memetakan keduanya, sehingga kode mentah tampil ke pengguna | Sedang | SELESAI (BE) | Ditemukan saat UAT-42 staging 2026-11-25 (respons API 409); tampilan di checkout belum dilihat, inferensi dari grep FE. Usulan: pesan "Toko ini sedang ditangguhkan, belum bisa menerima pesanan" / "Akun Anda sedang ditangguhkan karena penalti", atau BE mengirim pesan Indonesia + kode di `data.code`. Diperbaiki di BE 2026-11-25 (`PenaltyService`: `CodedResponseStatusException`, pesan Indonesia, kode di `data.code`); FE sudah menampilkan `message` lewat `apiErrorMessage`, tidak ada perubahan FE. |
| F-80 | Pembayaran tidak terproses (admin) | SOP S2 meminta pemilik mengembalikan uang ke saldo belanja pembeli, tetapi FE tidak punya UI untuk itu (pemilik harus memanggil `POST /balance/deposit/{balanceId}` dengan id saldo), dan antrean tidak menampilkan siapa pembelinya | Sedang | SELESAI | Ditemukan saat UAT-73(c) staging 2026-11-26. BE menambah `POST /admin/payments/unprocessed/{id}/refund-to-balance` (super admin; kredit + tandai selesai sekaligus, 409 bila sudah selesai, audit) dan `buyer_username` di respons. FE: kolom Pembeli, tombol "Kembalikan ke Saldo" (hanya super admin) dengan dialog pembeli + nominal + catatan wajib. Tes di `admin-unprocessed-payment.spec.ts`. |
| F-81 | Detail produk (admin) | Deskripsi produk dari seller dirender dengan `v-html` tanpa sanitasi di `/admin/product/view/[id]`: HTML seperti `<img src=x onerror=…>` berjalan di sesi CS/super admin yang membuka antrean review | Kritis | SELESAI | Ditemukan saat UAT-52 staging 2026-12-01 (laporan BE `docs/uat/laporan-2026-11-24.md`, putaran 12). Diperbaiki 2026-12-01: `sanitizeProductDescription` (`utils/productDescription.ts`, daftar tag sama dengan halaman publik) dipakai di halaman admin dan publik; tes di `admin-product-view.spec.ts`. |
| F-85 | Beranda (layar HP) | Kotak "Tidak ada kategori" di beranda melebar keluar card di layar HP: `UAlert` (lebar penuh) diberi margin `m-4`, sehingga tepi kanannya lewat 16 px dari batas card. Terlihat pemilik di staging setelah reset tanpa data demo (belum ada kategori), dan akan terlihat juga di prod saat go-live sebelum kategori dibuat | Rendah | SELESAI | Jarak dipindah ke padding pembungkus (`p-4`), juga untuk kotak error di komponen yang sama. Tes regresi di `mobile-layout.spec.ts`. |
| F-86 | Menu drawer (layar HP) dan menu Profil | Pengunjung yang belum login melihat **Buat Merchant**, **Logout**, dan "Saldo Belanja : Rp 0" di menu drawer (tombol ☰ di header HP). Akun admin juga melihat Saldo Belanja di drawer, dan SUPER_ADMIN melihat Buat Merchant, bukan Dashboard Admin, di drawer maupun menu Profil desktop | Rendah | SELESAI | Buat Merchant/Logout ditemukan pemilik saat UAT manusia di staging 2026-12-12; Saldo Belanja dan SUPER_ADMIN ditemukan Claude saat memperbaikinya, dikerjakan atas persetujuan pemilik. Buat Merchant/Logout hanya bila `isAuthenticated`, Saldo Belanja hanya untuk non-admin yang login, Dashboard Admin untuk `isAnyAdmin`. Tes di `mobile-layout.spec.ts` dan `admin-dashboard.spec.ts`. |
| F-87 | Header (layar HP), semua komponen `info` | Tombol ☰ pembuka menu drawer berwarna `info` (biru muda bawaan Nuxt UI), di luar palet Navy/Teal; warna yang sama dipakai 46 tombol/badge/alert lain | Rendah | SELESAI | Tombol ☰ ditemukan pemilik saat UAT manusia di staging 2026-12-12. Tombol ☰ kini `neutral` `subtle` seperti tombol ikon lain di header (+ `aria-label="Buka menu"`); warna `info` dipetakan ke biru baja palet #284A6E (navy-700) di `app.config.ts` + `main.css`. Tes di `mobile-layout.spec.ts`. |
| F-88 | Halaman daftar admin (layar HP) | Pilihan jumlah per halaman, Refresh, dan tombol aksi (Tambah …, Catat Manual, Sync dari Tripay, Kenakan Penalty) bertumpuk satu per baris di layar HP; awalnya dilaporkan di `/admin/category`, pola yang sama ada di 15 halaman daftar admin lain | Rendah | SELESAI | `/admin/category` ditemukan pemilik saat UAT manusia di staging 2026-12-12; halaman lain dikerjakan atas persetujuan pemilik. Bar kini `flex-wrap`: kolom cari/filter satu baris penuh di HP, kontrol sebaris di bawahnya; di HP Refresh jadi ikon dan teks aksi yang panjang diringkas (label aksesibel tetap lengkap) agar muat sampai 360 px. Tes di `mobile-layout.spec.ts` (17 halaman). |
| F-89 | Menu drawer (layar HP) | Isi menu drawer terpotong di tepi kiri (ikon dan huruf pertama hilang) di semua HP di bawah 448 px | Rendah | SELESAI | Ditemukan Claude saat memverifikasi F-86 (tangkapan layar 412 px). `min-w-96` diganti `min-w-72`. Tes di `mobile-layout.spec.ts` (412 dan 360 px). |
| F-90 | Halaman seller dan pembeli (layar HP) | Di layar HP form **buat/edit produk**, **profil**, dan **Buat Merchant** menjadi dua kolom sempit sehingga label dan input bertumpuk (grid 1 kolom dengan `col-span-2` tanpa prefix membuat kolom implisit kedua); kotak unggah foto berlebar tetap (`w-96`, tiga `w-64` sebaris) keluar layar; status dan tombol Terima/Tolak di **daftar pesanan seller** terpotong; tombol **Refresh** detail pembayaran terdorong keluar layar oleh breadcrumb; tombol balasan cepat **chat** (pembeli, seller, admin) terjepit; label ringkasan seller terpotong | Sedang | SELESAI | `sm:col-span-2`, lebar `w-full sm:w-…`, pola daftar pesanan sama dengan F-84, baris tombol boleh turun baris. Tes regresi di `mobile-seller.spec.ts`, `mobile-buyer.spec.ts`, dan `mobile-chat.spec.ts`. |
| F-91 | Detail produk admin dan stok admin (layar HP) | Di layar HP form **detail produk admin** (`/admin/product/view/[id]`) menumpuk: `col-span-2` tanpa prefix pada Deskripsi dan Konfigurasi Pengiriman Otomatis membuat kolom implisit kedua sehingga field lain terjepit sampai tidak terlihat; di **stok admin** dengan filter toko, badge "Filter toko #…" sebaris dengan tombol sehingga jumlah per halaman, Refresh, dan Reset melar setinggi 56 px | Sedang | SELESAI | `sm:col-span-2`; badge filter toko dipisah dari grup tombol dan boleh turun baris. Tes regresi di `mobile-admin.spec.ts`. |
| F-92 | Keranjang (layar HP) | Daftar **keranjang** di HP tidak rata: kotak kuantitas, kolom catatan, dan label "Opsional" berakhir di tepi kanan yang berbeda (catatan `w-auto` lebih sempit, kuantitas dipotong ruang ikon hapus); isi halaman 8 px dari tepi layar sedangkan header 16 px; ikon hapus hanya merespons ketukan tepat di ikon 20 px | Rendah | SELESAI | Kuantitas dan catatan `w-full` (ruang ikon hapus hanya untuk nama produk), padding `px-4`, klik hapus di seluruh tombol. Tes di `mobile-buyer.spec.ts`. |
| F-93 | Navbar layout admin & seller | Tombol **lonceng** (ke halaman notifikasi) dan **Logout** di navbar atas tidak pernah tampil: keduanya ditaruh di slot `#actions`, padahal `UDashboardNavbar` Nuxt UI 4 hanya punya `#left`/`#right`/`#title`/`#leading`/`#trailing`/`#toggle`. Fungsinya tetap ada di sidebar (menu Notifikasi, tombol Logout) | Rendah | TERBUKA | Ditemukan Claude saat menambah tombol suara notifikasi (2026-12-13), yang ditaruh di `#right`. Pilihan: pindahkan lonceng & Logout ke `#right` (muncul di navbar, Logout jadi dobel dengan sidebar) atau hapus kode matinya. |
| F-94 | Kategori `/category` (layar HP) | Kartu kategori **bertumpuk** di 360 px dan kolom terakhir **keluar dari latar** di 412 px: kartu dipaku 100 px, sedangkan empat kolom di HP lebih sempit dari itu. Nama dua baris ("Business Manager FB") menutupi gambar, juga di desktop | Sedang | SELESAI | Ditemukan pemilik saat UAT manusia di staging 2026-12-16. Kartu mengikuti lebar kolom (3 kolom di HP), nama di bawah gambar. Tes di `mobile-layout.spec.ts`. |
| F-95 | Semua halaman | **Tab browser menampilkan URL**, bukan judul: hanya halaman statis, pembayaran, dan `/category/[id]` yang memasang judul sendiri; seluruh panel admin/seller dan sebagian besar halaman pembeli kosong | Sedang | SELESAI | Ditemukan pemilik saat UAT manusia 2026-12-16. `app.vue` membentuk judul dari `label` halaman; produk, toko, pencarian, dan detail pesanan berjudul dinamis. Tes di `page-title.spec.ts`. |
| F-96 | Sidebar panel admin & seller | **Foto di kiri bawah kosong**: akun tanpa foto profil hanya menampilkan lingkaran abu-abu, panel seller memakai foto pribadi pemilik di samping nama toko, dan foto/nama yang baru disimpan di Profil baru muncul setelah refresh | Rendah | SELESAI | Ditemukan pemilik saat UAT manusia 2026-12-17. Inisial nama bila tidak ada foto, logo toko di panel seller. Tes di `panel-avatar.spec.ts`. |
| F-97 | `/category`, beranda | **"Lihat Semua" di beranda tidak menampilkan produk**: `/category` baru memuat produk setelah kategori dipilih; tautan footer "Semua Produk" juga | Sedang | SELESAI | Ditemukan saat cek PL-04 di staging 2026-12-17. Tanpa kategori, halaman menampilkan semua produk sesuai `sort`. Tes di `catalog.spec.ts` dan `mobile-layout.spec.ts`. |
| F-98 | Beranda, daftar kategori | **Halaman bergeser ke samping sampai 15 px** di lebar 1024–1310 px: panah carousel keluar dari card dan layar | Rendah | SELESAI | Ditemukan saat cek PL-04 di staging 2026-12-17. Panah dipindah ke dalam card. Tes di `mobile-layout.spec.ts`. |
| F-99 | Detail pesanan (pembeli, seller, admin), daftar transaksi pembeli, chat admin | **Foto contoh orang lain** dari `github.com`, `picsum.photos`, dan `pravatar.cc` tampil sebagai foto pembeli, toko, dan admin | Sedang | SELESAI | Ditemukan Claude saat mengerjakan F-96, diganti atas permintaan pemilik 2026-12-17. Foto pembeli/logo toko dari BE, atau inisialnya. Tes di `user-avatar.spec.ts`. |
| F-100 | Pesanan, chat pembeli/seller/admin, detail produk | **Status online palsu**: titik hijau di setiap foto dan tulisan "Aktif" di kepala chat dipasang tetap di kode, bukan status sebenarnya | Rendah | SELESAI | Ditemukan Claude saat mengerjakan F-99, dihapus atas permintaan pemilik 2026-12-17. Tes di `user-avatar.spec.ts`. |
| F-101 | Buat Toko, halaman toko, Panduan Berjualan | **Ikon toko kosong** di breadcrumb dan tombol daftar: `i-heroicons-store` tidak ada di koleksi heroicons | Rendah | SELESAI | Ditemukan saat cek log FE di staging 2026-12-17. Diganti `i-heroicons-building-storefront`. Tes di `icons.spec.ts`. |
| F-102 | Dashboard seller, kartu Status Penalty Akun | **Poin aktif tampil 0** padahal BE mencatat 5 dan statusnya "Peringatan": badge membaca `penalty_points` dari data toko yang disimpan browser sejak login, bukan dari status penalty terbaru. Dengan poin di bawah 5 kartunya bahkan bisa tidak muncul, dan bila muncul tertulis "Tidak ada penalty aktif" | Sedang | SELESAI | Ditemukan pemilik saat UAT manusia M-20 di staging 2026-12-20. Poin dan syarat tampil kartu diambil dari `/user/penalty/stat`. Tes di `seller-dashboard.spec.ts`. |
| F-103 | Detail pembayaran checkout (`/payment/[id]`) | **Tidak ada tombol "Batalkan Pembayaran"** untuk checkout transfer manual yang belum dibayar: tombol hanya muncul untuk deposit, padahal F-16 menghapus "Batalkan" UNPAID di daftar transaksi dengan alasan pembatalan dilakukan dari halaman pembayaran. Pembeli yang batal membeli harus menunggu 24 jam, stok tertahan, dan kena `BUYER_UNPAID_ABUSE` | Sedang | SELESAI | Ditemukan pemilik saat UAT manusia M-23 di staging 2026-12-20. Tombol untuk checkout `MANUAL_BANK` berstatus `UNPAID`, memanggil `POST /payment/cancel/{id}`. Checkout Tripay tetap tanpa tombol. Tes di `payment.spec.ts`. Terbukti di staging 2026-12-24: buyer2 membatalkan 3 checkout transfer manual dari halaman pembayaran (dialog "Ya, Batalkan", status Dibatalkan, tanpa penalti); bukti di laporan UAT repo BE. |
| F-104 | Diskusi pesanan (pembeli, seller, admin) | **Diskusi bisa dikirim sebelum pesanan dibayar**: kotak pesan tampil dan BE menerima pesan pada transaksi `UNPAID` | Sedang | SELESAI | Keputusan pemilik saat UAT manusia M-23 di staging 2026-12-21: diskusi dibuka setelah pembayaran diterima. BE menolak 409 untuk semua peran; FE mengganti kotak pesan dengan keterangan. Tes di `transaction.spec.ts`, `seller-order.spec.ts`, `admin-order.spec.ts`. Sisi pembeli terbukti di staging 2026-12-24 (detail pesanan `UNPAID` hanya menampilkan keterangan); seller dan admin belum dicek di staging. |
| F-105 | Notifikasi admin (`/admin/notification`, badge lonceng) | **Broadcast ke role Admin tidak pernah tampil di panel admin**: notifikasinya tersimpan untuk admin, tetapi daftar dan badge admin hanya membaca tipe `ADMIN_INFO`, sedangkan form broadcast hanya menawarkan INFO/SYSTEM_INFO/WARNING/URGENT/PROMOTION. Target "Admin" juga tidak menjangkau super admin | Rendah | TERBUKA | Ditemukan pemilik saat UAT manusia M-36 di staging 2026-12-22. Pemilik memutuskan ditunda. Perbaikan yang diusulkan ada di BE (`NotificationService.getAdminNotifications`/`countUnreadAdminNotifications`): baca semua tipe kecuali `USER_INFO` dan `SELLER_INFO`, seperti panel seller. |
| F-106 | Form broadcast notifikasi admin | **Tidak ada kolom URL Tindakan**, padahal form notifikasi satuan punya dan BE broadcast sudah menerima `action_url` | Rendah | SELESAI | Ditemukan pemilik saat UAT manusia M-36 di staging 2026-12-22. Kolom opsional ditambahkan; kosong dikirim `null`. Tes di `notification.spec.ts`. |
| F-107 | Halaman Daftar (`/register`) | **Judul halaman Daftar berbunyi "Login – Please enter your credentials"**: `AppHeaderSection` di `pages/register/index.vue` memakai teks halaman login, sejak awal (bukan dari perubahan baru). Judul tab sudah benar ("Daftar — Adsentral") | Rendah | SELESAI | Ditemukan Claude saat cek Turnstile di staging 2026-12-22. Judul kini "Daftar" dengan deskripsi berbahasa Indonesia. Tes di `register-logout.spec.ts` (assertion di tes pendaftaran, merah di kode lama). |
| F-108 | Semua halaman (pengunjung belum login) | **Console mencatat `401 POST /backend/user/refresh` di setiap halaman**: `plugins/auth-init.client.ts` selalu mencoba memulihkan sesi, dan pengunjung tidak punya cookie refresh. Kodenya sudah diam saat gagal, tetapi browser tetap mencatat 401 sebagai error jaringan; tampilan tidak terganggu | Rendah | TERBUKA | Ditemukan Claude saat cek staging 2026-12-22. Pilihan: penanda sesi di cookie non-HttpOnly (tanpa isi rahasia) yang diset saat login, lalu refresh hanya dicoba bila penanda ada; atau BE menjawab 204 bila cookie refresh tidak dikirim. Atau dibiarkan. |
| F-109 | Form Kenakan Penalty (admin) | **Dua rule bernama sama tidak bisa dibedakan**: `SELLER_ARBITRAGE_LOST` dan `BUYER_ARBITRAGE_LOST` sama-sama bernama "Kalah arbitrase/sengketa"; bedanya hanya ikon kecil dan kode rule. Untuk user SELLER keduanya tampil karena rule pembeli juga berlaku untuk seller | Rendah | SELESAI | Ditemukan Claude saat UAT manusia M-38 di staging 2026-12-23: CS memilih rule pembeli saat menghukum seller, jadi poin merchant tidak ikut naik. Label "Penjual"/"Pembeli" kini tampil di samping nama rule. Tes di `penalty.spec.ts`. |
| F-110 | Detail produk & halaman toko | **Toko yang ditangguhkan tetap bisa dimasukkan ke keranjang lewat tautan langsung**: produknya tersembunyi dari katalog, tetapi `/product/{id}` tidak tahu seller disuspend, jadi tombol Masukan Keranjang dan Beli Sekarang tetap tampil dan pembeli baru ditolak saat checkout (409 `SELLER_SUSPENDED`) | Rendah | SELESAI | Ditemukan pemilik saat UAT manusia M-38 di staging 2026-12-24. BE kini mengirim `is_suspended` di `GET /merchant/get/{id}`; halaman produk menampilkan "Toko Sedang Ditangguhkan" tanpa tombol beli (pola Mode Libur), halaman toko menampilkan keterangan yang sama. Tes di `shop-holiday.spec.ts`. Di staging 2026-12-24 baru terbukti datanya: `is_suspended: false` terkirim dan tombol beli tampil. Tampilan saat toko disuspend belum dicek di staging. |
| F-111 | Detail pesanan buyer & seller, detail pembayaran | **Membuka pesanan atau pembayaran orang lain tetap menampilkan kerangka halaman**: BE menolak (403), tetapi `/transaction/{id}` dan `/seller/order/{id}` tetap menampilkan detail kosong lengkap dengan kotak diskusi dan tombol Kirim Pesan; `/payment/{id}` menampilkan "Gagal memuat data" di dalam halaman detail | Rendah | SELESAI | Ditemukan pemilik saat UAT manusia M-40 di staging 2026-12-24. Tidak ada data yang bocor. Kini 400/403/404 saat memuat data utama mengganti seluruh halaman dengan halaman error 403 "Anda tidak dapat mengakses halaman ini" (`useNoAccessPage`); error server tetap tampil di halaman. Tes di `transaction.spec.ts`, `seller-order.spec.ts`, `payment.spec.ts`. Terbukti di staging 2026-12-24: pembayaran milik buyer2 yang dibuka seller, serta pesanan dengan ID yang tidak ada, menampilkan halaman 403 tanpa kerangka; pesanan toko sendiri tetap tampil. |
| F-112 | Area panel admin & seller | **Kerangka panel sempat terlihat sebelum halaman 403**: halaman `/admin/**` dan `/seller/**` dirender di server tanpa tahu siapa yang login, jadi user dengan peran lain melihat sidebar panel sekejap sebelum role-guard di browser menolaknya | Rendah | SELESAI | Ditemukan pemilik saat UAT manusia M-40 di staging 2026-12-24 (`/admin/withdrawal/{id}` dibuka seller). Tidak ada data yang bocor. Kini `routeRules` `ssr: false` untuk kedua area. Tes di `auth.spec.ts`. Terbukti di staging 2026-12-24: HTML server `/admin/withdrawal/1` hanya kerangka tanpa isi panel, lalu seller melihat 403 tanpa sidebar (judul tab kosong, lihat F-113). |
| F-113 | Area panel admin & seller | **Halaman 403 role-guard tanpa judul tab**: seller yang membuka langsung `/admin/withdrawal/1` melihat 403 "Halaman khusus admin", tetapi halaman itu tidak punya elemen `<title>`, sehingga tab hanya menampilkan URL. Halaman 403 dari `useNoAccessPage` (mis. `/payment/{id}` milik orang lain) tetap berjudul "Error 403 — Adsentral" | Rendah | SELESAI | Ditemukan Claude saat uji staging 2026-12-24 (FE `586047c`). Penyebab (terbukti lewat log di library): `useHead` di `error.vue` terdaftar saat render `<head>` pertama masih berjalan, lalu `unhead` 2.1.15 menandai semuanya sudah tertulis sehingga judulnya terlewat. Halaman `/seller/**` yang ditolak role-guard juga terkena. Kini `error.vue` menulis `document.title` saat mounted. Tes di `page-title.spec.ts`, merah di kode lama; lulus di dev dan build produksi. Terbukti di staging 2026-12-30 oleh pemilik (UAT manusia, seller membuka `/admin/withdrawal/1`). |
| F-114 | `/admin/dashboard`, `/seller/dashboard` | **Kartu grafik selalu kosong**: halaman memakai `<UChart>`, komponen yang tidak ada di Nuxt UI maupun proyek, sehingga browser menerima tag `<uchart>` kosong | Sedang | SELESAI | Ditemukan Claude saat mencocokkan aplikasi staging dengan DB (UAT M-37, 2026-12-30). Kini `components/app/MonthlyBarChart.vue` (batang HTML/CSS, tanpa library). Tes di `admin-dashboard.spec.ts` dan `seller-dashboard.spec.ts`. Belum dicek di staging. |
| F-115 | `/admin/payment` | **Kartu ringkasan menghitung baris halaman aktif saja**: "Lunas 8" dan "Total Nominal Rp 400.000" padahal seluruhnya 25 lunas, Rp 4.591.450; kartu "Selesai" selalu 0 karena payment tidak punya status itu | Sedang | SELESAI | Ditemukan Claude saat mencocokkan aplikasi staging dengan DB (UAT M-37, 2026-12-30). Total, Menunggu Bayar, dan Lunas kini dari `total_elements` per status; nominal diberi keterangan "(halaman ini)" karena BE belum punya ringkasan nominal. Kartu `/admin/penalty` yang juga per halaman diberi keterangan sama. Tes di `payment.spec.ts`. Belum dicek di staging. |
| F-116 | `/admin/dashboard` | **Angka tidak sesuai labelnya**: "Total Produk, terdaftar di platform" hanya produk aktif; "Status Transaksi" melewatkan EXPIRED, REFUNDED, CANCEL_REQUEST, dan REJECT sehingga jumlahnya 18 dari 20 | Rendah | SELESAI | Ditemukan Claude saat mencocokkan aplikasi staging dengan DB (UAT M-37, 2026-12-30). Label menjadi "Produk Aktif", setiap status masuk ke satu baris (CANCEL_REQUEST dan REJECT ke Diproses). Tes di `admin-dashboard.spec.ts`. Belum dicek di staging. |
| F-117 | `/admin/penalty` | **Admin dan super admin berlabel "Buyer"** | Rendah | SELESAI | Ditemukan Claude saat mencocokkan aplikasi staging dengan DB (UAT M-37, 2026-12-30). Tes di `penalty.spec.ts`. Belum dicek di staging. |
---

## F-01 — Kredensial bocor ke URL jika form ter-submit sebelum hidrasi

- **Lokasi:** `app/components/form/login.vue`
- **Status:** SELESAI
- **Gejala:** Form memakai `action="#"` tanpa `@submit.prevent`, dan handler hanya terpasang di `@click` tombol.
  Jika tombol "Masuk" diklik atau Enter ditekan sebelum Vue selesai hidrasi (misalnya di koneksi lambat), browser
  mengirim form dengan GET. Hasilnya `/login?email=...&password=...`, sehingga password tersimpan di riwayat browser
  dan log server/proxy.
- **Perbaikan:** `<form method="post" novalidate @submit.prevent="loginHandler">`. Handler `@click.prevent` di tombol
  dihapus. `novalidate` dipakai agar validasi tetap lewat toast di `loginHandler`, bukan popup bawaan browser.
- **Tes regresi:** `auth.spec.ts` → "submit sebelum hidrasi tidak membocorkan kredensial ke URL" (bundle JS diblokir).
  Tes ini gagal pada kode lama dan lolos setelah perbaikan.

## F-02 — Hydration mismatch di halaman `/login`

- **Lokasi:** `app/pages/login/index.vue`, `app/components/form/login.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** `definePageMeta()` dihapus dari komponen `components/form/login.vue` (tidak berefek di komponen; layout sudah diatur `pages/login/index.vue`). Tes `auth.spec.ts` memastikan `/login` tanpa peringatan hydration/definePageMeta di console; peringatan hydration mismatch tidak muncul lagi.
- **Gejala:** Console dev menampilkan `Hydration node mismatch` / `Hydration class mismatch` /
  `Hydration children mismatch` di `<FormLogin>`. HTML hasil SSR berbeda dengan render client.
  Saat ini tidak memecah fungsi, tetapi Vue harus membuang dan merender ulang node, dan berisiko menimbulkan bug UI.
- **Dugaan penyebab:** `definePageMeta()` dipanggil di dalam komponen `login.vue` (bukan halaman). Muncul peringatan
  "definePageMeta() is a compiler-hint helper ...". Perlu juga dicek apakah ada state yang berbeda antara server dan
  client, misalnya `systemSettingStore` untuk link "Lupa kata sandi?" yang hanya dimuat di client.
- **Cara reproduksi:** Buka `/login` di `npm run dev`, lihat console browser.

## F-03 — `depositBalance` tidak reaktif di halaman keranjang

- **Lokasi:** `app/pages/cart/index.vue:354`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Cek saldo memakai `balanceStore.depositBalance` langsung (tanpa destructure), jadi tombol ikut berubah saat saldo dimuat ulang. Tes regresi di `checkout.spec.ts`.
- **Gejala:** `const { depositBalance } = useBalanceStore()` men-destructure state Pinia, sehingga nilainya
  disalin satu kali saat setup dan tidak ikut berubah. `isSaldoInsufficient` memakai salinan ini.
  Jika saldo berubah selama halaman keranjang terbuka (login dari modal, `loadBalance({ force: true })`, top-up
  di tab lain lalu refresh store), tombol checkout tetap menilai berdasarkan saldo lama.
- **Saran perbaikan:** Pakai `balanceStore.depositBalance` langsung di computed (`balanceStore` sudah ada di file
  yang sama), atau `storeToRefs(useBalanceStore())`.
- **Tes yang perlu ditambahkan:** Buka keranjang dengan saldo kurang, ubah respons `/balance` lalu picu
  `loadBalance({ force: true })`. Tombol seharusnya berubah dari "Saldo Tidak Cukup" menjadi "Checkout".

## F-04 — Pengecekan saldo mengabaikan biaya aplikasi

- **Lokasi:** `app/pages/cart/index.vue`, computed `isSaldoInsufficient`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Dikonfirmasi dari BE: bayar SALDO memotong `total_amount` (subtotal + FEE_APP − diskon). Cek saldo keranjang memakai `orderTotal`. Tes regresi di `checkout.spec.ts`; aturan dicatat di `docs/domain-glossary.md`.
- **Gejala:** Saldo dibandingkan dengan `cartStore.subTotal`, sedangkan "Order total" yang ditampilkan =
  subtotal + biaya aplikasi (`FEE_APP`, default Rp 1.000) − diskon voucher. Contoh: subtotal Rp 50.000 dan saldo
  Rp 50.000 → tombol Checkout aktif, padahal total yang ditampilkan Rp 51.000. Kemungkinan BE menolak, atau
  tampilan total yang menyesatkan.
- **Perlu dikonfirmasi:** Untuk pembayaran SALDO, apakah biaya aplikasi ikut dipotong dari saldo, dan apakah
  diskon voucher mengurangi jumlah yang dipotong? Jika ya, bandingkan dengan `orderTotal`. Catat aturannya di
  `docs/domain-glossary.md`.

## F-05 — Nominal transfer di info rekening/WhatsApp ≠ Total Tagihan

- **Lokasi:** `app/pages/payment/[id].vue` (blok "Informasi Rekening Pembayaran" dan computed `waLink`)
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Dikonfirmasi dari BE: yang ditransfer `total_amount` (termasuk kode unik). Instruksi transfer & pesan WhatsApp memakai `total_amount ?? amount`. Assertion ditambahkan di `payment.spec.ts`.
- **Gejala:** Untuk `MANUAL_BANK`, teks "Transfer sejumlah Rp …" dan pesan WhatsApp memakai `payment.amount`.
  Padahal di kartu yang sama, "Total Tagihan" = `total_amount` (nominal + biaya aplikasi + kode unik − diskon).
  Contoh: amount 50.000, app_fee 1.000, kode unik 123 → Total Tagihan Rp 51.123, tetapi instruksi meminta
  transfer **Rp 50.000**. Akibatnya kode unik tidak ikut ditransfer (admin sulit mencocokkan mutasi) dan
  pembayaran kurang dari tagihan.
  Untuk deposit, "Saldo Masuk ke Akun" = amount + kode unik, tetapi instruksi transfer juga hanya `amount`.
- **Perlu dikonfirmasi:** Berapa nominal yang harus ditransfer buyer: `total_amount`? (Kemungkinan besar ya.)
  Jika ya, ganti ke `payment.total_amount ?? payment.amount` di kedua tempat, lalu tambahkan assertion di
  `payment.spec.ts` → "transfer manual: rincian, rekening, countdown & link WhatsApp".

## F-06 — "Tolak" memanggil `/payment/cancel`, bukan `/payment/reject`

> Catatan EP04-14 (2026-11-12): BE tidak punya `/payment/reject` dan status payment kini hanya `UNPAID`/`PAID`/`EXPIRED`/`CANCELLED`. Opsi filter "Ditolak" (`REJECTED`) di `/admin/payment` dihapus karena kini 400; `fetchRejectPayment` tetap tidak dipakai.

- **Lokasi:** `app/pages/admin/payment/index.vue` & `app/pages/admin/payment/[id].vue` (`handleReject`)
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Ditutup sesuai desain BE (EP04-14): tidak ada `/payment/reject`, "Tolak" = `/payment/cancel` → `CANCELLED`. `fetchRejectPayment` (endpoint tidak ada) dan `uploadPaymentProof` tidak dipakai; dibiarkan sebagai kode mati, hapus bila ingin bersih-bersih.
- **Gejala:** Tombol "Tolak" (dan toast "Pembayaran ditolak") memanggil `fetchCancelPayment` → `POST /payment/cancel/{id}`.
  `fetchRejectPayment` (`POST /payment/reject/{id}` dengan `reason`) ada di `composables/api/payment.ts` tetapi
  tidak pernah dipakai. Menurut `docs/domain-glossary.md`, `REJECTED` = admin menolak, `CANCELLED` = dibatalkan.
  Akibatnya payment yang "ditolak" admin kemungkinan berstatus `CANCELLED`, sehingga buyer melihat label
  "Deposit Dibatalkan" alih-alih "Admin menolak deposit", dan alasan penolakan tidak tercatat.
- **Perlu dikonfirmasi:** Apakah "Tolak" seharusnya memakai `/payment/reject` (dengan input alasan, misalnya
  `components/form/RejectTxModal.vue`)? Tes `payment.spec.ts` → "tolak pembayaran transaksi dari halaman detail"
  saat ini mengunci perilaku lama (`expect(calls).toEqual(['cancel'])`), jadi perbarui tes itu saat diperbaiki.
- **Terkait:** `uploadPaymentProof` (`POST /payment/proof/{id}`) juga tidak dipakai. Bukti transfer dikirim lewat
  WhatsApp, dan `payment_proof_url` hanya ditampilkan. Pastikan ini disengaja.

## F-07 — Filter "Semua Status" mengirim `status=ALL` ke BE

- **Lokasi:** `app/pages/admin/payment/index.vue:286` (`fetchAllPayments(..., filterStatus.value)`)
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Filter "Semua Status" tidak lagi mengirim `status` (pola yang sama dengan F-30).
- **Gejala:** Nilai default filter `'ALL'` diteruskan apa adanya, dan `status || undefined` di composable tidak
  menyaringnya. Request menjadi `GET /payment/all?status=ALL`. Halaman admin lain (finance, payment-channel,
  unprocessed payments) sudah mengubah `'ALL'` menjadi `undefined`. Jika BE tidak mengenal `ALL`, daftar bisa
  kosong atau error 400.
- **Saran perbaikan:** `filterStatus.value === 'ALL' ? '' : filterStatus.value`.
- **Pola serupa:** `app/pages/admin/penalty/index.vue:224` → `fetchPenaltyUsers(..., filterStatus.value)` juga
  mengirim `ALL`. Cek apakah BE penalty menerimanya.
- **Tes:** `payment.spec.ts` → 'filter "Semua Status" tidak mengirim parameter status' ditandai `test.fail()`.
  Hapus `test.fail()` setelah diperbaiki.

## F-08 — Deposit berstatus `PAID` tidak menampilkan keterangan apa pun

- **Lokasi:** `app/pages/payment/[id].vue` (blok "DEPOSIT ACTIONS")
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Status deposit di BE hanya UNPAID/PAID/EXPIRED/CANCELLED. Blok `DONE`/`COMPLETE` diganti `PAID`, blok `REJECTED` diganti `EXPIRED` ("Pembayaran kedaluwarsa"). Tes: deposit EXPIRED, dan tes 409 kini memakai `PAID`.
- **Gejala:** Blok status deposit menangani `UNPAID`, `DONE`/`COMPLETE`, `REJECTED`, dan `CANCELLED`. Status
  `PAID`, `IN_PROGRESS`, dan `EXPIRED` tidak punya keterangan, sehingga area itu kosong. Selain itu, `DONE` tidak
  tercantum di `docs/domain-glossary.md` (status payment: `UNPAID`, `IN_PROGRESS`, `PAID`/`COMPLETE`, `EXPIRED`,
  `CANCELLED`, `REJECTED`) maupun di `PaymentStatusBadge`.
- **Perlu dikonfirmasi:** Status apa saja yang mungkin untuk deposit, dan apakah `DONE` masih dipakai BE?

## F-09 — Tombol "Batalkan" pada pesanan PAID memanggil placeholder `addToCart`

- **Lokasi:** `app/pages/seller/order/[id].vue:90` (tombol) dan fungsi `addToCart` (sekitar baris 1118)
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Tombol "Batalkan" placeholder dihapus; pembatalan lewat "Tolak Pesanan". Tes diubah jadi regresi.
- **Gejala:** Di header detail pesanan berstatus `PAID` ada tombol merah "Batalkan". Saat diklik, yang muncul hanya
  toast sukses "Produk berhasil ditambahkan ke keranjang", tanpa request ke BE. Seller bisa mengira pesanan sudah
  dibatalkan padahal tidak terjadi apa-apa, lalu batas 24 jam konfirmasi terlewat.
- **Saran perbaikan:** Hapus tombolnya (aksi yang setara sudah ada: "Tolak Pesanan" di blok "Respon Pesanan!"), atau
  arahkan ke `openRejectModal(transaction.id)`.
- **Tes:** `seller-order.spec.ts` → 'tombol "Batalkan" pada pesanan PAID ...' ditandai `test.fail()`.

## F-10 — Validasi pesan kosong memakai `window.alert()`

- **Lokasi:** `app/pages/seller/order/[id].vue` → `submitDiscussion` (`alert('Pesan tidak boleh kosong')`)
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Pesan kosong tampil sebagai toast, bukan `alert()`; sekaligus di halaman transaksi buyer (pesan kosong dan gagal kirim).
- **Gejala:** Klik "Kirim Pesan" atau "Kirim Orderan" dengan pesan kosong memunculkan dialog native browser yang
  memblokir halaman. Ini tidak konsisten dengan pola toast di seluruh aplikasi (lihat `CLAUDE.md`: `useConfirm`/toast,
  bukan dialog browser).
- **Saran perbaikan:** `toast.add({ title: 'Pesan tidak boleh kosong', color: 'error' })`. Lebih baik lagi, nonaktifkan
  tombol saat pesan kosong. Cek apakah pola yang sama ada di halaman transaksi buyer (`pages/transaction/[id].vue`).
- **Tes:** `seller-order.spec.ts` → "kirim pesan kosong ditolak lewat toast, bukan alert browser" ditandai `test.fail()`.

## F-11 — Countdown langsung "habis" bila `expired_at` / `paid_at` null

- **Lokasi:** `app/pages/seller/order/[id].vue` → `updateCountdown` (UNPAID) dan `updateConfirmCountdown` (PAID)
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Countdown UNPAID di halaman seller & buyer memakai `getPaymentExpiry` (`expired_at`, atau `created_at` + 24 jam seperti scheduler BE); tombol bayar buyer tetap tampil. Countdown konfirmasi PAID tanpa `paid_at` tidak diubah (status PAID selalu punya `paid_at`).
- **Gejala:** `countdownSeconds` diawali 0, dan `updateCountdown` langsung `return` jika `expired_at` null. Akibatnya
  transaksi UNPAID tanpa `expired_at` (data lama) langsung menampilkan **"Waktu Pembayaran Habis! Transaksi akan
  dibatalkan otomatis"**. Padahal menurut `docs/domain-glossary.md`, fallback-nya `created_at` + 24 jam (sudah
  diimplementasikan di `utils/paymentDeadline.ts` → `getPaymentExpiry`). Hal yang sama terjadi pada countdown
  konfirmasi PAID jika `paid_at` null ("Batas waktu konfirmasi habis!").
- **Saran perbaikan:** Pakai `getPaymentExpiry(transaction)` untuk UNPAID dan `getTxConfirmCountdown` (sudah dipakai
  di halaman daftar) untuk PAID, ditambah `usePaymentNow()`, sehingga logika countdown tidak diduplikasi di halaman.
  Halaman ini punya 7 timer `setInterval` sendiri-sendiri dengan pola yang sama, jadi layak dirapikan.
- **Halaman buyer juga terkena:** `app/pages/transaction/[id].vue` punya salinan `updateCountdown` yang sama. Di sisi
  buyer dampaknya lebih besar: selain pesan "Waktu Pembayaran Habis!", tombol **"Lakukan Pembayaran" ikut hilang**
  (`v-if="!isCountdownExpired"`), padahal transaksi masih bisa dibayar.
- **Tes:** `seller-order.spec.ts` → "UNPAID tanpa expired_at: countdown memakai created_at + 24 jam" dan
  `transaction.spec.ts` → "UNPAID tanpa expired_at: countdown created_at + 24 jam & tombol bayar tampil", keduanya
  ditandai `test.fail()`.

## F-12 — Aksi permanen tanpa dialog konfirmasi

- **Lokasi:** `app/pages/seller/order/index.vue` & `[id].vue` → "Terima Pesanan"; `[id].vue` → "Terima Permintaan
  Pembatalan" dan "Batalkan Permintaan Pembatalan". Di sisi buyer (`app/pages/transaction/[id].vue`), "Batalkan
  Permintaan Pembatalan" juga langsung jalan tanpa konfirmasi.
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Dialog konfirmasi untuk Terima Pesanan (daftar & detail), Setujui/Tolak Pembatalan (seller), dan Tarik Pengajuan Pembatalan (buyer); label diganti dan ikon setujui dibedakan. Tes: "Batal" di dialog tidak memanggil BE.
- **Gejala:** Satu klik langsung memanggil BE, tanpa `useConfirm()`. "Terima Permintaan Pembatalan" bersifat final
  (transaksi dibatalkan dan dana dikembalikan), dan tombolnya bersebelahan dengan "Batalkan Permintaan Pembatalan".
  Kedua tombol memakai ikon `mdi:close-circle` dan label yang mirip, sehingga mudah salah klik.
- **Perlu dikonfirmasi:** Apakah aksi ini perlu dialog konfirmasi? Sebaiknya label tombol pembatalan juga diperjelas
  (misalnya "Tolak Pembatalan" / "Setujui Pembatalan") dan ikon tombol terima diganti.

## F-13 — Tolak pesanan 409 di halaman detail tidak menutup modal

- **Lokasi:** `app/pages/seller/order/[id].vue` → `handeRejectTxSubmit` (catch)
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Tolak 403/409 di halaman detail menutup modal lalu memuat ulang, sama dengan halaman daftar. Tes regresi di `seller-order.spec.ts`.
- **Gejala:** Di halaman daftar, error basi (403/409) menutup modal "Tolak Pesanan" lalu memuat ulang. Di halaman
  detail, data dimuat ulang tetapi modal tetap terbuka, sehingga seller bisa menekan "Tolak Pesanan" lagi untuk
  transaksi yang statusnya sudah berubah.
- **Saran perbaikan:** Samakan dengan halaman daftar: `isRejectingTxModal.value = false` saat `isStaleActionError(err)`.

## F-14 — Tombol "Kirim Orderan" tetap muncul di DELIVERED/DONE/ARBITRAGE

- **Lokasi:** `app/pages/seller/order/[id].vue` → computed `showSendOrderButton`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Sudah diselesaikan EP04-03: tombol "Kirim Orderan" hanya untuk PAID/IN_PROGRESS/REJECT/ARBITRAGE, sama dengan whitelist BE (`requireDeliverable`).
- **Gejala:** Tombol tampil untuk `IN_PROGRESS`, `DELIVERED`, `REJECT`, `ARBITRAGE`, dan `DONE`. Komentarnya berbunyi
  "hanya tampilkan tombol ... jika belum pernah kirim file order sebelumnya", tetapi kode tidak memeriksa `fileOrders`.
  Dialog konfirmasi menyebut "status transaksi akan berubah menjadi DELIVERED", padahal untuk `DONE`/`ARBITRAGE`
  perubahan itu kemungkinan tidak terjadi atau tidak diinginkan.
- **Perlu dikonfirmasi:** Di status mana seller boleh mengirim ulang orderan? (`REJECT` = "Perlu Diperbaiki"
  kemungkinan memang perlu.)

## F-15 — Kode mati di daftar pesanan seller

- **Lokasi:** `app/pages/seller/order/index.vue`
- **Status:** SELESAI
- **Perbaikan (2026-12-03):** `handleReject`, `isRejectingModal`, `rejectingId` (beserta `:loading` tombol "Tolak Pesanan" yang
  tidak pernah aktif), tombol status produk, dan `console.log('OPEN MODAL')` di kedua halaman dihapus. Tolak pesanan tetap lewat
  `handeRejectTxSubmit` (`seller-order.spec.ts` lulus sebelum dan sesudah).
- **Gejala:** Fungsi `handleReject` dan state `isRejectingModal` tidak pernah dipakai (yang terpakai
  `handeRejectTxSubmit`). Tombol "Aktifkan Product" / "Tangguhkan Product" dicek terhadap `tx.status === 'INACTIVE'/'ACTIVE'`,
  padahal itu status produk, bukan status transaksi, jadi tombol tersebut tidak pernah tampil dan tidak punya handler.
  `console.log('OPEN MODAL', ...)` juga masih tertinggal di kedua halaman.
- **Saran perbaikan:** Hapus kode yang tidak terpakai.

## F-16 — Tombol aksi buyer memanggil placeholder `alert()`

- **Lokasi:** `app/pages/transaction/index.vue` → `addToCart`; `app/pages/transaction/[id].vue` → `addToCart`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** "Beli Lagi" → halaman produk, "Tangguhkan" (daftar) → detail transaksi, "Batalkan" UNPAID dihapus (pembatalan dari halaman pembayaran, membatalkan seluruh isi pembayaran). Tes diubah jadi regresi.
- **Gejala:** Fungsi `addToCart` hanya berisi `alert('Add to cart clicked!')`, tetapi dipakai oleh:
  - daftar transaksi: "Beli Lagi" (DONE/COMPLETE), **"Batalkan"** (UNPAID), dan **"Tangguhkan"** (DELIVERED/DONE);
  - detail transaksi: "Beli Lagi" dan **"Batalkan"** (UNPAID).

  Buyer mengira transaksinya dibatalkan atau ditangguhkan, padahal tidak ada request ke BE. Alert bawaan browser juga
  berbahasa Inggris. "Tangguhkan" di halaman detail sudah benar (membuka `RequestArbitrageModal`), jadi di daftar
  cukup diarahkan ke detail atau memakai modal yang sama.
- **Saran perbaikan:** "Tangguhkan" di daftar → buka modal arbitrase atau tautkan ke detail. "Beli Lagi" → tambah
  produk ke keranjang lewat `cartStore`. "Batalkan" (UNPAID) → perlu endpoint batal transaksi UNPAID dari BE; jika
  belum ada, sembunyikan tombolnya (transaksi akan `EXPIRED` sendiri).
- **Tes:** `transaction.spec.ts` → "tombol \"Batalkan\" & \"Tangguhkan\" di daftar tidak memunculkan alert placeholder"
  ditandai `test.fail()`.

## F-17 — Form "Edit Penilaian" tidak terisi penilaian sebelumnya

- **Lokasi:** `app/pages/transaction/[id].vue` → `reviewRequest`, `handleReviewUpdate`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Form "Edit Penilaian" diisi dari review BUYER (`reviews.find(r => r.user_type === 'BUYER')`); edit tanpa perubahan mengirim nilai lama. Validasi komentar kosong tidak ditambah karena komentar opsional di BE.
- **Gejala:** `reviewRequest` diinisialisasi `{ rating: 5, comment: '' }` dan tidak pernah diisi dari `reviews`. Jika
  buyer sudah memberi penilaian (misalnya ⭐3 "Lumayan"), form edit tetap menampilkan ⭐5 dengan komentar kosong. Klik
  "Edit Penilaian" tanpa mengubah apa pun akan menimpa penilaian lama dengan ⭐5 dan komentar kosong. Tidak ada validasi
  komentar kosong di form baru maupun edit.
- **Catatan lain:**
  - Deteksi review buyer memakai `reviews[0]` / `reviews[1]` saja; lebih aman `reviews.find(r => r.user_type === 'BUYER')`.
  - `ConfirmDialog` "Selesaikan Pesanan" diberi `:error="rejectOrderError"`; error penolakan bisa tampil di dialog ini.
  - Fallback `tx_description ?? "Tidak ada ..."` tidak berlaku untuk string kosong (`''`), sehingga kotak alasan kosong.
- **Saran perbaikan:** Isi `reviewRequest` dari review buyer lewat `watch(reviews, ...)`, dan nonaktifkan tombol kirim
  jika komentar kosong.
- **Tes:** `transaction.spec.ts` → "edit penilaian: form terisi penilaian sebelumnya" ditandai `test.fail()`.

## F-18 — Filter status buyer tidak lengkap

- **Lokasi:** `app/utils/txStatusFilter.ts` → `buyerTxStatusFilters`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** BE menerima semua `TransactionStatus`. Filter buyer ditambah "Kiriman Ditolak" (REJECT), "Pengajuan Batal" (CANCEL_REQUEST), "Ditolak Penjual" (REJECTED).
- **Gejala:** Opsi filter buyer tidak memuat `REJECT` (buyer menolak hasil kiriman), `REJECTED` (seller menolak), dan
  `CANCEL_REQUEST` (buyer mengajukan batal). Ketiganya status yang dialami buyer, tetapi tidak bisa difilter.
- **Perlu dikonfirmasi:** Apakah sengaja disembunyikan, dan apakah endpoint `/tx/buyer` menerima ketiga status itu?

## F-19 — `/guarantee` tidak dilindungi login

- **Lokasi:** `app/middleware/auth-redirect.global.ts` → `authRequiredRoutes`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** `/guarantee` dan `/penalty` masuk `authRequiredRoutes`: pengunjung diarahkan ke `/login?redirect=...` tanpa memanggil BE.
- **Gejala:** Halaman `/guarantee` dan `/guarantee/[id]` butuh login, tetapi tidak ada di daftar. Pengunjung yang klik
  "Klaim Garansi" di footer tetap di halaman itu. Hasilnya bergantung pada respons BE: error di halaman, atau redirect
  401 dari `useApi` tanpa `?redirect=` sehingga setelah login tidak kembali ke halaman garansi.
- **Saran perbaikan:** Tambahkan `'/guarantee'` ke `authRequiredRoutes` (sesuai catatan di `CLAUDE.md`).
- **Tes:** `guarantee.spec.ts` → "pengunjung yang membuka /guarantee diarahkan ke login" ditandai `test.fail()`.
- **`/penalty` juga tidak ada di daftar.** Saat ini pengunjung tetap diarahkan ke `/login` karena BE membalas 401 dan
  `useApi` menanganinya, tapi tanpa `?redirect=` dan setelah halaman sempat tampil. Tambahkan `'/penalty'` sekalian.
  Tes `penalty.spec.ts` → "pengunjung yang membuka /penalty diarahkan ke login (lewat 401 BE)" lolos karena perilaku
  401 itu.

## F-20 — Pesan error BE pada aksi garansi hilang

- **Lokasi:** `app/composables/api/guarantee.ts` (semua mutasi: `fetchCreateGuarantee`, `fetchReviewGuarantee`,
  `fetchSendGuarantee`, `sendGuaranteeViaStock`); `app/pages/seller/guarantee/[id].vue`, `app/pages/transaction/[id].vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** `useApi` memasang pesan BE ke `message` dan `statusMessage` error HTTP (status, `data`, `response` tetap); reload saat 403/409 ditambahkan di detail garansi seller dan batal deposit (penarikan sudah reload).
- **Gejala:** Mutasi garansi tidak memakai `.catch(rethrowApiError(...))`, dan halaman menampilkan `err.message`. Untuk
  respons 4xx, isi toast menjadi teks teknis ofetch, misalnya **`Gagal [POST] "/backend/seller/guarantee/G-1/review": 409
  Conflict`**. Pesan BE (misalnya "Masa garansi produk sudah berakhir" atau "Klaim sudah diproses") tidak tampil. Selain
  itu, 403/409 (klaim sudah diproses otomatis atau sudah kena penalty) tidak memuat ulang data, sehingga tombol
  "Terima/Tolak Klaim" tetap tampil. Hanya `handleDoneViaStock` yang membaca `err.data?.message`.
- **Saran perbaikan:** Tambahkan `.catch(rethrowApiError('...'))` di composable, lalu di halaman panggil `refresh()` jika
  `isStaleActionError(err)`, seperti pola di `transaction.ts`.
- **Withdrawal juga terkena:** `cancelWithdrawal`, `approveWithdrawal`, `rejectWithdrawal` (`balance.ts`,
  `admin-withdrawal.ts`) tidak memakai `rethrowApiError`, dan halaman menampilkan `err.statusMessage`. Hasilnya hanya
  **"Conflict"** / "Bad Request". Contoh: seller membatalkan penarikan yang baru saja diproses admin → toast "Gagal
  Membatalkan — Conflict", dan tombol "Batalkan" tetap tampil karena riwayat tidak dimuat ulang. Hanya `fetchWithdrawal`
  (ajukan) yang sudah benar. `fetchBalanceTransfer` juga belum.
- **Penalty juga terkena:** semua mutasi di `penalty.ts` dan `penalty-rule.ts` (`applyPenalty`, `cancelPenalty`,
  `createPenaltyRule`, `updatePenaltyRule`, `fetchTogglePenaltyRule`) tidak memakai `rethrowApiError`, dan halaman
  menampilkan `err.statusMessage`. Contoh: membuat rule dengan ID yang sudah dipakai (409 "Rule ID sudah dipakai")
  hanya menampilkan "Gagal membuat rule — Conflict".
- **Deposit & transfer saldo juga terkena:** `fetchDepositBalance`, `fetchDepositCancel`, `fetchBalanceTransfer`
  (`balance.ts`) tidak memakai `rethrowApiError`.
  - Deposit ditolak BE (mis. "Masih ada deposit yang belum dibayar") hanya menampilkan "Deposit Gagal — Bad Request".
  - Batalkan deposit yang ternyata sudah dibayar (409) menampilkan teks generik "Lakukan refresh, lalu coba lagi"
    tanpa pesan BE, dan riwayat tidak dimuat ulang sehingga tombol "Batalkan" dan "Lanjut Bayar" tetap tampil.
  - Transfer saldo ditolak BE menampilkan "Bad Request" di form.
- **Tes:** `guarantee.spec.ts` → "klaim ditolak BE: pesan BE tampil di toast" dan "terima klaim basi (409): pesan BE
  tampil & data dimuat ulang"; `withdrawal.spec.ts` → "batalkan penarikan basi (409): pesan BE tampil & riwayat dimuat
  ulang" dan "tandai selesai basi (409): pesan BE tampil"; `penalty.spec.ts` → "tambah rule dengan ID duplikat (409)
  menampilkan pesan BE"; `balance.spec.ts` → "deposit ditolak BE (400)...", "batalkan deposit yang sudah dibayar
  (409)...", dan "transfer ditolak BE (400)...". Semuanya ditandai `test.fail()`.

## F-21 — Label status garansi diduplikasi

- **Lokasi:** `statusLabel`/`statusColor` di `app/pages/guarantee/index.vue`, `guarantee/[id].vue`,
  `seller/guarantee/index.vue`, `seller/guarantee/[id].vue`, dan `guaranteeStatusLabel` di `transaction/[id].vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Komponen `components/app/GuaranteeStatusBadge.vue` (prop `viewer` buyer/seller) dipakai di kelima tempat; label buyer kini seragam ("Menunggu Review Seller", "Sedang Diproses"), juga di detail transaksi. Typo "Kirim garansi garansi" diperbaiki. Duplikasi countdown/`downloadFile` dan skeleton saat `refresh()` belum disentuh.
- **Gejala:** Tidak ada `GuaranteeStatusBadge`, sehingga mapping dibuat ulang di lima tempat, bertentangan dengan
  konvensi `*StatusBadge`. Teksnya pun berbeda: `IN_REVIEW` = "Sedang Ditinjau" (detail transaksi) / "Menunggu Review
  Seller" (halaman garansi buyer); `IN_PROGRESS` = "Diproses" / "Sedang Diproses". Logika countdown dan `downloadFile`
  juga diduplikasi.
- **Catatan lain:** `refresh()` di `seller/guarantee/[id].vue` mengganti seluruh halaman dengan skeleton setiap selesai
  aksi. Ada juga typo "Kirim garansi garansi sebelum ..." di pesan countdown IN_PROGRESS.
- **Saran perbaikan:** Buat `components/app/GuaranteeStatusBadge.vue` (label buyer/seller lewat prop bila perlu), lalu
  pakai di kelima tempat.

## F-22 — Rumus "Potensi Anomali" withdrawal

- **Lokasi:** `app/pages/admin/withdrawal/[id].vue` → `isAnomalous`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Estimasi = transaksi COMPLETE − `amount` penarikan COMPLETED (tanpa deposit), diberi label "Estimasi Maksimal" karena fee transaksi & transfer ke saldo belanja tidak ada di ringkasan. Tes regresi di `withdrawal.spec.ts`.
- **Gejala:** Estimasi saldo yang bisa ditarik = total transaksi `COMPLETE` + **total deposit `PAID`** − total
  **`amount_received`** penarikan `COMPLETED`. Ada dua hal yang janggal jika dibandingkan dengan `docs/domain-glossary.md`:
  1. Deposit masuk ke **Saldo Belanja**, yang "hanya bisa dipakai belanja" dan tidak bisa ditarik. Menambahkannya membuat
     seller yang banyak top up tidak pernah terdeteksi anomali.
  2. Yang dipotong dari saldo jualan saat penarikan adalah `amount` (termasuk biaya admin), bukan `amount_received`.
     Estimasi menjadi terlalu besar sebesar total `WD_FEE`.

  Selain itu, transfer saldo jualan → belanja (`SALES_TO_DEPOSIT_TRANSFER`) dan penarikan `PENDING` lain tidak
  diperhitungkan. Perlu dicek juga apakah `total_amount` transaksi sudah dikurangi fee aplikasi.
- **Perlu dikonfirmasi:** Rumus yang benar menurut BE. Opsi yang lebih sederhana: pakai `sales_balance` + `sales_held`
  seller langsung dari BE.
- **Tes:** `withdrawal.spec.ts` → "detail: peringatan anomali ..." hanya menguji kasus deposit 0 (rumus saat ini).

## F-23 — `WD_FEE` fallback diam-diam & statistik admin per halaman

- **Lokasi:** `app/components/form/Withdrawal.vue`, `app/pages/admin/withdrawal/index.vue`, `[id].vue` → `wdFee`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Kartu statistik `/admin/withdrawal` memakai endpoint BE baru `GET /admin/withdrawal/summary` (seluruh data). Biaya admin & jumlah diterima di daftar/detail/modal memakai `admin_fee`/`amount_received` yang ditetapkan BE saat pengajuan (bukan WD_FEE saat ini dengan fallback 2500); "Tandai Selesai" tidak lagi mengirim `admin_fee` (BE mengabaikannya). Ganti filter tidak memuat dua kali. Sisa: form penarikan seller masih memakai fallback 2500 bila setting gagal dimuat (sama dengan default BE).
- **Gejala:**
  - Jika `/system/settings/public` atau `/system/settings/all` gagal dimuat, atau `WD_FEE` tidak ada, `wdFee` diam-diam
    bernilai **2500**. Di sisi admin, nilai ini **dikirim ke BE** sebagai `admin_fee` saat "Tandai Transfer Selesai".
    Akibatnya biaya yang dipotong bisa berbeda dari setting tanpa ada peringatan. Lebih aman jika BE yang menentukan
    fee, atau tombol dinonaktifkan sampai setting termuat.
  - Kartu statistik di `/admin/withdrawal` ("Menunggu", "Selesai", "Ditolak", "Total Dicairkan") dihitung dari isi
    **halaman aktif** saja, setelah filter. Contoh: dengan filter "Menunggu", "Selesai" selalu 0, dan "Total Dicairkan"
    hanya untuk 20 baris pertama.
  - Ringan: `useSystemSettingApi` di-import dua kali di `admin/withdrawal/index.vue`. `handleFilter` memanggil
    `refresh()` padahal `watch` sudah memicu fetch, sehingga request terkirim ganda.
- **Perlu dikonfirmasi:** Siapa sumber kebenaran `admin_fee` (FE atau BE)? Apakah ada endpoint ringkasan statistik
  withdrawal?

## F-24 — Refund/Selesaikan gagal menutup modal & alasan hilang

- **Lokasi:** `app/pages/admin/order/[id].vue` → `handleRefundTxSubmit`, `handleCompleteTxSubmit`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Modal refund/selesaikan hanya ditutup saat berhasil atau status basi (403/409); error lain tampil di modal (`refundTxError`/`completexError`) dan alasan tetap.
- **Gejala:** Kedua handler menutup modal di blok `finally`, jadi modal juga tertutup saat BE menolak dengan 400
  (mis. "Saldo escrow seller tidak mencukupi"). Pesan hanya tampil sebagai toast. Admin harus membuka ulang modal dan
  mengetik ulang alasannya. Prop `:error` (`refundTxError`, `completexError`) tidak pernah diisi, jadi pesan di dalam
  modal tidak pernah muncul.
- **Usulan:** Tutup modal hanya saat berhasil atau saat `isStaleActionError` (status sudah berubah). Untuk error lain,
  isi `refundTxError`/`completexError` dengan `apiErrorMessage(err)` dan biarkan modal terbuka.
- **Tes:** `admin-order.spec.ts` → "refund 400: modal tetap terbuka..." (`test.fail`).

## F-25 — Tombol Refund/Selesaikan muncul di status final

- **Lokasi:** `app/pages/admin/order/[id].vue` → tombol "Refund Transaksi" & "Selesaikan Transaksi" (`v-if="status !== 'COMPLETE'"`)
- **Status:** SELESAI (2026-11-11, EP04-02): keputusan pemilik, refund/selesaikan paksa hanya untuk `ARBITRAGE`. Tombol kini `v-if="status === 'ARBITRAGE'"` dan BE menolak status lain dengan 403.
- **Gejala:** Tombol hanya disembunyikan untuk `COMPLETE`. Transaksi yang sudah `REFUNDED`, `CANCELLED`, `REJECTED`,
  atau `EXPIRED` tetap menampilkan "Refund Transaksi" dan "Selesaikan Transaksi", begitu juga `UNPAID` (belum ada uang
  yang bisa direfund). Jika BE tidak menolak, transaksi bisa direfund dua kali atau "diselesaikan" setelah direfund.
  `docs/domain-glossary.md` saat ini menulis "selain `COMPLETE`", sesuai kode, tapi kemungkinan besar maksudnya hanya
  status yang uangnya masih di escrow.
- **Perlu dikonfirmasi:** Status apa saja yang boleh di-refund dan diselesaikan paksa oleh admin? Setelah itu perbarui
  `v-if` dan glossary.
- **Tes:** `admin-order.spec.ts` → "status final (REFUNDED) tidak menampilkan tombol..." dan "di luar ARBITRAGE tidak ada tombol..." (lulus).

## F-26 — Composable GET membuang pesan error BE

- **Lokasi:** `app/composables/api/transaction.ts` (`fetchBuyerTransactions`, `fetchTxSeller`, `fetchAllTx`),
  `order-discussion.ts`, `review.ts`, `product.ts`, `chat.ts`, `merchant.ts`, `system-setting.ts`, `auth.ts`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Pesan BE lewat `useApi`; `err.response._data` di `chat.ts`, `order-discussion.ts`, `review.ts`, `transaction.ts` diganti `rethrowApiError`; gangguan jaringan tampil "Tidak dapat terhubung ke server...". `DepositOld.vue` (tidak dipakai) masih memakai pola lama.
- **Gejala:**
  - Pola `catch (err) { throw createError({ statusMessage: err.message }) }` memakai pesan ofetch, bukan pesan BE.
    Contoh di `/admin/order` saat BE membalas 400 "Status tidak valid": alert tampil
    `Terjadi Kesalahan [GET] "/backend/tx/all?page=0&size=10&keyword": 400 Bad Request`.
  - `fetchCreateOrderDiscussion` membaca `err.response._data.message`. Jika error berasal dari `createError` di dalam
    `try` (respons `status !== 'success'`) atau dari gangguan jaringan, `err.response` undefined dan muncul
    `TypeError`, bukan pesan yang jelas.
- **Usulan:** Ganti dengan `.catch(rethrowApiError('fallback'))` seperti fungsi mutasi di `transaction.ts`. Ini satu
  perbaikan untuk seluruh pola, sejalan dengan F-20.
- **Tes:** `admin-order.spec.ts` → "error BE pada daftar menampilkan pesan BE" (`test.fail`).

## F-27 — Validasi pesan diskusi admin memakai `window.alert()`

- **Lokasi:** `app/pages/admin/order/[id].vue` → `submitDiscussion`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Sama dengan F-10: toast "Pesan tidak boleh kosong".
- **Gejala:** Sama dengan F-10 di halaman seller. Klik "Kirim Pesan" dengan textarea kosong memunculkan dialog browser
  `alert('Pesan tidak boleh kosong')`. Sebaiknya tampilkan toast atau pesan di bawah textarea, atau nonaktifkan tombol
  saat pesan kosong. Kemungkinan ada di halaman buyer juga; perbaiki sekaligus.
- **Tes:** `admin-order.spec.ts` → "pesan kosong divalidasi tanpa alert() browser" (`test.fail`).

## F-28 — Filter status admin tidak lengkap & teks Cancel Arbitrage

- **Lokasi:** `app/pages/admin/order/index.vue`, `app/pages/admin/order/[id].vue` → `handleCancelArbitrage`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Filter admin memakai `adminTxStatusFilters` (semua status BE), "Semua Status" tidak mengirim `status`, ganti filter satu request. Teks Indonesia: "Detail Pesanan", "Batalkan Arbitrase", dialog & toast menyebut transaksi kembali ke Dikirim (BE: `DELIVERED`, timer 24 jam diulang). Badge "Penjual Mengirim Pesanan" di bubble admin tidak mungkin muncul (BE hanya mengizinkan seller mengirim ORDER_DELIVERY/GUARANTEE). Kode mati Terima/Tolak di daftar admin dibiarkan.
- **Gejala:**
  - `statusOptions` admin tidak punya `DELIVERED`, `REJECT`, `CANCEL_REQUEST`, `REFUNDED`, `COMPLETE`, `EXPIRED`.
    Opsi "Selesai" memakai `DONE`, padahal `COMPLETE` juga berlabel "Selesai". Sebaiknya pakai ulang opsi dari
    `utils/txStatusFilter.ts` (lihat juga F-18).
  - `handleFilter` memanggil `refresh()` padahal `watch` sudah memicu fetch, sehingga request terkirim ganda (sama
    dengan F-23).
  - Kode mati: tombol Terima/Tolak di daftar dikomentari, tapi `handleConfirmOrder`, `handleReject`, dan
    `RejectTxModal` masih ada.
  - Dialog "Cancel Arbitrage" berteks "Tidak bisa dibatalkan lhooo. Yakin?" dan label tombol campur Inggris
    ("Cancel Arbitrage", "Order Detail"). Toast sukses "silahkan lakukan konfirmasi pesanan" juga tidak menyebut ke
    status apa transaksi kembali.
  - Bubble diskusi admin menampilkan badge "Penjual Mengirim Pesanan" untuk tipe `ORDER_DELIVERY`. Jika admin yang
    mengirim, labelnya menyesatkan.
- **Perlu dikonfirmasi:** Status tujuan `PATCH /tx/cancel/arbitrage` (glossary masih "⚠️ perlu konfirmasi"), dan opsi
  filter apa saja yang dibutuhkan admin.

## F-29 — Form penalty rule: normalisasi ID tidak jalan & form edit basi

- **Lokasi:** `app/components/form/PenaltyRuleModal.vue` (input Rule ID), `app/components/form/PenaltyRuleEditModal.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Normalisasi Rule ID lewat `watch` (kapital, spasi → underscore) + validasi `^[A-Z0-9_]+$`; modal edit diisi ulang setiap dibuka.
- **Gejala:**
  - Input Rule ID punya `@input` yang mengubah nilai ke huruf kapital dan spasi ke underscore. Listener itu berjalan
    sebelum `v-model` UInput memperbarui nilai, sehingga yang dikonversi adalah nilai lama, lalu langsung ditimpa nilai
    DOM. Hasilnya, mengetik `seller late` tetap menjadi `seller late` dan terkirim apa adanya ke BE. Hint "Huruf
    kapital, pisahkan kata dengan underscore" tidak ditegakkan, dan validasi juga tidak mengecek format.
  - Modal edit hanya mengisi form saat prop `rule` berubah (`watch(() => props.rule)`). Jika admin mengubah poin, klik
    "Batal", lalu membuka "Edit" rule yang sama, form masih berisi nilai yang dibatalkan (mis. 99). Jika admin lalu
    klik simpan, nilai itu ikut tersimpan.
- **Usulan:** Normalisasi lewat `watch(() => localForm.id)` atau `@update:model-value`, ditambah validasi regex
  `^[A-Z0-9_]+$`. Untuk modal edit, isi ulang form saat modal dibuka (`watch(() => props.modelValue)`), seperti
  `PenaltyRuleModal`.
- **Ringan:** Kartu statistik "Aktif", "Berlaku ke Seller", "Trigger Otomatis" dihitung dari halaman aktif saja
  (default 5 per halaman), sedangkan "Total Rule" dari `total_elements`.
- **Tes:** `penalty.spec.ts` → "Rule ID yang diketik dinormalisasi..." dan "edit dibatalkan lalu dibuka lagi..."
  (`test.fail`).

## F-30 — Manage penalty: `status=ALL` terkirim & WARNING tampil "Normal"

- **Lokasi:** `app/pages/admin/penalty/index.vue`, `app/components/form/PenaltyUserDetailSlideover.vue`,
  `app/pages/admin/penalty-user/index.vue` → `suspendLabel`/`suspendColor`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** "Semua" tidak mengirim `status`; WARNING tampil "Peringatan" (kuning) di ketiga salinan mapping; filter/cari tidak lagi memuat dua kali.
- **Gejala:**
  - `filterStatus` default `'ALL'`, dan `fetchPenaltyUsers` hanya membuang string kosong, jadi `status=ALL` selalu
    terkirim ke BE (sama dengan F-07). Jika BE memvalidasi enum, daftar gagal dimuat.
  - `suspendLabel` dan `suspendColor` tidak menangani `WARNING`. User berstatus peringatan tampil **"Normal"** dengan
    warna hijau, padahal di filter ada opsi "Peringatan" dan `BuyerPenaltyBanner` menampilkan "Peringatan Penalty".
    Mapping ini juga diduplikasi di 3 file; sebaiknya dijadikan satu komponen `SuspendStatusBadge`.
  - `handleFilter` dan pencarian memanggil `refresh()` sambil mengubah `page`, yang juga di-`watch`, sehingga
    request bisa terkirim dua kali.
- **Tes:** `penalty.spec.ts` → "filter \"Semua\" tidak mengirim status=ALL ke BE" dan "status WARNING tampil
  \"Peringatan\"..." (`test.fail`).

## F-31 — Slideover detail user tidak diperbarui setelah batalkan penalty

- **Lokasi:** `app/components/form/PenaltyUserDetailSlideover.vue`, `app/pages/admin/penalty/index.vue` → `selectedUser`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Setelah batalkan penalty, header slideover memakai data user terbaru dari daftar; gagal memuat riwayat tampil pesan BE + tombol coba lagi.
- **Gejala:**
  - Header slideover (poin aktif, status suspend) memakai objek `selectedUser` yang disalin saat baris diklik.
    Setelah penalty dibatalkan, riwayat dan daftar di belakangnya dimuat ulang, tetapi header tetap menampilkan poin
    lama (mis. tetap 10 padahal penalty sudah habis).
  - `loadDetail` tidak punya `catch`. Jika `/admin/penalty/user/{id}` gagal, muncul unhandled rejection dan slideover
    menampilkan "Tidak ada riwayat penalty.", seolah user bersih.
- **Usulan:** Setelah `penalty-cancelled`, ambil ulang user dari hasil refresh (cari berdasarkan `user.id`), atau
  sediakan endpoint stat per user. Tampilkan state error di slideover.
- **Tes:** `penalty.spec.ts` → "detail user: poin aktif di header ikut berubah..." (`test.fail`).

## F-32 — Halaman penalty-user yatim & aturan pengenaan penalty

- **Lokasi:** `app/pages/admin/penalty-user/index.vue`, `app/components/form/ApplyPenaltyModal.vue`,
  `app/pages/penalty/index.vue`, `app/pages/seller/penalty/index.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** `/admin/penalty-user` dihapus (dan dari `docs/api-map.md`). Modal kenakan penalty hanya menampilkan rule yang cocok dengan peran user, sama dengan `requireRuleFitsUser` di BE. Kartu "Poin Aktif" di `/penalty` & `/seller/penalty` memakai `/user/penalty/stat` (sama dengan banner). Sisa (rendah): batas 100 rule di modal, kartu "Masih Aktif"/"Kedaluwarsa" masih per halaman (BE tidak punya hitungan), penalty yang dibatalkan admin tampil sebagai "Kedaluwarsa" (BE tidak membedakan).
- **Gejala:**
  - `/admin/penalty-user` tidak ada di menu `layouts/admin.vue`, dan isinya hampir sama dengan `/admin/penalty`
    (default filter `NONE`, tanpa tombol kenakan penalty). Kemungkinan halaman lama; `docs/api-map.md` masih
    mencantumkannya.
  - Modal "Kenakan Penalty" menampilkan semua rule aktif tanpa melihat role user. Rule ber-`target_role` `BUYER` bisa
    dikenakan ke seller dan sebaliknya. Atribut `:disabled="!rule.is_active"` juga tidak berguna karena rule nonaktif
    sudah difilter.
  - Rule untuk modal diambil `fetchAllPenaltyRules(0, 100)`. Rule ke-101 dan seterusnya tidak bisa dipilih.
  - Kartu "Masih Aktif", "Kedaluwarsa", dan "Poin Aktif" di `/penalty` dan `/seller/penalty` dihitung dari halaman
    aktif (20 baris). Untuk user dengan banyak penalty, "Poin Aktif" bisa berbeda dari banner, yang memakai
    `/user/penalty/stat`. Sebaiknya kartu poin memakai stat yang sama.
  - Penalty yang dibatalkan admin: apakah masih dikembalikan BE di `/user/penalty`? Jika ya, FE tidak membedakannya
    dari yang aktif atau kedaluwarsa.
- **Perlu dikonfirmasi:** Hapus `/admin/penalty-user`? Apakah rule harus dibatasi sesuai role user?

## F-33 — Form deposit: metode default tidak valid

- **Lokasi:** `app/components/form/Deposit.vue` → `selectedPayment = ref('QRIS')`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Form deposit memilih otomatis metode non-SALDO pertama beserta channel aktif pertamanya.
- **Gejala:** `QRIS` adalah kode **channel** milik metode `TRIPAY`, bukan id metode. Saat form dibuka, tidak ada metode
  yang tampil terpilih, dan tombol "Deposit" nonaktif tanpa pesan apa pun. Pesan "Pilih metode pembayaran" di
  `validate()` tidak pernah muncul karena tombol sudah nonaktif lebih dulu. Watcher auto-pilih channel di
  `PaymentMethodSelector` juga tidak berjalan.
- **Usulan:** Default `selectedPayment` ke `null` dan tampilkan petunjuk "Pilih metode pembayaran". Alternatifnya,
  pilih otomatis metode pertama hasil filter setelah `fetchPaymentMethod`. Jika maksudnya QRIS sebagai default, set
  `selectedPayment = 'TRIPAY'` dan `selectedChannel = 'QRIS'`.
- **Ringan:**
  - `fetchPaymentMethod` memakai `$fetch` mentah, bukan `useApi`.
  - Biaya channel dihitung di FE (`fee_flat + fee_percent`). Pastikan sama dengan total dari BE, seperti F-05.
- **Tes:** `balance.spec.ts` → "deposit tanpa metode terpilih..." (`test.fail`).

## F-34 — Riwayat deposit gagal dimuat tampil sebagai kosong

- **Lokasi:** `app/pages/balance/index.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Riwayat deposit dan mutasi saldo memakai `error` dari `useAsyncData`: gagal muat tampil pesan BE dengan tombol "Coba lagi".
- **Gejala:**
  - Template mengecek `error`, yaitu `ref(null)` lokal yang tidak pernah diisi. `errorDepositHistory` dari
    `useAsyncData` tidak dipakai. Jika `/balance/deposit/history` gagal (500, timeout), halaman menampilkan
    "Belum ada riwayat deposit", seolah user belum pernah top up. Mutasi saldo juga tidak punya state error.
  - Ringan: `UPagination` riwayat deposit selalu tampil walau hanya 1 halaman (tidak ada cek `total_pages > 1`,
    beda dengan mutasi saldo). `handleDepositSuccess` tidak dipakai. Ada `v-else="balanceLoading"` yang keliru
    (tidak berpengaruh). `fetchDepositCancel` masih punya `console.log(res)`.
- **Usulan:** Pakai `errorDepositHistory` dengan `apiErrorMessage`, dan tambahkan state error untuk mutasi saldo.
- **Tes:** `balance.spec.ts` → "riwayat deposit gagal dimuat..." (`test.fail`).

---
## F-35 — Pesan error BE hilang di aksi produk seller

- **Lokasi:** `app/composables/api/product.ts` (`createProduct`, `updateProduct`, `deactivateProduct`, `activateProduct`)
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** `useApi` memasang pesan BE ke `message` dan `statusMessage` error HTTP (status, `data`, `response` tetap).
- **Gejala:** `catch` meneruskan `err.statusMessage`, yaitu teks status HTTP dari ofetch ("Conflict", "Bad Request"),
  bukan `message` dari BE. Seller tidak tahu alasannya, mis. "Produk yg sudah di suspend/delete tidak bisa diedit",
  "Category not found", atau "Qty maksimal tidak boleh lebih kecil dari qty minimal".
- **Usulan:** Perbaiki bersama F-20/F-26 dengan `rethrowApiError`. Halaman create/edit juga menampilkan judul toast
  "Gagal Simpan User".
- **Tes:** `seller-product.spec.ts` → "F-35: gagal tangguhkan..." dan "F-35: error BE saat simpan..." (`test.fail`).

---
## F-36 — Edit produk Otomatis selalu meminta unggah ulang file

- **Lokasi:** `app/pages/seller/product/edit/[[id]].vue`, `validateProduct`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Cek `product.auto_config?.file_url`.
- **Gejala:** Validasi memeriksa `product.value?.auto_config_file_url`. Field itu tidak ada di `ProductResponse`
  (file ada di `auto_config.file_url`), sehingga selalu `undefined`. Seller tidak bisa menyimpan perubahan apa pun
  (harga, nama) pada produk Otomatis tanpa mengunggah ulang file lampiran. Tidak tertangkap `npm run build` karena
  build tidak menjalankan pemeriksaan tipe.
- **Usulan:** Ganti dengan `product.value?.auto_config?.file_url`.
- **Tes:** `seller-product.spec.ts` → "F-36: edit produk Otomatis..." (`test.fail`).

---
## F-37 — Teks menyesatkan di halaman produk seller

- **Lokasi:** `app/pages/seller/product/index.vue`, `create/index.vue`, `edit/[[id]].vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Toast aktifkan: "diajukan ke admin"; form edit produk ACTIVE menampilkan peringatan kembali ke review; toast simpan "Produk berhasil dibuat/diperbarui" / "Gagal menyimpan produk"; pesan banding WA menyebut status sebenarnya; petunjuk upload JPG/PNG/WEBP, 5 MB, 1500×1500; validasi gambar lewat toast, bukan `alert()`. Halaman produk admin (`admin/product/create`, `edit`) masih memakai `alert()` untuk validasi gambar.
- **Gejala:**
  - "Aktifkan" pada produk INACTIVE menampilkan "Produk telah diaktifkan", padahal BE memindahkannya ke `REVIEW`.
  - Edit produk `ACTIVE` mengembalikannya ke `REVIEW` (hilang dari katalog sampai disetujui admin), tanpa peringatan.
    Toast sukses edit berbunyi "Berhasil membuat product", toast gagal "Gagal Simpan User".
  - Pesan WA "Ajukan Banding" selalu menyebut status NONACTIVE, juga untuk produk SUSPEND.
  - Petunjuk upload menyebut "SVG, PNG, JPG or GIF (max. 2MB)" dan "Resolusi max 1024x1024", sedangkan
    `imageHelper` menerima JPG/PNG/WEBP, 5 MB, 1500×1500 (BE: JPG/PNG/WEBP, 5 MB). Validasi gagal memakai `alert()`.
- **Usulan:** Sesuaikan teks; tampilkan catatan "Perubahan akan ditinjau admin" di form edit produk aktif; ganti
  `alert()` dengan pesan di bawah field.

---
## F-39 — Pesan error BE hilang di review verifikasi admin

- **Lokasi:** `app/composables/api/verification.ts` (`approveVerification`, `rejectVerification`, `editVerifiedUser`),
  `app/pages/admin/verification/[id].vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Pesan BE tampil; setujui/tolak yang gagal memuat ulang detail dan menutup modal bila sudah tidak PENDING; edit hanya mengirim field yang berubah (tanpa perubahan: tidak memanggil BE).
- **Gejala:**
  - Composable tidak menangkap error, halaman memakai `err.statusMessage` (teks status HTTP). Admin melihat
    "Bad Request" untuk "NIK ini sudah terverifikasi pada akun lain", "Pengajuan ini sudah direview sebelumnya",
    atau "Verifikasi dengan NIK ini pernah dicabut admin".
  - Pengajuan yang sudah direview admin lain tidak memuat ulang detail, jadi tombol Setujui/Tolak tetap tampil.
  - Modal edit berkata "Hanya field yang diubah yang akan dikirim", padahal semua field dikirim (field opsional
    kosong dikirim sebagai `""`).
- **Usulan:** `rethrowApiError` + `apiErrorMessage`; muat ulang detail saat 400/409 status basi; kirim hanya field
  yang berbeda dari data awal.
- **Tes:** `verification.spec.ts` → dua tes "F-39: ..." (`test.fail`).

---
## F-40 — Form daftar toko tidak sesuai aturan BE

- **Lokasi:** `app/pages/merchant/create/index.vue`, `app/composables/api/merchant.ts` (`registerMerchant`),
  `app/middleware/auth-redirect.global.ts`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Validasi disamakan dengan BE (logo wajib, nama 5–50 setelah trim, deskripsi ≤ 1000, JPG/PNG/WEBP ≤ 2 MB), teks Indonesia, pesan BE di toast, `/merchant/create` wajib login.
- **Gejala:**
  - Logo wajib di BE (`Logo tidak boleh null`) tetapi tidak dicek di FE; nama kosong juga lolos (cek hanya
    `name && length < 5`). Hasilnya 400 dari BE dengan toast "Bad Request".
  - FE menerima GIF, BE hanya JPG/PNG/WEBP. Petunjuk upload menyebut SVG/GIF.
  - Error BE (mis. 409 "Nama toko sedang dipakai, coba lagi", 403 "Admin tidak dapat membuat toko") tampil sebagai
    teks status HTTP. Judul toast "Gagal Simpan User", pesan validasi berbahasa Inggris.
  - `/merchant/create` tidak termasuk rute wajib login: pengunjung melihat form dan baru dilempar ke `/login`
    setelah menekan Save.
- **Usulan:** Samakan validasi dengan BE, `rethrowApiError`, teks Indonesia, tambahkan rute ke `authRequiredRoutes`.
- **Tes:** `verification.spec.ts` → "F-40: ..." (`test.fail`).

---
## F-41 — Rekening bank: pesan BE hilang dan gagal muat tampil kosong

- **Lokasi:** `app/pages/seller/bank-account/index.vue`, `app/composables/api/bank-account.ts`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** Pesan BE tampil di form; `fetchBankAccount` hanya mengubah 404 jadi `null`, error lain tampil sebagai alert dengan tombol "Coba lagi".
- **Gejala:**
  - `handleSubmit` memakai `err.statusMessage` (teks status HTTP). Pesan BE, mis. "Nomor rekening tidak valid", hilang.
  - Halaman tidak punya state error. BE membalas 404 bila rekening belum ada, jadi `fetchBankAccount` melempar dan
    halaman menampilkan "Belum ada rekening bank". Karena semua error diperlakukan sama, 500/timeout juga tampil
    sebagai "belum ada rekening", padahal rekening seller tersimpan.
- **Usulan:** `apiErrorMessage(err)` di form; di `fetchBankAccount`, 404 → `null`, error lain dilempar dan halaman
  menampilkan alert error dengan tombol muat ulang.
- **Tes:** `bank-account.spec.ts` → dua tes "F-41: ..." (`test.fail`).

---
## F-42 — Filter "Semua Status" produk admin mengirim `status=ALL`

- **Lokasi:** `app/composables/api/product.ts` → `getAllProductsAdmin`, `app/pages/admin/product/index.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-19):** `status` tidak dikirim bila `'ALL'`.
- **Gejala:** Nilai awal filter `''` (tidak dikirim), tetapi setelah admin memilih status lain lalu kembali ke
  "Semua Status", nilai `'ALL'` terkirim. `GET /api/products/all` memetakan `status` ke enum `Status`, jadi BE
  membalas 400 dan daftar produk tidak tampil.
- **Tes:** `admin-product-list.spec.ts` → "filter status: ... (F-42)" (merah di kode lama: `status=ALL`).

---
## F-43 — Halaman create/edit produk admin yatim dan tidak bisa dipakai

- **Lokasi:** `app/pages/admin/product/create/index.vue`, `app/pages/admin/product/edit/[[id]].vue`
- **Status:** SELESAI
- **Gejala:** Tidak ada tautan ke kedua halaman (daftar, review, dan detail admin hanya menautkan `/admin/product/view`).
  Halaman memakai `createProduct`/`updateProduct` yang memanggil endpoint seller (`@CurrentSeller`), sehingga admin
  ditolak 403. Validasi gambar memakai `alert()`.
- **Perbaikan (2026-11-22):** Kedua halaman dihapus. PRD FR-2.5 hanya meminta admin meninjau produk (setujui, tolak,
  nonaktifkan, tangguhkan); membuat/mengubah produk tetap hak seller. Bila kelak dibutuhkan, perlu endpoint admin di BE
  (dengan alasan & audit log) lebih dulu.
- **Tes:** `admin-product-view.spec.ts` → "Halaman create/edit produk admin dihapus (F-43)": kedua rute 404 dan tidak ada
  request tulis (merah di kode lama).

---
## F-44 — Ulasan produk tidak dimuat saat halaman dibuka

- **Lokasi:** `app/pages/product/[id].vue` → `useAsyncData` ulasan
- **Status:** SELESAI
- **Perbaikan (2026-11-20):** `watch` ditambah `() => product.value?.id`.
- **Gejala:** Produk dan ulasan sama-sama `server: false`. Fetch ulasan pertama berjalan saat produk belum termuat
  sehingga mengembalikan `null`, dan `watch` hanya memantau halaman/rating/kata kunci. Akibatnya `/review/product/{id}`
  tidak pernah dipanggil: jumlah ulasan tampil 0 dan calon pembeli tidak melihat ulasan, padahal ulasan adalah
  bahan pertimbangan utama sebelum membeli.
- **Tes:** `catalog.spec.ts` → "ulasan pembeli tampil; filter rating dikirim ke BE" (merah di kode lama).

---
## F-45 — Pesan chat hilang saat gagal dikirim

- **Lokasi:** `sendChatHandler` di `app/pages/chat/index.vue`, `app/pages/seller/chat/index.vue`, `app/pages/admin/chat/index.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-20):** Reset pesan, file, dan produk lampiran dipindah dari `finally` ke jalur sukses.
- **Gejala:** Blok `finally` selalu mengosongkan kolom pesan, file, dan produk yang dilampirkan. Saat BE menolak
  (mis. toko ditangguhkan) atau koneksi putus, toast error tampil tetapi pesan yang diketik hilang sehingga harus
  diketik ulang. Pola sama dengan F-26 di diskusi pesanan.
- **Catatan:** Cabang `message.trim() === ''` yang mengisi kolom dengan "Pesan wajib diisi" tidak bisa tercapai karena
  tombol Kirim nonaktif untuk pesan kosong/spasi; dibiarkan sebagai kode mati.
- **Tes:** `chat.spec.ts` → tiga tes "... (F-45)" (buyer, seller, admin; merah di kode lama).

---
## F-46 — Tipe broadcast notifikasi tidak dikenal BE

- **Lokasi:** `app/components/form/BroadcastNotificationModal.vue` → `notificationTypeOptions`
- **Status:** SELESAI
- **Perbaikan (2026-11-20):** Opsi diganti dengan nilai enum BE: INFO, SYSTEM_INFO, WARNING, URGENT, PROMOTION (sama dengan modal kirim ke user).
- **Gejala:** Tiga dari lima opsi (`ORDER_UPDATE`, `PAYMENT_INFO`, `PENALTY_NOTICE`) tidak ada di `NotificationType`
  (`USER_INFO`, `SELLER_INFO`, `ADMIN_INFO`, `SYSTEM_INFO`, `INFO`, `URGENT`, `WARNING`, `PROMOTION`). Jackson gagal
  membaca body sehingga BE membalas 400 dan broadcast tidak terkirim.
- **Ringan (belum diubah):** Ikon di daftar notifikasi memetakan `ORDER`/`PAYMENT`/`PENALTY`, yang juga tidak ada di enum
  BE, sehingga semua notifikasi memakai ikon bawaan.
- **Tes:** `notification.spec.ts` → "broadcast: semua opsi tipe ada di enum BE (F-46)" (merah di kode lama).

---
## F-47 — "Tandai Semua Dibaca" tidak memperbarui daftar notifikasi buyer

- **Lokasi:** `app/pages/notification/index.vue` → `handleReadAll`, `handleRead`
- **Status:** SELESAI
- **Perbaikan (2026-11-20):** Helper `setReadAt` mengganti `data.value` dengan objek baru.
- **Gejala:** `data` dari `useAsyncData` di Nuxt 4 berupa `shallowRef`. Mengubah `n.read_at` langsung tidak memicu
  render ulang, sehingga setelah "Tandai Semua Dibaca" (BE sukses, toast tampil) titik belum dibaca dan tombol per item
  tetap ada. "Tandai Dibaca" satu item kebetulan tampak berfungsi karena `readingId` ikut berubah.
- **Tes:** `notification.spec.ts` → "daftar: belum dibaca ditandai; tandai dibaca & tandai semua memanggil BE" (merah di kode lama).

---
## F-48 — Nominal saldo kategori keuangan

- **Lokasi:** FE `app/composables/api/finance.ts` (`fetchCategoryTotals`, dihapus), `app/pages/admin/finance/category/index.vue`;
  BE `FinanceService.adjustCategoryBalance`, `FinanceCategory`
- **Status:** SELESAI
- **Perbaikan (2026-11-20):** FE menampilkan `category.balance` dari BE. BE memperbarui saldo dengan
  `UPDATE ... SET balance = balance + :amount` dan `@DynamicUpdate`; `docs/migration-finance-category-balance.sql` (repo BE)
  menghitung ulang saldo yang sudah meleset. Urutan rilis: BE → SQL → FE.
- **Gejala:**
  - FE menjumlah sendiri seluruh jurnal non-void per kategori dengan menelusuri `/admin/finance/journal` (200 per halaman,
    maks. 100 halaman) setiap kali halaman dibuka. Setelah 20.000 entri jurnal, total diam-diam terpotong.
  - BE sebenarnya menyimpan `balance` per kategori, tetapi pembaruannya baca-ubah-tulis tanpa lock: di tes BE, 12
    pencatatan otomatis bersamaan @Rp 1.000 hanya menyisakan saldo Rp 1.000. Edit/toggle kategori juga menulis ulang
    saldo lama.
- **Tes:** `finance.spec.ts` → "nominal saldo dari balance kategori di BE ... (F-48)" (merah di kode lama).

---
## F-49 — Kategori otomatis muncul di form jurnal manual

- **Lokasi:** `app/pages/admin/finance/journal/index.vue` → `categoryOptions`
- **Status:** SELESAI
- **Perbaikan (2026-11-20):** Pilihan kategori disaring `is_active && !is_auto`.
- **Gejala:** BE menolak jurnal manual ke kategori otomatis ("Category ini hanya untuk pencatatan otomatis sistem"), tetapi
  kategori itu tetap ditawarkan di form, sehingga admin baru tahu setelah menekan simpan.
- **Tes:** `finance.spec.ts` → "form tambah jurnal tidak menawarkan kategori otomatis sistem (F-49)" (merah di kode lama).

---
## F-50 — Filter voucher Suspended ditolak BE

- **Lokasi:** `app/pages/admin/voucher/index.vue` → `statusFilterOptions`, `app/types/voucher/VoucherResponse.ts`
- **Status:** SELESAI
- **Perbaikan (2026-11-20):** Nilai filter `SUSPEND` sesuai enum `Status` BE.
- **Gejala:** Memilih "Suspended" mengirim `status=SUSPENDED`; BE `parseStatus` menjawab 400 "Status tidak valid: SUSPENDED".
- **Tes:** `master-data.spec.ts` → "filter Suspended mengirim status SUSPEND sesuai enum BE (F-50)" (merah di kode lama).

---
## F-51 — Status SUSPENDED di halaman metode pembayaran

- **Lokasi:** `app/pages/admin/payment-method/index.vue`, `app/types/payment-method/PaymentMethod{Request,Response}.ts`
- **Status:** SELESAI
- **Perbaikan (2026-11-20):** Semua nilai status memakai `SUSPEND`.
- **Gejala:** BE menyimpan status `SUSPEND`, sedangkan FE menyaring dan menghitung `SUSPENDED`: filter "Suspended" kosong,
  kartu "Suspended" selalu 0, dan memilih Suspended di form Edit mengirim nilai yang tidak dikenal enum BE (ditolak).
- **Tes:** `master-data.spec.ts` → "metode berstatus SUSPEND dari BE ikut filter ... (F-51)" dan "edit status ke Suspended
  mengirim SUSPEND (F-51)" (keduanya merah di kode lama).

---
## F-52 — ADMIN biasa bisa men-suspend kategori lewat Edit

- **Lokasi:** BE `CategoryService.updateCategory` (`ALLOWED_STATUS` termasuk `SUSPEND`, endpoint `@CurrentAdmin`);
  FE `app/pages/admin/category/index.vue` → `statusItems`
- **Status:** SELESAI (2026-11-22); sebelumnya DITERIMA (2026-11-20). BE `docs/test-scenarios/09-category.md` CAT-AUTHZ-02/04
- **Gejala:** Tombol nonaktifkan (`PATCH /category/suspend/{id}`) khusus SUPER_ADMIN (CAT-AUTHZ-02), tetapi form Edit
  menawarkan status Suspend ke semua admin dan BE menerimanya. Kategori yang disuspend juga bisa diaktifkan lagi lewat Edit,
  padahal komentar halaman menyebut tidak ada jalan untuk mengaktifkan kembali.
- **Keputusan (2026-11-22):** suspend kategori tidak perlu sampai SUPER_ADMIN. BE `PATCH /api/category/suspend/{id}` jadi
  `@CurrentAdmin`; FE tombol nonaktifkan tidak lagi dikunci, konfirmasi menyebut kategori bisa diaktifkan lagi lewat Edit.
- **Tes:** `master-data.spec.ts` → "ADMIN/SUPER_ADMIN: nonaktifkan ... (F-52)" (ADMIN merah di kode lama);
  BE `CategorySuspendEndpointTest` (ADMIN 200, SELLER 403; merah di kode lama).

---
## F-53 — Tautan System Settings membuka salinan halaman chat

- **Lokasi:** `app/pages/admin/dashboard/index.vue` (kartu System Settings, `quickActions`), `app/layouts/admin.vue`,
  `app/pages/admin/settings/index.vue` (dihapus)
- **Status:** SELESAI
- **Perbaikan (2026-11-20):** Tautan ke `/admin/settings/system`; halaman salinan chat (label "Chat") dihapus; menu
  Members & Notifications (tanpa halaman) dihapus dari sidebar.
- **Tes:** `settings.spec.ts` → "dashboard: tautan System Settings membuka halaman setting ... (F-53)" (merah di kode lama).

---
## F-54 — Setting baru default publik

- **Lokasi:** `app/components/form/FormSystemSettingModal.vue`, `app/pages/admin/settings/system/index.vue` → `openCreateModal`
- **Status:** SELESAI
- **Perbaikan (2026-11-20):** `is_public` default `false`.
- **Gejala:** Setting publik dikembalikan `/system/settings/public` ke siapa pun; dengan default tercentang, setting internal
  (mis. batas atau kunci konfigurasi) bisa terbuka tanpa disadari.
- **Tes:** `settings.spec.ts` → "tambah setting: default privat ..." (merah di kode lama).

---
## F-55 — Gagal memuat system setting tampak seperti daftar kosong

- **Lokasi:** `app/pages/admin/settings/system/index.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-20):** Error `useAsyncData` ditampilkan; Reload dan simpan/hapus memakai `refresh()`.
- **Gejala:** Bila BE gagal, halaman menampilkan "Belum ada system setting", sehingga admin bisa mengira setting hilang lalu
  membuat ulang.
- **Tes:** `settings.spec.ts` → "gagal memuat: pesan error tampil ..." (merah di kode lama).
- **Terkait (BE):** key duplikat dulu dijawab 500 "Internal server error"; kini 409 `Key "X" sudah dipakai setting lain`
  (SETTING-EDGE-01, repo BE).

---
## F-56 — Kolom password lama berlabel "Confirm Password"

- **Lokasi:** `app/pages/profile/index.vue`
- **Status:** SELESAI
- **Gejala:** Setelah mengisi password baru, muncul dua kolom berlabel "Confirm Password"; yang kedua sebenarnya password lama.
  User yang mengisi password baru di kedua kolom ditolak "Invalid old password", dan BE mencatat percobaan gagal sampai akun
  dikunci sementara (`ACCOUNT_LOCKED`).
- **Perbaikan (2026-11-21):** Label "Password Baru" dan "Password Lama" (placeholder "Password saat ini").
- **Tes:** `profile.spec.ts` → "ganti password: kolom password lama berlabel jelas ..." (merah di kode lama).

---
## F-57 — Username tampak bisa diubah, tapi diabaikan BE

- **Lokasi:** `app/pages/profile/index.vue`; BE `UserService.updateUser` tidak pernah mengubah username
- **Status:** SELESAI
- **Perbaikan (2026-11-21):** Field dikunci seperti email dan tidak lagi dikirim. Bila username memang boleh diubah, perlu
  dukungan BE (cek unik, dampak ke tampilan toko/chat) lebih dulu.
- **Tes:** `profile.spec.ts` → "username tidak bisa diubah ..." (merah di kode lama).

---
## F-58 — Nomor HP dan alamat tidak bisa dikosongkan

- **Lokasi:** `app/pages/profile/index.vue` → `onSubmit`
- **Status:** SELESAI
- **Gejala:** Field hanya dikirim bila berisi; BE memperlakukan field yang tidak dikirim sebagai "tidak diubah". User yang
  menghapus nomor HP/alamatnya melihat toast berhasil, tetapi data lama tetap tersimpan.
- **Perbaikan (2026-11-21):** `phoneNumber` dan `address` dikirim selama bernilai string, termasuk kosong.
- **Tes:** `profile.spec.ts` → "mengosongkan HP & alamat ikut dikirim ..." (merah di kode lama); BE
  `UserServiceIntegrationTest.updateUser_emptyPhoneAndAddress_clearsThem`.

---
## F-59 — Aturan format avatar berbeda dengan BE

- **Lokasi:** `app/pages/profile/index.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-21):** Teks "JPG, PNG, atau WEBP (maks. 2MB)" dan validasi klien tanpa GIF, sama dengan
  `UserService.updateUser` di BE.
- **Tes:** `profile.spec.ts` → "avatar GIF ditolak di klien ..." (merah di kode lama).

---
## F-60 — Gagal memuat profil tampak seperti profil kosong

- **Lokasi:** `app/pages/profile/index.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-21):** Pesan "Gagal memuat profil" dan tombol Save nonaktif sampai profil termuat.
- **Tes:** `profile.spec.ts` → "gagal memuat profil ..." (merah di kode lama).

---
## F-61 — Daftar pembayaran menampilkan subtotal

- **Lokasi:** `app/pages/payment/index.vue`
- **Status:** SELESAI
- **Gejala:** Payment transfer manual Rp 50.000 dengan biaya aplikasi & kode unik tampil Rp 50.000 di daftar, padahal
  tagihannya Rp 51.123 (halaman detail sudah benar sejak F-05).
- **Perbaikan (2026-11-22):** `total_amount ?? amount`.
- **Tes:** `payment.spec.ts` → "baris: total tagihan (bukan subtotal) ..." (merah di kode lama).

---
## F-62 — Label status pembayaran menyebut jenis yang salah

- **Lokasi:** `app/components/app/PaymentStatusBadge.vue` (dipakai `/payment`, `/payment/[id]`, `/balance`, admin payment)
- **Status:** SELESAI
- **Perbaikan (2026-11-22):** `CANCELLED` → "Dibatalkan", `EXPIRED` → "Kedaluwarsa".
- **Tes:** `payment.spec.ts` → "baris: ..."; assertion lama di `balance.spec.ts` & `payment.spec.ts` disesuaikan.

---
## F-63 — Ganti jumlah per halaman menampilkan daftar kosong

- **Lokasi:** `app/pages/payment/index.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-22):** `page` di-reset ke 0 saat jumlah per halaman berubah.
- **Tes:** `payment.spec.ts` → "ganti jumlah per halaman dari halaman 2 ..." (merah di kode lama).
- **Catatan:** tombol "Lihat Bukti" di daftar tidak pernah tampil: BE tidak punya `payment_proof_url` (kode mati, lihat F-06).

---
## F-64 — Gagal memuat diskusi tampak seperti belum ada diskusi

- **Lokasi:** `app/pages/transaction/[id].vue`; pola sama di `app/pages/seller/order/[id].vue` dan `app/pages/admin/order/[id].vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-22):** Ketiga halaman: `UAlert` "Gagal memuat diskusi" dari error `useAsyncData`.
- **Tes:** `transaction.spec.ts`, `seller-order.spec.ts`, `admin-order.spec.ts` → "gagal memuat diskusi ..." (merah di kode lama).

---
## F-65 — Pesan baru tidak terlihat setelah dikirim

- **Lokasi:** `app/pages/transaction/[id].vue` → `submitDiscussion`; pola sama di halaman seller & admin
- **Status:** SELESAI
- **Gejala:** BE mengurutkan diskusi lama → baru (`createdAt ASC`). Dengan 20+ pesan, setelah kirim halaman 1 di-refresh dan
  pesan baru ada di halaman 2; buyer bisa mengira pesan gagal lalu mengirim ulang.
- **Perbaikan (2026-11-22):** Setelah kirim, pindah ke halaman terakhir.
- **Tes:** `transaction.spec.ts`, `seller-order.spec.ts`, `admin-order.spec.ts` → "lebih dari satu halaman ..." (merah di kode lama).

---
## F-66 — SLA dan jam layanan di Hubungi Kami tidak sesuai PRD

- **Lokasi:** `app/pages/hubungi-kami/index.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-22):** Catatan email memakai `CS_SLA_TEXT` ("Diproses maks. 1×24 jam kerja (setiap hari 11.00–21.00 WIB)");
  setting `OPERATIONAL_HOURS_*` kosong → "11.00–21.00 WIB".
- **Data dev (perlu dicek di prod):** `OPERATIONAL_HOURS_WEEKDAY` = "08.00 - 20.00 WIB", `OPERATIONAL_HOURS_WEEKEND` = "13.00 - 18.00 WIB",
  berbeda dengan jam CS di PRD §3 (setiap hari 11.00–21.00 WIB). Setting menang atas fallback, jadi nilainya perlu disamakan.
- **Tes:** `static-pages.spec.ts` → "kontak & media sosial dari setting publik ..." (merah di kode lama).

---
## F-67 — Satu grup setting gagal menyembunyikan semua kontak

- **Lokasi:** `app/pages/hubungi-kami/index.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-22):** `Promise.allSettled`; grup yang berhasil tetap tampil.
- **Tes:** `static-pages.spec.ts` → "media sosial gagal dimuat ..." (merah di kode lama).

---
## F-68 — Format Rupiah mengikuti bahasa browser

- **Lokasi:** `app/pages/cart/index.vue` (Subtotal), `app/components/u/PaymentMethodSelector.vue` (saldo)
- **Status:** SELESAI
- **Perbaikan (2026-11-22):** `toLocaleString('id-ID')`, sama dengan tempat lain.
- **Tes:** `checkout.spec.ts` → "Voucher publik di keranjang" (merah di kode lama).

---
## F-69 — Dashboard admin menghitung dari 20 transaksi terbaru

- **Lokasi:** `app/pages/admin/dashboard/index.vue`
- **Status:** SELESAI
- **Gejala:** `fetchAllTx(0, 20)` dipakai untuk kartu "Total Pendapatan", "Perlu Ditinjau", rincian status, dan grafik 6 bulan.
  Arbitrase di luar 20 transaksi terbaru tidak terhitung, jadi kartu bisa 0 padahal ada sengketa menunggu.
- **Perbaikan (2026-11-22):** "Perlu Ditinjau" = `arbitrage_pending` dari `/admin/alerts`; kartu "GMV 6 Bulan" & grafik dari
  `/admin/metrics/monthly` (`gmv`); rincian status diberi label "20 transaksi terbaru"; data belum/gagal dimuat → "-".
- **Tes:** `admin-dashboard.spec.ts` (merah di kode lama).

---
## F-70 — Badge stok admin dari halaman aktif

- **Lokasi:** `app/pages/admin/stock/index.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-22):** BE `GET /api/admin/stock/summary` (filter sama dengan `/api/admin/stock`, termasuk `status` &
  `merchant_id`; DELETED tidak dihitung) dan FE `getAdminStockSummary`, dimuat ulang tiap daftar berubah (pola F-38).
- **Tes:** `admin-stock.spec.ts` → "badge status dari ringkasan BE ..." (merah di kode lama); BE `AdminStockSummaryEndpointTest`.

---
## F-71 — Konten contoh dan kontak hardcoded di halaman statis

- **Lokasi:** `app/pages/tentang-kami`, `app/pages/blog`, `app/pages/karir`, `app/components/app/Header.vue`
- **Status:** SELESAI
- **Gejala:** Angka "10K+ Produk / 1K+ Seller / 50K+ Transaksi / 99% Kepuasan" tanpa dasar (klaim menyesatkan saat go-live);
  artikel blog contoh bertanggal 2025 dengan "Baca selengkapnya" tanpa tujuan; lowongan contoh dengan tombol "Lamar" tanpa aksi;
  nomor header `085855558813` dan email `support@adsentral.id`/`careers@adsentral.id` berbeda dengan setting `CONTACT`.
- **Perbaikan (2026-11-22):** Statistik dihapus; blog & lowongan kosong (pesan "Belum ada ..."); kontak header, Tentang Kami, dan
  tombol kirim CV dari setting `CONTACT` lewat `useContactSettings` (satu request, di-cache).
- **Tes:** `static-pages.spec.ts` → "Konten statis tanpa data contoh" (merah di kode lama).
- **Catatan:** link `wa.me` memakai `WA_NUMBER` apa adanya tanpa awalan negara; nilai dev `+6283818213645` benar, tetapi
  isian `08...` akan membuka nomor yang salah. Menu `items` di `Header.vue` (salinan contoh Nuxt UI) tidak dipakai (kode mati).

---
## F-72 — Diskon voucher basi setelah jumlah barang berubah

- **Lokasi:** `app/pages/cart/index.vue`
- **Status:** SELESAI
- **Gejala:** Voucher persen 10% dipakai pada subtotal Rp 100.000 (diskon Rp 10.000); jumlah dinaikkan ke Rp 150.000 → tetap
  tampil diskon Rp 10.000, padahal BE menghitung Rp 15.000. Jumlah diturunkan di bawah minimal transaksi → voucher tetap
  terpasang, checkout ditolak BE.
- **Perbaikan (2026-11-22):** `watch(subTotal)` memanggil `checkVoucher` ulang; respons yang sudah basi diabaikan; gagal →
  voucher dilepas dan pesan BE tampil.
- **Tes:** `checkout.spec.ts` → "voucher dicek ulang saat jumlah berubah ..." (merah di kode lama).

---
## F-73 — Produk suspend masih bisa dibuka form edit

- **Lokasi:** `app/pages/seller/product/index.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-22):** Tombol Edit tidak tampil untuk SUSPEND (BE `updateProduct` 409); keterangan NONACTIVE: alasan ada
  di notifikasi, perbaiki lewat Edit untuk review ulang (BE: NONACTIVE → REVIEW saat diedit). Alasan tolak/suspend tidak
  disimpan di produk (hanya notifikasi & `audit_logs`), jadi tidak bisa ditampilkan di daftar tanpa perubahan BE.
- **Tes:** `seller-product.spec.ts` → "Produk ditolak / suspend" (merah di kode lama).

---
## F-74 — Format logo/banner toko berbeda dengan BE

- **Lokasi:** `app/pages/seller/profile/index.vue`
- **Status:** SELESAI
- **Perbaikan (2026-11-22):** "JPG, PNG, atau WEBP (maks. 2MB)", validasi tanpa GIF (BE `validateMerchantImage`).
- **Catatan:** BE mengabaikan nilai kosong saat update toko, jadi deskripsi tidak bisa dikosongkan dan jam operasional tidak
  bisa dikembalikan ke "24 Jam" dari form (butuh perubahan kontrak BE).
- **Tes:** `seller-profile.spec.ts` (merah di kode lama).

---
## F-75 — Estimasi pendapatan memakai persen biaya yang salah

- **Lokasi:** `app/pages/admin/product/view/[[id]].vue`, `app/pages/seller/product/create/index.vue`,
  `app/pages/seller/product/edit/[[id]].vue`
- **Status:** SELESAI
- **Gejala:** Seller terverifikasi melihat biaya `TRX_FEE` (dev: 10%) padahal dipotong `TRX_FEE_VERIFIED` (5%); bila setting
  tidak terbaca, FE memakai 5% sementara default BE 10%.
- **Perbaikan (2026-11-22):** `app/utils/trxFee.ts` → `trxFeePercentFor(settings, verified)`; status verifikasi dari
  `product.verified_seller` (admin) atau merchant yang dimuat ulang (seller). Halaman create/edit admin tidak diubah (yatim, F-43).
- **Tes:** `seller-product.spec.ts` & `admin-product-view.spec.ts` → "... (F-75)" (merah di kode lama).
- **Catatan lain dari tes P2:** `ChatProductModal.isValid` selalu benar (membandingkan ref), tidak berdampak karena tombol
  dinonaktifkan tanpa pilihan; `TransactionItem.vue` tidak dipakai (tombol tanpa aksi, kode mati); tombol Tangguhkan seller hanya
  di status REJECT walau BE mengizinkan PAID/IN_PROGRESS/DELIVERED/CANCEL_REQUEST/DONE (pilihan UX, BE tetap penjaga);
  impor CSV/paste stok men-trim nilai, jadi password berawalan/berakhiran spasi berubah.

## F-76 — Autofill browser mengisi kolom Password Baru di profil

- **Lokasi:** `app/pages/profile/index.vue` (tiga `UInput type="password"`: password baru, konfirmasi, password lama)
- **Status:** SELESAI (2026-11-30)
- **Gejala:** Chrome dengan password tersimpan untuk domain ini mengisi "Password Baru" secara otomatis; karena konfirmasi dan password lama tampil bila `new_password` terisi, user yang hanya ingin mengubah nama/HP melihat kolom password dan simpan bisa gagal atau mengganti password tanpa sengaja.
- **Usulan:** `autocomplete="new-password"` pada password baru dan konfirmasi, `autocomplete="current-password"` pada password lama (juga kolom password hapus akun); tes E2E memastikan atributnya ada.
- **Perbaikan:** `UInput` bawaan memberi `autocomplete="off"`, yang diabaikan Chrome untuk kolom password. Password baru dan konfirmasi kini `new-password`, password lama dan password hapus akun `current-password`.
- **Tes:** `profile.spec.ts` → "kolom password memakai autocomplete ..." (merah di kode lama: `off`).

## F-77 — Nilai status suspend FE berbeda dengan enum BE

- **Lokasi:** `app/types/penalty/PenaltyUserResponse.ts`, `app/pages/admin/penalty/index.vue`, `app/components/form/PenaltyUserDetailSlideover.vue`, `app/components/app/BuyerPenaltyBanner.vue`, `app/pages/seller/dashboard/index.vue`
- **Status:** SELESAI
- **Gejala:** BE (`UserSuspendStatus`, `openapi.yaml`) mengirim `NONE`/`WARNING`/`SUSPENDED`/`PERMANENT_SUSPENDED`. FE membandingkan dengan `TEMPORARY`/`PERMANENT`, sehingga user tersuspend tampil "Normal" (hijau) di `/admin/penalty`, filter "Suspended Sementara/Permanen" mengirim `status=TEMPORARY`/`PERMANENT` yang tidak dikenal BE, kartu "Suspend Permanen" selalu 0, banner pembeli memakai gaya peringatan, dan dashboard seller tidak menyebut suspend. Ditemukan 2026-11-25 saat membuat tombol Lepas Suspend (T-54 BE).
- **Perbaikan (2026-11-25):** nilai enum BE dipakai di tipe dan semua pembanding; kartu "Disuspend" hanya menghitung `SUSPENDED`/`PERMANENT_SUSPENDED` (WARNING bukan suspend).
- **Tes:** `penalty.spec.ts`: mock memakai enum BE; tes baru label permanen + kartu, filter, dashboard seller, banner (merah di kode lama: 9 tes).

## F-78 — Tandai selesai penarikan tanpa referensi transfer

- **Lokasi:** `app/composables/api/admin-withdrawal.ts` (`approveWithdrawal`, body `{}`), dialog "Konfirmasi Transfer Selesai" di `app/pages/admin/withdrawal/index.vue` dan `[id].vue`
- **Status:** SELESAI (2026-11-25)
- **Gejala:** BE `PATCH /admin/withdrawal/{id}/complete` menerima `admin_notes` (`WithdrawalActionRequest`) dan mencatatnya di audit, SOP S4 meminta CS mengisinya dengan referensi transfer, tetapi dialog FE tidak punya kolom catatan. Hasil pilot: withdrawal `WD20261125YGYFT4` COMPLETED dengan `admin_notes` kosong. Riwayat/detail hanya menampilkan `admin_notes` untuk REJECTED.
- **Usulan:** kolom "Referensi transfer" di dialog (wajib atau minimal sangat dianjurkan, keputusan pemilik), dikirim sebagai `admin_notes`; tampilkan juga di detail/riwayat COMPLETED. Tes E2E: body berisi `admin_notes` ter-trim.
- **Perbaikan:** `approveWithdrawal(id, transferRef)` mengirim `{ admin_notes }`. Dialog "Konfirmasi Transfer Selesai" (daftar dan detail) punya kolom wajib "Referensi Transfer" (maks 255; kosong → "Referensi transfer harus diisi.", tanpa request). Daftar menampilkan `Ref: …` dan detail menampilkan "Referensi Transfer" di Info Proses untuk COMPLETED. Wajib di FE saja; BE tetap menerima catatan kosong (API langsung). Tes `withdrawal.spec.ts`: 4 merah di kode lama.

## F-81 — XSS tersimpan ke panel admin lewat deskripsi produk

- **Lokasi:** `app/pages/admin/product/view/[[id]].vue` (div deskripsi, `v-html="product.description"`)
- **Status:** SELESAI (2026-12-01)
- **Gejala:** BE menyimpan deskripsi produk apa adanya. Halaman publik `product/[id].vue` menyanitasinya dengan DOMPurify, tetapi detail produk panel admin merendernya mentah. Seller bisa menulis `<img src=x onerror=…>`; saat CS atau super admin membuka produk itu dari antrean review atau daftar produk, skripnya berjalan di origin admin. Token akses ada di memori, tetapi skrip bisa memanggil `/backend/user/refresh` (cookie httpOnly ikut terkirim) lalu memakai API admin/super admin. Ditemukan saat UAT-52 di staging (dari kode; payload tidak ditanam di staging).
- **Perbaikan:** helper `sanitizeProductDescription` di `app/utils/productDescription.ts` memegang satu daftar tag/atribut (sama dengan yang dulu ditulis langsung di halaman publik) dan dipakai di halaman admin dan publik.
- **Tes:** `admin-product-view.spec.ts` → "deskripsi dari seller disanitasi …" (merah di kode lama: `window.__f81` = 1 karena `onerror` berjalan).

## F-85 — Kotak "Tidak ada kategori" keluar dari card di layar HP

- **Lokasi:** `app/components/app/CategoryPreview.vue` (kotak kosong dan kotak error, bagian Category di beranda)
- **Status:** SELESAI (2026-12-12)
- **Gejala:** saat belum ada kategori, kotak "Tidak ada kategori" di beranda melebar melewati tepi kanan card. `UAlert` berlebar penuh dan diberi margin `m-4`, jadi lebar card + margin kiri melebihi card (di 412 px: tepi kanan kotak 411, card 396). Kotak error di komponen yang sama memakai pola yang sama. Ditemukan pemilik di staging 2026-12-12 setelah DB direset tanpa data demo (persiapan UAT manusia); prod juga mengalami keadaan ini saat go-live sebelum kategori dibuat.
- **Perbaikan:** margin dilepas dari `UAlert` dan jaraknya dipindah ke padding pembungkus (`p-4`), sama dengan pembungkus skeleton loading.
- **Tes:** `mobile-layout.spec.ts` → "beranda tanpa kategori: kotak "Tidak ada kategori" tidak keluar dari card" (merah di kode lama: tepi kanan 411 > 396).
- **Pola sama, belum diubah:** kotak error berlebar penuh dengan `class="m-4"` juga ada di `pages/notification/index.vue`, `pages/seller/notification/index.vue`, `pages/admin/notification/index.vue`, dan `pages/penalty/index.vue` (hanya tampil saat BE gagal).

## F-86 — Menu drawer HP dan menu Profil tidak sesuai peran

- **Lokasi:** `app/components/app/Sidebar.vue` (isi drawer yang dibuka tombol ☰ di `Header.vue`, hanya layar HP), `app/components/app/AuthButtons.vue` (menu Profil desktop)
- **Status:** SELESAI (2026-12-12)
- **Gejala:** pengunjung yang belum login membuka menu drawer dan melihat **Buat Merchant** serta **Logout**. Dropdown Profil di desktop (`AuthButtons.vue`) sudah hanya tampil setelah login, tetapi `Sidebar.vue` selalu menyusun ketiga grup menu. Ditemukan pemilik saat UAT manusia di staging.
- **Perbaikan:** grup Buat Merchant/Kelola Toko dan grup Logout hanya disusun bila `authStore.isAuthenticated`. Grup pertama (Info Akun, Riwayat Pesanan, dst.) tetap tampil; untuk pengunjung semuanya diarahkan ke `/login` oleh `auth-redirect`.
- **Diperluas (ditemukan saat memperbaiki, dikerjakan atas persetujuan pemilik 2026-12-12):** drawer juga menampilkan "Saldo Belanja : Rp 0" untuk pengunjung dan Saldo Belanja untuk akun admin (menu Profil desktop sudah menyembunyikannya, EP04-09), dan SUPER_ADMIN melihat "Buat Merchant" di drawer maupun menu Profil desktop karena pemeriksaan peran hanya `role === 'ADMIN'`. Kini Saldo Belanja hanya untuk user non-admin yang login, dan Dashboard Admin memakai `authStore.isAnyAdmin` di kedua menu.
- **Tes:** `mobile-layout.spec.ts` → "menu drawer pengunjung: tanpa Logout dan Buat Merchant (F-86)" (merah di kode lama: Logout ditemukan 1; kini juga mengecek Saldo Belanja), "menu drawer pembeli yang login: Logout dan Buat Merchant tetap ada (F-86)", "menu drawer ADMIN / SUPER_ADMIN: Dashboard Admin, tanpa Buat Merchant dan Saldo Belanja (F-86)" (merah di kode lama); `admin-dashboard.spec.ts` → "menu Profil SUPER_ADMIN: Dashboard Admin, bukan Buat Merchant (F-86)" (merah di kode lama).

## F-87 — Tombol menu drawer dan komponen `info` berwarna biru di luar palet

- **Lokasi:** `app/components/app/Header.vue` (tombol ☰, hanya layar HP), `app/app.config.ts`, `app/assets/css/main.css`
- **Status:** SELESAI (2026-12-12)
- **Gejala:** tombol memakai `color="info"`, yang di Nuxt UI bawaan berwarna biru, di atas header navy. Palet Adsentral hanya Navy/Teal (`app.config.ts`, `main.css`). Ditemukan pemilik saat UAT manusia di staging.
- **Perbaikan:** `color="neutral" variant="subtle"`, sama dengan tombol ikon lain di header (lonceng, chat, keranjang, cari). Ditambah `aria-label="Buka menu"` (sebelumnya tombol tanpa nama, hanya ikon).
- **Diperluas (atas persetujuan pemilik 2026-12-12):** `color="info"` dipakai 46 kali di tempat lain (mis. tombol Terima Pesanan seller, badge metode bayar, badge status "Menunggu konfirmasi", alert sinkron keranjang). Daripada mengganti satu per satu, `info` dipetakan ke skala `navy` di `app.config.ts`, dan `main.css` memakai shade 700 (`--ui-info: var(--ui-color-info-700)` = #284A6E, biru baja, titik acuan palet; teks putih di atasnya 9:1). Tidak ada kelas `blue-*`/`sky-*` yang ditulis langsung di `app/`.
- **Tes:** `mobile-layout.spec.ts` → "tombol menu drawer memakai warna palet, bukan info (biru muda) (F-87)" (merah di kode lama: kelas `bg-info`) dan "warna info … memakai biru baja palet #284A6E (F-87)" (merah di kode lama: `oklch(62.3% 0.214 259.815)`, biru bawaan).

## F-88 — Bar filter halaman daftar admin bertumpuk di layar HP

- **Lokasi:** card filter di atas daftar pada `app/pages/admin/category`, `account-type`, `finance/category`, `finance/journal`, `order`, `payment`, `payment-channel`, `payment-method`, `penalty`, `penalty-rule`, `product`, `product/review`, `users`, `verification`, `voucher`, `withdrawal`
- **Status:** SELESAI (2026-12-12)
- **Gejala:** bar memakai `flex-col sm:flex-row`, jadi di bawah 640 px kolom cari, pilihan jumlah per halaman, Refresh, dan Tambah Kategori masing-masing satu baris, rata tengah. Ditemukan pemilik saat UAT manusia di staging.
- **Perbaikan:** bar `flex flex-wrap`; kolom cari tetap `w-full sm:w-64` (satu baris penuh di HP), tiga kontrol lainnya sebaris di bawahnya dengan Tambah Kategori rata kanan (`ml-auto`). Lebar yang tersedia di 412 px hanya 332 px, sedangkan ketiganya butuh sekitar 374 px, jadi di HP Refresh tampil sebagai ikon dan teks Tambah Kategori diringkas "Tambah"; `aria-label` tetap "Refresh" dan "Tambah Kategori". Desktop tidak berubah.
- **Diperluas (atas persetujuan pemilik 2026-12-12):** pola yang sama diterapkan ke 15 halaman daftar admin lain. Kolom cari `flex-1` menjadi `w-full sm:w-auto sm:flex-1`; pilihan jumlah per halaman `w-24` (sebelumnya `w-full` di HP); teks aksi yang tidak muat di 360 px diringkas di HP: "Tambah" (Tipe Akun, Kategori, Voucher, Admin), "Catat" (Catat Manual), "Sync" (Sync dari Tripay), "Kenakan" (Kenakan Penalty); "Tambah Metode" muat tanpa diringkas. Badge "Filter toko/seller #…" di `admin/product` dan `admin/withdrawal` dipindah ke setelah Refresh agar tidak memisahkan per halaman dan Refresh. Di `finance/journal` filter Tahun/Bulan tidak selebar penuh, jadi tiga kontrol dibungkus grup `flex w-full sm:contents` (di desktop grupnya lebur). `admin/stock` sudah sebaris sejak awal, hanya diberi tes. Halaman admin yang hanya punya tombol Refresh (audit log, garansi, metrik, ringkasan keuangan, jurnal gagal, pembayaran tidak terproses) tidak diubah. `docs/conventions.md` diperbarui ke pola baru.
- **Tes:** `mobile-layout.spec.ts` → "/admin/… 360 px: jumlah per halaman, Refresh, dan … sebaris (F-88)", 17 halaman (merah di kode lama untuk 16 halaman: selisih posisi vertikal 44 px).

## F-89 — Isi menu drawer terpotong di tepi kiri

- **Lokasi:** `app/components/app/Header.vue` (`<LazyAppSidebar class="...">` di dalam `UDrawer`)
- **Status:** SELESAI (2026-12-12)
- **Gejala:** isi drawer diberi `min-w-96` (384 px) + `m-4`, sedangkan drawer kiri Nuxt UI dibatasi lebar layar dikurangi 2rem dan memakai `flex-row-reverse`, sehingga kelebihannya terpotong di sisi kiri: ikon dan huruf pertama tiap menu hilang ("nfo Akun"). Terjadi di semua HP di bawah 448 px (item mulai di x = −42 px di 412 px, −94 px di 360 px). Ditemukan Claude saat memverifikasi F-86 dengan tangkapan layar.
- **Perbaikan:** `min-w-96` diganti `min-w-72` (288 px + margin 32 px muat sampai 360 px).
- **Tes:** `mobile-layout.spec.ts` → "menu drawer 412 px / 360 px: item tidak terpotong di tepi kiri (F-89)" (merah di kode lama).

## F-90 — Form dan daftar seller/pembeli bertumpuk atau terpotong di layar HP

- **Lokasi:** `pages/seller/product/create/index.vue`, `pages/seller/product/edit/[[id]].vue`, `pages/seller/order/index.vue`, `pages/seller/chat/index.vue`, `pages/chat/index.vue`, `pages/admin/chat/index.vue`, `pages/profile/index.vue`, `pages/merchant/create/index.vue`, `pages/payment/[id].vue`, `components/form/ChatModalBuyer.vue`, `components/form/ChatModalSeller.vue`, `components/seller/SummaryTile.vue`
- **Status:** SELESAI (2026-12-12)
- **Gejala (412 px):** pemilik melaporkan form `seller/product/create` menumpuk di HP saat UAT manusia, lalu halaman seller dan pembeli lain diaudit di 412 px (spec yang ada dijalankan dengan viewport HP dan screenshot; halaman admin ditangani F-88).
  - Form buat/edit produk, profil, dan Buat Merchant memakai `grid grid-cols-1 sm:grid-cols-2`, tetapi beberapa field diberi `col-span-2` tanpa prefix. Di grid satu kolom itu membuat kolom implisit kedua, sehingga field lain berpasangan di kolom sempit dan label bertumpuk dengan input ("Nama Produk" menimpa "Slug", "Stock" menimpa "Minimal Pembelian").
  - Kotak unggah berlebar tetap: banner produk `w-96`, tiga foto tambahan `w-64` sebaris (form buat dan tiga kotak "Ubah Foto Tambahan" di form edit), avatar profil serta logo/banner Buat Merchant `w-96`.
  - Daftar pesanan seller: gambar 160 px + isi + kolom status/tombol dalam satu baris, sehingga label status dan tombol Terima/Tolak Pesanan terpotong di kanan (tombol di 650 px).
  - Detail pembayaran: breadcrumb dan tombol Refresh satu baris tanpa wrap, Refresh di 507 px (tidak terlihat).
  - Chat pembeli, seller, dan admin: empat tombol balasan cepat satu baris, terjepit sampai teks turun 2–3 baris dan terpotong di tepi kartu.
  - Ringkasan produk seller (dashboard dan daftar produk): label "Produk sedang direview"/"Produk diblokir" terpotong menjadi "Produk seda…".
- **Perbaikan:** `col-span-2` → `sm:col-span-2`; kotak unggah `w-full sm:w-96`/`w-full sm:w-64` dan barisnya `flex-col sm:flex-row`; daftar pesanan seller memakai pola daftar transaksi pembeli F-84 (gambar `size-20 sm:size-40`, status dan tombol turun ke baris kedua); baris breadcrumb detail pembayaran dan baris balasan cepat chat (halaman dan modal) boleh turun baris; label ringkasan seller hanya dipotong mulai `sm`. Tampilan desktop tidak berubah.
- **Tes:** `mobile-seller.spec.ts` (buat produk, edit produk, daftar pesanan), `mobile-buyer.spec.ts` (profil, Buat Merchant, detail pembayaran), dan `mobile-chat.spec.ts` (balasan cepat di chat pembeli, seller, admin), semuanya merah di kode lama.
- **Chat admin:** baris balasan cepat yang sama di `pages/admin/chat/index.vue` ikut diperbaiki di commit lanjutan (diserahkan sesi F-88 agar ketiga halaman chat ada di satu temuan).

## F-91 — Detail produk admin menumpuk dan tombol stok admin melar di layar HP

- **Lokasi:** `pages/admin/product/view/[[id]].vue`, `pages/admin/stock/index.vue`
- **Status:** SELESAI (2026-12-13)
- **Gejala (412 px):** pemilik melaporkan form `admin/product/view/{id}` menumpuk di HP saat UAT manusia.
  - Grid detail `grid-cols-1 sm:grid-cols-2` berisi tiga blok `col-span-2` tanpa prefix (Deskripsi, judul Konfigurasi Pengiriman Otomatis, Deskripsi Pesan Otomatis). Di grid satu kolom itu membuat kolom implisit kedua selebar isi deskripsi, sehingga kolom pertama (Nama Produk, Slug, Merchant, Harga, dst.) terjepit sampai input tidak terlihat. Pola sama dengan F-90.
  - Stok admin yang dibuka dari detail seller (`?merchant_id=`): badge "Filter toko #…" berada di baris yang sama dengan jumlah per halaman, Refresh, dan Reset tanpa wrap; teks badge turun beberapa baris dan ketiga kontrol ikut melar setinggi 56 px.
- **Audit halaman admin lain:** spec yang membuka halaman admin (27 file, 211 tes) dijalankan di 412 px. Di akhir tiap tes diukur secara otomatis, tanpa screenshot: grid `grid-cols-1` yang punya lebih dari satu kolom, kontrol yang keluar tepi layar di luar wadah gulir, dan tombol yang melar. Hanya dua temuan di atas yang nyata. Sisanya bukan bug: tombol ikon di slideover penalty yang terukur saat animasi masuk, dan baris daftar berbentuk kartu (penalty, aturan penalty) yang memang tinggi.
- **Perbaikan:** `col-span-2` → `sm:col-span-2`. Di stok admin, jumlah per halaman, Refresh, dan Reset dibungkus satu grup sebaris (tetap memenuhi tes bar filter F-88 di 360 px), dan badge filter toko berada di luar grup sehingga turun baris bila tidak muat. Tampilan desktop detail produk tidak berubah; di stok admin badge kini di kanan tombol.
- **Tes:** `mobile-admin.spec.ts` → "detail produk admin: field satu kolom selebar layar, tidak berpasangan sempit" dan "stok admin dengan filter toko: tombol Refresh dan Reset tidak melar" (keduanya merah di kode lama).

## F-92 — Daftar keranjang tidak rata di layar HP

- **Lokasi:** `pages/cart/index.vue`
- **Status:** SELESAI (2026-12-13)
- **Gejala (412 px):** pemilik melaporkan bagian keranjang belanja kurang presisi di HP saat UAT manusia.
  - Kotak kuantitas berakhir 36 px sebelum tepi kanan karena `pr-9` (ruang ikon hapus) dipasang di seluruh blok, padahal ikon hanya sejajar nama produk. Kolom catatan `w-auto` lebih sempit lagi, sedangkan label "Opsional" di ujung kanan, sehingga tiga tepi kanan berbeda.
  - Kotak kuantitas `UInputNumber` berlebar bawaan input (inline), tidak selalu memenuhi kolom.
  - Isi halaman `px-2` (8 px), tidak sejajar dengan header dan halaman lain (16 px).
  - `@click` hapus dipasang di ikon 20 px, bukan di tombol, sehingga ketukan di tepi tombol tidak menghapus.
  - Logo toko tidak rata tengah dengan nama toko.
- **Perbaikan:** ruang ikon hapus (`pr-9`) hanya untuk blok nama, harga, dan toko di HP; kuantitas dan catatan `w-full`; padding halaman `px-4`; `@click` dipindah ke tombol hapus; baris toko `items-center`. Desktop: kolom kuantitas sudah lebih sempit dari lebar bawaan input, sehingga tidak berubah.
- **Tes:** `mobile-buyer.spec.ts` → "keranjang: kuantitas, catatan, dan tombol hapus rata kanan sejajar header; tombol hapus mudah disentuh" (merah di kode lama: tepi kanan kuantitas 368 px, seharusnya 396 px).

## F-94 — Kartu kategori bertumpuk dan keluar dari latar di layar HP

- **Lokasi:** `pages/category/index.vue`
- **Status:** SELESAI (2026-12-16)
- **Gejala:** pemilik melaporkan daftar kategori menumpuk dan teks keluar dari latarnya saat UAT manusia di staging.
  - Kartu berukuran tetap `w-[100px] h-[100px]` di grid `grid-cols-4`. Di 360 px kolomnya lebih sempit dari 100 px sehingga kartu saling menimpa (halaman melebar ke 378 px); di 412 px kolom terakhir lewat tepi latar abu-abu (417 px).
  - Nama ditaruh di pita hitam `absolute` di atas gambar. Nama dua baris menutupi gambar, di semua lebar layar.
  - `p-0` dipasang di kartu, bukan di slot `body` `UCard`, sehingga gambar mengecil menjadi 52–68 px.
- **Perbaikan:** kartu mengikuti lebar kolom (3 kolom di HP, jumlah kolom lain tetap), gambar persegi selebar kartu (`:ui="{ body: 'p-0 sm:p-0' }"`), nama di bawah gambar dan boleh turun baris.
- **Tes:** `mobile-layout.spec.ts` → "/category 360 px / 412 px: kartu tidak bertumpuk atau keluar dari latar, nama tidak menutupi gambar" (merah di kode lama).

---

## F-95 — Tab browser menampilkan URL, bukan judul halaman

- **Lokasi:** `app/app.vue`, `pages/**`
- **Status:** SELESAI (2026-12-16)
- **Gejala:** pemilik melaporkan label tab browser masih berupa URL saat UAT manusia. `<title>` kosong karena tidak ada judul bawaan dan `label` di `definePageMeta` hanya dipakai header panel.
- **Perbaikan:** `app.vue` memasang judul `<label> — Adsentral` (panel: `— Seller Adsentral` / `— Admin Adsentral`), beranda "Adsentral — Marketplace Produk Digital". Halaman pembeli yang belum punya `label` dilengkapi. Produk dan toko memakai namanya, pencarian memakai kata kuncinya, detail pesanan memakai ID transaksi (`useHead` di halaman menimpa judul dari `label`).
- **Ikut berubah:** judul di header panel untuk tiga halaman, karena sumbernya sama: "Create Products" → "Buat Produk", "Edit Products" → "Edit Produk", "System Setting" → "Parameter Sistem" (sama dengan nama menunya).
- **Tes:** `page-title.spec.ts` (8 tes, semuanya merah di kode lama), termasuk pengecekan bahwa setiap file di `pages/` punya judul.

## F-96 — Foto di kiri bawah sidebar panel kosong

- **Lokasi:** `layouts/admin.vue`, `layouts/seller.vue`, `pages/profile/index.vue`
- **Status:** SELESAI (2026-12-17)
- **Gejala:** pemilik melaporkan foto profil di kiri bawah dashboard seller dan admin tidak termuat saat UAT manusia.
  - Akun tanpa foto profil (di DB dev: semua admin dan 5 dari 8 seller) hanya menampilkan lingkaran abu-abu, karena avatar dipasang tanpa `alt` sehingga tidak ada inisial pengganti. Hal yang sama terjadi bila file gambarnya sudah hilang. Foto yang ada sejak awal tampil benar.
  - Panel seller menampilkan nama toko dan menaut ke profil toko, tetapi gambarnya foto pribadi pemilik, bukan logo toko.
  - Setelah menyimpan foto atau nama di `/profile`, panel tetap memakai data lama sampai halaman di-refresh.
- **Perbaikan:** inisial nama sebagai pengganti foto; panel seller memakai logo toko; setelah simpan berhasil, `/profile` mengisi auth store dengan profil dari respons BE.
- **Tes:** `panel-avatar.spec.ts` (5 tes, 4 merah di kode lama; "admin dengan foto" sudah lulus sebelumnya).

## F-97 — "Lihat Semua" di beranda tidak menampilkan produk

- **Lokasi:** `app/pages/category/index.vue`, `app/components/app/ProductList.vue`
- **Status:** SELESAI (2026-12-17)
- **Gejala:** "Lihat Semua" membuka `/category`, tetapi halaman itu baru memuat produk setelah pembeli memilih kategori, jadi `sort=terlaris` dari bagian Terlaris tidak terlihat hasilnya. Tautan footer "Semua Produk" terkena hal yang sama. Tes PL-04 hanya memeriksa alamat tautan, bukan isi halaman tujuannya.
- **Perbaikan:** tanpa kategori, `/category` menampilkan "Semua Produk" (`GET /products`) dengan pencarian, urutan, dan halaman yang sama. Tautan dari beranda memakai `#produk` supaya di HP layar langsung ke daftar produk, bukan berhenti di daftar kategori; hash dipertahankan saat mencari atau mengurutkan agar layar tidak melompat ke atas.
- **Tes:** `catalog.spec.ts` (2 tes baru), `mobile-layout.spec.ts` (1 tes baru), merah di kode lama.

## F-98 — Panah daftar kategori membuat beranda bergeser ke samping

- **Lokasi:** `app/components/app/CategoryPreview.vue`
- **Status:** SELESAI (2026-12-17)
- **Gejala:** panah bawaan `UCarousel` berada 48 px di luar card, sehingga melewati tepi layar di lebar 1024–1310 px (halaman melebar sampai 15 px) dan sekitar 640–720 px.
- **Perbaikan:** panah ditaruh di dalam card, sama seperti di HP.
- **Tes:** `mobile-layout.spec.ts` (3 lebar: 660, 1100, 1280 px), merah di kode lama.

## F-99 — Foto contoh orang lain di pesanan dan chat admin

- **Lokasi:** `pages/transaction/[id].vue`, `pages/transaction/index.vue`, `pages/seller/order/[id].vue`, `pages/admin/order/[id].vue`, `pages/admin/chat/index.vue`
- **Status:** SELESAI (2026-12-17)
- **Gejala:** avatar di kepala pesanan, diskusi pesanan, daftar transaksi, dan chat admin memakai alamat foto contoh yang tertulis di kode, sehingga semua pembeli dan penjual berwajah sama dan browser pengguna meminta gambar ke situs luar.
- **Perbaikan:** pembeli memakai `buyer_avatar_url`, penjual memakai `merchant_logo`, dengan inisial nama sebagai pengganti bila kosong atau gagal dimuat. Pesan admin di diskusi hanya memakai inisial karena BE tidak mengirim foto admin.
- **Belum diubah:** `components/app/TransactionItem.vue` dan `components/app/MerchantProduct.vue` masih berisi foto contoh, tetapi tidak dipakai halaman mana pun.
- **Tes:** `user-avatar.spec.ts` (8 tes, semuanya merah di kode lama), termasuk pengecekan bahwa tidak ada gambar yang diminta ke situs luar.

## F-100 — Status online palsu di foto dan chat

- **Lokasi:** `pages/chat/index.vue`, `pages/seller/chat/index.vue`, `pages/admin/chat/index.vue`, `pages/transaction/[id].vue`, `pages/transaction/index.vue`, `pages/seller/order/[id].vue`, `pages/admin/order/[id].vue`, `pages/product/[id].vue`
- **Status:** SELESAI (2026-12-17)
- **Gejala:** setiap avatar memakai `:chip` hijau dan kepala chat menampilkan "Aktif", padahal BE tidak punya data status online. Pengguna bisa mengira lawan bicaranya sedang online.
- **Perbaikan:** titik hijau dan tulisan "Aktif" dihapus. Bila status online dibutuhkan, BE harus mengirim datanya dulu.
- **Tes:** `user-avatar.spec.ts` → "Tanpa status online palsu (F-100)" (8 tes, semuanya merah di kode lama).

## F-101 — Ikon toko kosong di tiga halaman

- **Lokasi:** `pages/merchant/create/index.vue`, `pages/merchant/[id].vue`, `pages/panduan-berjualan/index.vue`
- **Status:** SELESAI (2026-12-17)
- **Gejala:** log FE staging mencatat `[Icon] failed to load icon heroicons:store`. Nama ikon yang salah tidak membuat build gagal, ikonnya hanya kosong di layar.
- **Perbaikan:** diganti `i-heroicons-building-storefront`, ikon toko yang sudah dipakai di halaman lain.
- **Tes:** `icons.spec.ts` memeriksa semua nama ikon di `app/` terhadap koleksi yang dibundel, merah di nama lama.

## F-102 — Poin aktif di dashboard seller tampil 0

- **Lokasi:** `app/pages/seller/dashboard/index.vue` (kartu Status Penalty Akun)
- **Status:** SELESAI (2026-12-20)
- **Gejala:** setelah penjual menolak pesanan (M-20), DB staging mencatat 5 poin aktif dan status `WARNING`, tetapi kartu menampilkan "Peringatan · 0 poin aktif". Status diambil dari `/user/penalty/stat` (selalu terbaru), sedangkan angka poin dan syarat tampil kartu diambil dari `merchantStore.merchant.penalty_points`. Store itu disimpan di cookie sejak login dan `setMyMerchant()` tidak memuat ulang bila sudah terisi, jadi poin tertinggal. Dengan poin di bawah 5 (status `NONE`) kartu bisa tidak muncul sama sekali, dan bila muncul tertulis "Tidak ada penalty aktif".
- **Perbaikan:** poin dan syarat tampil kartu memakai `penaltyStat.active_points`, angka yang sama dengan dasar status dan notifikasi penalti BE. Keterangan status normal diganti: poin penalty hangus sendiri setelah masa berlakunya.
- **Tes:** `seller-dashboard.spec.ts` (3 tes baru): cookie toko lama berisi 0 poin tetap menampilkan 5 poin (merah di kode lama, sama dengan layar UAT); 4 poin dengan status normal tetap tampil tanpa "Tidak ada penalty aktif" (merah di kode lama, kartu tidak muncul); tanpa poin kartu tidak tampil.

## F-103 — Checkout transfer manual tidak bisa dibatalkan pembeli

- **Lokasi:** `app/pages/payment/[id].vue`, `app/composables/api/payment.ts`
- **Status:** SELESAI (2026-12-20)
- **Gejala:** saat UAT M-23 pembeli checkout lewat transfer manual dan tidak menemukan tombol "Batalkan Pembayaran". Tombol di halaman pembayaran hanya dirender untuk `payment_type === 'DEPOSIT'` dan memanggil `/balance/deposit/cancel`, yang menolak pembayaran checkout. BE sudah mendukung pembeli membatalkan checkout miliknya lewat `POST /payment/cancel/{id}` (`@CurrentUser`, cek kepemilikan): semua pesanan di pembayaran itu menjadi `CANCELLED`, stok kembali, voucher dilepas, tanpa penalti. Tanpa tombol, pembeli yang batal membeli harus menunggu 24 jam, stok seller tertahan, dan pembeli kena `BUYER_UNPAID_ABUSE` saat kedaluwarsa.
- **Perbaikan:** tombol "Batalkan Pembayaran" untuk checkout `MANUAL_BANK` berstatus `UNPAID`, dengan keterangan bahwa semua pesanan di pembayaran itu ikut dibatalkan. Dialog konfirmasi meminta pembeli tidak mentransfer setelah dibatalkan. Checkout memanggil `/payment/cancel/{id}`, deposit tetap lewat endpoint deposit. Checkout Tripay sengaja tanpa tombol: tagihan Tripay yang dibatalkan masih bisa dibayar di Tripay (uang masuk tercatat sebagai pembayaran tak terproses), jadi membukanya keputusan terpisah.
- **Tes:** `payment.spec.ts` (2 tes baru): membatalkan checkout transfer manual berisi 2 pesanan memanggil `/payment/cancel`, bukan endpoint deposit, lalu kedua pesanan tampil dibatalkan dan tombol hilang (merah di kode lama); checkout Tripay dan checkout yang sudah dibayar tanpa tombol.

## F-104 — Diskusi pesanan terbuka sebelum dibayar

- **Lokasi:** `app/pages/transaction/[id].vue`, `app/pages/seller/order/[id].vue`, `app/pages/admin/order/[id].vue`; BE `OrderDiscussionService.createOrderDiscussion`
- **Status:** SELESAI (2026-12-21)
- **Gejala:** pada pesanan yang belum dibayar (`UNPAID`), pembeli, seller, dan admin melihat kotak "Kirim Pesan" dan BE menerima pesannya (BE hanya menutup `COMPLETE`, `REJECTED`, `CANCELLED`). Pemilik memutuskan diskusi baru dibuka setelah pembayaran diterima.
- **Perbaikan:** BE menolak diskusi pada transaksi `UNPAID` dengan 409 "Pesanan belum dibayar...", untuk semua peran dan sebelum file diunggah. FE menyembunyikan kotak pesan pada status itu dan menampilkan "Diskusi pesanan dibuka setelah pembayaran diterima." di ketiga halaman detail.
- **Tes:** 1 tes baru per halaman (`transaction.spec.ts`, `seller-order.spec.ts`, `admin-order.spec.ts`): pesanan `UNPAID` menampilkan keterangan tanpa kotak pesan dan tombol "Kirim Pesan" (ketiganya merah di kode lama).

## F-105 — Broadcast ke role Admin tidak tampil di panel admin

- **Lokasi:** BE `NotificationService.getAdminNotifications` dan `countUnreadAdminNotifications`; `app/components/form/BroadcastNotificationModal.vue`
- **Status:** TERBUKA, ditunda keputusan pemilik (2026-12-22)
- **Gejala:** saat UAT M-36, broadcast dengan target Admin tersimpan untuk admin (`user_notification` ada), tetapi tidak muncul di daftar notifikasi admin dan badge lonceng. Panel admin hanya membaca notifikasi bertipe `ADMIN_INFO`, sedangkan form broadcast hanya menawarkan INFO, SYSTEM_INFO, WARNING, URGENT, dan PROMOTION. Target "Admin" memilih role `ADMIN` saja, jadi super admin tidak ikut menerima.
- **Usulan:** panel admin membaca semua tipe kecuali `USER_INFO` dan `SELLER_INFO` (pola panel seller: semua kecuali `USER_INFO`), dan target Admin ikut menjangkau `SUPER_ADMIN`. Alternatif: hapus opsi Admin dari form broadcast.

## F-106 — Form broadcast tanpa kolom URL Tindakan

- **Lokasi:** `app/components/form/BroadcastNotificationModal.vue`
- **Status:** SELESAI (2026-12-22)
- **Gejala:** form notifikasi satuan punya kolom "URL Tindakan (opsional)", form broadcast tidak, padahal `POST /admin/notification/broadcast` dan `broadcastNotification` di composable sudah menerima `action_url`. Broadcast tidak bisa mengarahkan penerima ke halaman tertentu.
- **Perbaikan:** kolom opsional "URL Tindakan" di form broadcast; nilainya di-trim dan kosong dikirim `null`, form dikosongkan setiap dibuka. Petunjuk di bawah kolom mengingatkan bahwa satu URL berlaku untuk semua role tujuan, jadi pilih halaman yang bisa dibuka semua role yang dipilih.
- **Tes:** `notification.spec.ts` (1 tes baru): broadcast dengan URL berspasi mengirim `action_url` yang sudah di-trim, broadcast berikutnya tanpa URL mengirim `null` (merah di kode lama).

## F-109 — Rule penalty penjual dan pembeli bernama sama di form Kenakan Penalty

- **Lokasi:** `app/components/form/ApplyPenaltyModal.vue`
- **Status:** SELESAI (2026-12-23)
- **Gejala:** saat UAT M-38, CS memberi penalti "Kalah arbitrase/sengketa" ke seller dua kali, dan yang tercatat `BUYER_ARBITRAGE_LOST`, bukan `SELLER_ARBITRAGE_LOST`. Kedua rule bernama sama dan sama-sama tampil untuk user SELLER (rule pembeli sengaja berlaku untuk seller, F-32). Suspend akun tetap jalan karena memakai poin user, tetapi poin merchant tidak ikut naik dan riwayat mencatat kategori yang keliru.
- **Perbaikan:** label "Penjual" (oranye) atau "Pembeli" (biru) di samping nama setiap rule yang punya target peran. Nama rule di data tidak diubah.
- **Tes:** `penalty.spec.ts` (1 tes baru): dua rule bernama sama masing-masing berlabel Penjual dan Pembeli, tanpa label silang (merah di kode lama).

## F-110 — Produk toko yang ditangguhkan masih bisa dibeli dari tautan langsung

- **Lokasi:** `app/pages/product/[id].vue`, `app/pages/merchant/[id].vue`; BE `MerchantService.getMerchantById`
- **Status:** SELESAI (2026-12-24, butuh deploy BE dan FE)
- **Gejala:** saat UAT M-38, juraganakun disuspend penalti dan produknya hilang dari pencarian, kategori, dan beranda (T-73). Namun `/product/2` yang dibuka langsung tidak memberi keterangan apa pun; produk bisa dimasukkan ke keranjang atau Beli Sekarang, dan pembeli baru ditolak saat checkout dengan "Toko ini sedang ditangguhkan…". Untuk Mode Libur halaman yang sama sudah menampilkan "Toko Sedang Libur" tanpa tombol beli, karena `is_holiday` ada di data toko, sedangkan status suspend seller tidak.
- **Perbaikan:** BE menambah `is_suspended` pada `MerchantResponse` dari `GET /merchant/get/{id}` dan merchant milik sendiri, dengan aturan yang sama dengan cek checkout (`PenaltyService.isUserSuspended`: suspend sementara yang belum lewat, atau permanen). Halaman produk menampilkan "Toko Sedang Ditangguhkan" dan menyembunyikan tombol beli (Chat Penjual tetap ada); bila toko sekaligus libur, keterangan ditangguhkan yang tampil. Halaman toko menampilkan keterangan yang sama. Cek checkout di BE tetap menjadi pengaman.
- **Tes:** `shop-holiday.spec.ts` (2 tes baru: detail produk toko disuspend tanpa tombol beli, halaman toko disuspend; merah di kode lama). BE: `MerchantServiceIntegrationTest` (1 tes baru).

## F-111 — Pesanan dan pembayaran orang lain tetap menampilkan kerangka halaman

- **Lokasi:** `app/pages/transaction/[id].vue`, `app/pages/seller/order/[id].vue`, `app/pages/payment/[id].vue`
- **Status:** SELESAI (2026-12-24)
- **Gejala:** saat UAT M-40, link pesanan buyer1 dibuka buyer2. BE menolak dengan 403 "Anda bukan pembeli atau penjual pesanan ini", tetapi halaman tetap menampilkan detail pesanan kosong, kotak diskusi, dan tombol Kirim Pesan. Detail pembayaran orang lain menampilkan "Gagal memuat data" di dalam kerangka halaman pembayaran. Tidak ada data yang bocor; tampilannya saja yang menyesatkan.
- **Perbaikan:** composable `useNoAccessPage(error)`: bila data utama ditolak 400 (BE transaksi menjawab "Tx not found"), 403, atau 404, seluruh halaman diganti halaman error 403 "Anda tidak dapat mengakses halaman ini", sama dengan penolakan role-guard. Pesannya sama untuk "tidak ada" dan "bukan milikmu", jadi ada-tidaknya sebuah ID tidak terlihat. Error server atau jaringan tetap memakai tampilan error halaman. Penanganan error tombol aksi (mis. 409 `CANCEL_REQUEST_LIMIT`, 429 `MESSAGE_RATE_LIMITED`) tidak berubah.
- **Tes:** `transaction.spec.ts` (2: 403 dan 400), `seller-order.spec.ts` (1), `payment.spec.ts` (2: 403 dan 404, menggantikan tes lama "payment tidak ditemukan menampilkan pesan gagal"; 1 tes baru: 500 tetap "Gagal memuat data"). Semua tes F-111 merah di kode lama.

## F-112 — Kerangka panel admin/seller terlihat sekejap sebelum halaman 403

- **Lokasi:** `nuxt.config.ts` (`routeRules`)
- **Status:** SELESAI (2026-12-24)
- **Gejala:** saat UAT M-40, seller membuka `/admin/withdrawal/{id}`. Halaman akhirnya ditolak, tetapi sidebar panel sempat tampil. Penyebabnya, server merender halaman panel tanpa tahu siapa yang login (`auth-init` hanya jalan di browser dan role-guard melewati pengecekan selama auth belum siap), lalu browser baru menggantinya dengan halaman error 403. Data tidak ikut dimuat karena semua fetch panel hanya di browser dan BE menolak.
- **Perbaikan:** `routeRules` `ssr: false` untuk `/admin/**` dan `/seller/**`. Server hanya mengirim kerangka kosong Nuxt; role-guard berjalan setelah plugin `auth-init` selesai, sebelum halaman dirender. Area panel tidak butuh SEO. Judul tab di area itu diset di browser oleh `useHead`.
- **Tes:** `auth.spec.ts` (2): HTML awal `/admin/withdrawal/WD-1` dan `/seller/order/TX-1` tidak memuat tautan dashboard panel (merah di kode lama).
