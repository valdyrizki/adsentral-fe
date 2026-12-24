import type { Ref } from 'vue'

/**
 * Bila data utama halaman detail (pesanan, pembayaran) ditolak BE karena milik orang lain atau ID-nya tidak ada,
 * ganti seluruh halaman dengan halaman error 403 yang sama dengan penolakan role-guard (F-111). Tanpa ini kerangka
 * detail tetap tampil kosong, termasuk kotak diskusi dan tombol aksi. Pesan sama untuk 403 dan tidak ditemukan
 * supaya ada-tidaknya sebuah ID tidak terlihat. Error server/jaringan dibiarkan ke tampilan error halaman.
 */
export function useNoAccessPage(error: Ref<unknown>) {
  // watch berjalan di luar konteks komponen; showError butuh konteks Nuxt
  const nuxtApp = useNuxtApp()
  watch(error, (err) => {
    if (err && isNoAccessError(err)) {
      nuxtApp.runWithContext(() => showError({ statusCode: 403, statusMessage: 'Anda tidak dapat mengakses halaman ini' }))
    }
  }, { immediate: true })
}
