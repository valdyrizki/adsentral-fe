import type { Page } from '@playwright/test'

/**
 * Pengganti script Cloudflare Turnstile (BE EP02-22) supaya tes tidak keluar ke internet. Dipasang di fixture untuk
 * semua tes; playwright.config mengisi site key uji Cloudflare sehingga widget tampil di daftar & lupa password.
 *
 * Bawaan: widget langsung memberi token `turnstile-token-<n>` (n = urutan render) dan, setelah reset,
 * `turnstile-token-reset-<n>`. Tes yang ingin mengatur sendiri kapan token muncul memanggil `manualTurnstile(page)`
 * sebelum membuka halaman, lalu `solveTurnstile(page)`.
 */
export const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/**'

export const TURNSTILE_STUB = `
(() => {
  const state = (window.__turnstile = window.__turnstile || { renders: 0, resets: 0, manual: false });
  let current = null;
  state.solve = (token) => current && current.callback(token || 'turnstile-token-manual');
  state.fail = () => current && current['error-callback'] && current['error-callback']('300030');
  window.turnstile = {
    render(el, opts) {
      state.renders++;
      state.sitekey = opts.sitekey;
      current = opts;
      el.textContent = 'turnstile-stub';
      const n = state.renders;
      if (!state.manual) setTimeout(() => current === opts && opts.callback('turnstile-token-' + n), 0);
      return 'widget-' + n;
    },
    reset() {
      state.resets++;
      const n = state.resets;
      if (!state.manual) setTimeout(() => current && current.callback('turnstile-token-reset-' + n), 0);
    },
    remove() { current = null; },
  };
})();
`

export type TurnstileState = { renders: number; resets: number; sitekey?: string }

export const turnstileState = (page: Page) =>
  page.evaluate(() => {
    const s = (window as any).__turnstile
    return { renders: s?.renders ?? 0, resets: s?.resets ?? 0, sitekey: s?.sitekey } as TurnstileState
  })

/** Token tidak muncul sendiri; panggil sebelum `gotoHydrated`. */
export const manualTurnstile = (page: Page) =>
  page.addInitScript(() => {
    ;(window as any).__turnstile = { renders: 0, resets: 0, manual: true }
  })

export const solveTurnstile = (page: Page, token?: string) =>
  page.evaluate((t) => (window as any).__turnstile.solve(t), token)

/** Widget memanggil error-callback (mis. jaringan ke Cloudflare putus setelah script dimuat). */
export const failTurnstile = (page: Page) => page.evaluate(() => (window as any).__turnstile.fail())

/** Script Cloudflare gagal dimuat (diblokir/offline). Rute yang didaftarkan belakangan menang atas stub fixture. */
export const blockTurnstileScript = (page: Page) => page.route(TURNSTILE_SCRIPT, (route) => route.abort())
