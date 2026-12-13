import type { AlertCounts, AlertSoundScope } from '~/utils/alertSound'

const ENABLED_KEY = 'adsentral:alert-sound'
const CHAT_COOLDOWN_MS = 60_000
// Pengaman bila event `ended` tidak pernah datang, supaya antrean tidak macet selamanya
const STUCK_MS = 15_000

let audioCtx: AudioContext | null = null
const beep = () => {
  try {
    audioCtx ??= new AudioContext()
    void audioCtx.resume()
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.frequency.value = 880
    gain.gain.value = 0.1
    osc.connect(gain).connect(audioCtx.destination)
    osc.start()
    osc.stop(audioCtx.currentTime + 0.25)
  } catch { /* browser tanpa Web Audio */ }
}

/**
 * Suara saat angka badge admin/seller naik (pemetaan di `utils/alertSound.ts`). Dipasang sekali di layout,
 * berpasangan dengan `useAlertsPolling(scope)`. Browser baru mengizinkan suara setelah user pernah mengklik halaman.
 *
 * Bila beberapa tab terbuka, hanya satu tab (pemegang Web Lock) yang berbunyi supaya satu kejadian tidak
 * terdengar berkali-kali; tab lain mengambil alih saat tab itu ditutup atau pindah ke halaman pembeli.
 */
export const useAlertSound = (scope: AlertSoundScope) => {
  const alertsStore = useAlertsStore()
  const enabled = ref(true)
  // Angka dari polling sebelumnya; null = belum ada patokan (halaman baru dibuka), jadi belum berbunyi
  let prev: AlertCounts | null = null
  let chatPlayedAt = 0
  let isLeader = false
  let releaseLeader: (() => void) | null = null
  const lockAbort = import.meta.client ? new AbortController() : null

  const queue: string[] = []
  let playingSince: number | null = null

  const playNext = () => {
    const name = queue.shift()
    playingSince = name ? Date.now() : null
    if (name) playFile(name)
  }

  const playFile = (name: string) => {
    const audio = new Audio(`/sounds/${name}.mp3`)
    audio.addEventListener('ended', playNext, { once: true })
    audio.play().catch((err: unknown) => {
      if ((err as DOMException)?.name === 'NotAllowedError') {
        // Belum ada interaksi user: semua suara di antrean juga akan ditolak
        queue.length = 0
        playingSince = null
        return
      }
      // File belum ada / format tidak didukung
      if (name !== NOTIFICATION_SOUND) return playFile(NOTIFICATION_SOUND)
      beep()
      playNext()
    })
  }

  const enqueue = (names: string[]) => {
    queue.push(...names)
    queue.splice(MAX_ALERT_SOUNDS)
    if (playingSince === null || Date.now() - playingSince > STUCK_MS) playNext()
  }

  watch(() => alertsStore[scope], (slice) => {
    if (!slice) return
    const next = slice as unknown as AlertCounts
    if (prev && isLeader && enabled.value) {
      let sounds = alertSoundsFor(scope, prev, next)
      if (sounds.includes(CHAT_SOUND)) {
        const now = Date.now()
        if (now - chatPlayedAt < CHAT_COOLDOWN_MS) sounds = sounds.filter(s => s !== CHAT_SOUND)
        else chatPlayedAt = now
      }
      if (sounds.length) enqueue(sounds)
    }
    // Field null (gagal dihitung) tidak menimpa angka terakhir yang diketahui
    const merged: AlertCounts = { ...prev }
    for (const [field, value] of Object.entries(next)) {
      if (typeof value === 'number') merged[field] = value
    }
    prev = merged
  })

  const toggle = () => {
    enabled.value = !enabled.value
    try {
      localStorage.setItem(ENABLED_KEY, enabled.value ? 'on' : 'off')
    } catch { /* tetap berlaku sampai halaman dimuat ulang */ }
  }

  onMounted(() => {
    try {
      enabled.value = localStorage.getItem(ENABLED_KEY) !== 'off'
    } catch { /* storage diblokir: tetap menyala */ }

    if (!navigator.locks) {
      isLeader = true
      return
    }
    // Lock dipegang selama layout terpasang; tab lain menunggu giliran
    navigator.locks.request(`${ENABLED_KEY}:${scope}`, { signal: lockAbort!.signal }, () => {
      isLeader = true
      return new Promise<void>((resolve) => { releaseLeader = resolve })
    }).catch(() => { /* dibatalkan saat layout dilepas sebelum dapat giliran */ })
  })

  onBeforeUnmount(() => {
    isLeader = false
    lockAbort?.abort()
    releaseLeader?.()
  })

  return { enabled, toggle }
}
