import type { SystemSettingResponse } from '~/types/system-setting/SystemSettingResponse'
import type { WebResponse } from '~/types/WebResponse'
import { useApi } from '~/composables/api/useApi'

/**
 * Turnstile wajib bila site key terisi, kecuali admin menyalakan setting publik TURNSTILE_BYPASS saat Cloudflare gangguan
 * (BE EP02-22, runbook R17): BE melewati verifikasi, jadi widget yang mungkin tidak bisa dimuat ikut disembunyikan.
 * Selama setting belum terbaca atau gagal dibaca, tetap wajib. Dibaca ulang setiap halaman dibuka.
 */
export const useCaptchaRequired = () => {
  const siteKey = useRuntimeConfig().public.turnstileSiteKey as string
  const api = useApi()
  const { data: bypass } = useAsyncData('turnstile-bypass', async () => {
    if (!siteKey) return false
    const res = await api<WebResponse<SystemSettingResponse[]>>('/system/settings/public').catch(() => null)
    return res?.data?.find(s => s.key === 'TURNSTILE_BYPASS')?.value?.trim().toLowerCase() === 'true'
  }, { server: false })
  return computed(() => !!siteKey && !bypass.value)
}
