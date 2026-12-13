import type { InjectionKey, Ref } from 'vue'
import type { AlertCounts, AlertSoundScope } from '~/utils/alertSound'

interface AlertSoundControls {
  enabled: Ref<boolean>
  needsInteraction: Ref<boolean>
  toggle: () => void
  press: () => void
}
const ALERT_SOUND: InjectionKey<AlertSoundControls> = Symbol('alert-sound')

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

/** Browser sudah mengizinkan suara: halaman pernah diklik/diketik sejak dibuka (tanpa API ini: anggap boleh) */
const hasUserActivation = () => !navigator.userActivation || navigator.userActivation.hasBeenActive

/**
 * Suara saat angka badge naik (pemetaan di `utils/alertSound.ts`). Dipasang sekali di layout, berpasangan dengan
 * `useAlertsPolling(scope)`; pembeli hanya berbunyi saat tabnya aktif karena polling pembeli berhenti di latar belakang.
 *
 * Browser menolak suara sampai halaman diklik sekali sejak dibuka/di-refresh. Selama itu `needsInteraction` true dan
 * tombol speaker menampilkan peringatan, supaya suara yang tertahan tidak gagal diam-diam.
 *
 * Bila beberapa tab terbuka, hanya satu tab (pemegang Web Lock) yang berbunyi supaya satu kejadian tidak
 * terdengar berkali-kali. Tab baru ikut antre setelah halamannya diklik, dan tab yang suaranya ditolak browser
 * melepas giliran, jadi suara pindah ke tab yang memang bisa berbunyi.
 */
export const useAlertSound = (scope: AlertSoundScope) => {
  const alertsStore = useAlertsStore()
  const enabled = ref(true)
  const needsInteraction = ref(false)
  // Angka dari polling sebelumnya; null = belum ada patokan (halaman baru dibuka), jadi belum berbunyi
  let prev: AlertCounts | null = null
  let chatPlayedAt = 0
  let isLeader = false
  let lockRequested = false
  let releaseLeader: (() => void) | null = null
  const lockAbort = import.meta.client ? new AbortController() : null
  const lockName = (s: AlertSoundScope) => `${ENABLED_KEY}:${s}`

  const requestLeader = () => {
    if (lockRequested) return
    lockRequested = true
    if (!navigator.locks) {
      isLeader = true
      return
    }
    // Lock dipegang selama layout terpasang; tab lain menunggu giliran
    navigator.locks.request(lockName(scope), { signal: lockAbort!.signal }, () => {
      isLeader = true
      return new Promise<void>((resolve) => {
        releaseLeader = () => {
          isLeader = false
          releaseLeader = null
          resolve()
        }
      })
    }).catch(() => { /* dibatalkan saat layout dilepas sebelum dapat giliran */ })
  }

  const markBlocked = () => {
    needsInteraction.value = true
    if (releaseLeader) {
      releaseLeader()
      lockRequested = false
    }
  }

  // Klik/ketik di mana saja membuka izin suara. Dicek setelah event selesai diproses supaya klik pada tombol speaker
  // yang sedang memperingatkan dibaca sebagai "aktifkan", bukan "matikan" (lihat press()).
  const onInteract = () => setTimeout(() => {
    if (!hasUserActivation()) return
    needsInteraction.value = false
    requestLeader()
  })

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
    audio.play().then(() => { needsInteraction.value = false }, (err: unknown) => {
      if ((err as DOMException)?.name === 'NotAllowedError') {
        // Belum ada interaksi user: semua suara di antrean juga akan ditolak
        queue.length = 0
        playingSince = null
        markBlocked()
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
      if (sounds.length && scope === 'buyer' && navigator.locks) {
        // Seller yang juga membuka panel seller di tab lain sudah mendengar kejadian tokonya dari sana; tanpa ini
        // satu pesanan berbunyi dua kali (suara khusus di panel + suara umum di sini)
        void navigator.locks.query().then(({ held }) => {
          if (!held?.some(l => l.name === lockName('seller'))) enqueue(sounds)
        })
      } else if (sounds.length) enqueue(sounds)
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

  // Tombol speaker: saat memperingatkan, klik itu sendiri sudah membuka izin suara, jadi jangan dimatikan
  const press = () => {
    if (enabled.value && needsInteraction.value) {
      needsInteraction.value = false
      requestLeader()
    } else toggle()
  }

  onMounted(() => {
    try {
      enabled.value = localStorage.getItem(ENABLED_KEY) !== 'off'
    } catch { /* storage diblokir: tetap menyala */ }

    window.addEventListener('click', onInteract, true)
    window.addEventListener('keydown', onInteract, true)
    if (hasUserActivation()) requestLeader()
    else needsInteraction.value = true
  })

  onBeforeUnmount(() => {
    window.removeEventListener('click', onInteract, true)
    window.removeEventListener('keydown', onInteract, true)
    lockAbort?.abort()
    releaseLeader?.()
    isLeader = false
  })

  const controls = { enabled, needsInteraction, toggle, press }
  provide(ALERT_SOUND, controls)
  return controls
}

/** Kendali suara dari layout yang memasang `useAlertSound` (dipakai `AppAlertSoundButton`); null bila tidak ada */
export const useAlertSoundControls = () => inject(ALERT_SOUND, null)
