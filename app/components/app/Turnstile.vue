<template>
  <div v-if="siteKey">
    <div ref="container" data-testid="turnstile" />
    <p v-if="loadError" class="mt-1 text-sm text-red-500" data-testid="turnstile-error">{{ loadError }}</p>
  </div>
</template>

<script lang="ts">
// Script Cloudflare dimuat sekali per tab; gagal muat (offline, diblokir) boleh dicoba lagi saat komponen dipasang ulang
let loading: Promise<any> | null = null

function loadTurnstile(): Promise<any> {
  const w = window as any
  if (w.turnstile) return Promise.resolve(w.turnstile)
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.onload = () => (w.turnstile ? resolve(w.turnstile) : reject(new Error('turnstile')))
      script.onerror = () => {
        loading = null
        script.remove()
        reject(new Error('turnstile'))
      }
      document.head.appendChild(script)
    })
  }
  return loading
}
</script>

<script lang="ts" setup>
// Cloudflare Turnstile (BE EP02-22). Token hanya sah sekali dan 5 menit: setelah BE menolak, pemanggil wajib reset().
const token = defineModel<string | null>({ default: null })

const siteKey = useRuntimeConfig().public.turnstileSiteKey as string
const container = ref<HTMLElement | null>(null)
const loadError = ref<string | null>(null)
let widgetId: string | undefined

onMounted(async () => {
  if (!siteKey) return
  try {
    const turnstile = await loadTurnstile()
    if (!container.value) return // komponen sudah dilepas saat script selesai dimuat
    widgetId = turnstile.render(container.value, {
      sitekey: siteKey,
      theme: 'light',
      callback: (t: string) => {
        token.value = t
        loadError.value = null
      },
      'expired-callback': () => {
        token.value = null
      },
      'error-callback': () => {
        token.value = null
        loadError.value = 'Verifikasi keamanan gagal. Muat ulang halaman bila tidak pulih.'
      },
    })
  } catch {
    loadError.value = 'Verifikasi keamanan gagal dimuat. Periksa koneksi lalu muat ulang halaman.'
  }
})

onBeforeUnmount(() => {
  token.value = null
  if (widgetId) (window as any).turnstile?.remove(widgetId)
})

function reset() {
  token.value = null
  if (widgetId) (window as any).turnstile?.reset(widgetId)
}

defineExpose({ reset })
</script>
