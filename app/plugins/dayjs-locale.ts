import dayjs from 'dayjs'
import 'dayjs/locale/id'

// Nama bulan dan hari berbahasa Indonesia di semua halaman ("02 Des 2026"), sama di server dan klien.
// Sebelumnya locale hanya dipasang di halaman produk dan toko, jadi halaman lain tampil "02 Dec 2026".
dayjs.locale('id')

export default defineNuxtPlugin(() => {})
