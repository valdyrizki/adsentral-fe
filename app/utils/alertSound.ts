import type { AlertsScope } from '~/stores/alerts'

export type AlertSoundScope = AlertsScope
export type AlertCounts = Record<string, number | null | undefined>

/**
 * Suara per angka badge yang naik. File MP3 diletakkan di `public/sounds/<sound>.mp3`; file yang belum ada
 * diganti `notifikasi.mp3`, lalu bunyi bip bila itu pun belum ada. Urutan = prioritas saat beberapa angka naik bersamaan.
 * Badge baru yang perlu suara → tambahkan baris di sini. Pembeli sengaja hanya chat + suara umum (keputusan pemilik
 * 2026-12-13); `/alerts` pembeli memang hanya punya dua angka itu.
 */
export const ALERT_SOUNDS: Record<AlertSoundScope, { field: string; sound: string }[]> = {
  seller: [
    { field: 'pending_confirmation', sound: 'seller-pesanan-baru' },
    { field: 'guarantee_requests', sound: 'seller-klaim-garansi' },
    { field: 'rejected_orders', sound: 'seller-pesanan-ditolak' },
    { field: 'cancel_requests', sound: 'seller-minta-batal' },
    { field: 'arbitrage_orders', sound: 'seller-arbitrase' },
    { field: 'unread_chats', sound: 'chat-baru' },
  ],
  admin: [
    { field: 'pending_payment_confirmation', sound: 'admin-konfirmasi-transfer' },
    { field: 'unprocessed_payments', sound: 'admin-pembayaran-tak-terproses' },
    { field: 'pending_withdrawals', sound: 'admin-penarikan' },
    { field: 'pending_verifications', sound: 'admin-verifikasi-ktp' },
    { field: 'arbitrage_pending', sound: 'admin-arbitrase' },
    { field: 'products_in_review', sound: 'admin-review-produk' },
    { field: 'failed_journals', sound: 'admin-jurnal-gagal' },
  ],
  buyer: [
    { field: 'unread_chats', sound: 'chat-baru' },
  ],
}

export const NOTIFICATION_SOUND = 'notifikasi'
export const CHAT_SOUND = 'chat-baru'
export const MAX_ALERT_SOUNDS = 3

/** Suara untuk angka yang naik dari `prev` ke `next`. Field null (BE gagal menghitung) dilewati. */
export const alertSoundsFor = (scope: AlertSoundScope, prev: AlertCounts, next: AlertCounts): string[] => {
  const rose = (field: string) => {
    const before = prev[field]
    const after = next[field]
    return typeof before === 'number' && typeof after === 'number' && after > before
  }
  const sounds = ALERT_SOUNDS[scope].filter(s => rose(s.field)).map(s => s.sound)
  // Kejadian di atas biasanya juga membuat notifikasi: suara umum hanya bila tidak ada suara khusus
  if (!sounds.length && rose('unread_notifications')) sounds.push(NOTIFICATION_SOUND)
  return sounds.slice(0, MAX_ALERT_SOUNDS)
}
