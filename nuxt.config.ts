export default defineNuxtConfig({
  imports: {
    dirs: ['stores'],
  },
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  // Sourcemap server membuat build production butuh heap jauh lebih besar; build berjalan di VPS (lihat Dockerfile).
  // Client sudah tanpa sourcemap di production (default Nuxt); dev tetap memakai default.
  $production: {
    sourcemap: { server: false },
  },

  // Cloudflare Web Analytics: app/plugins/cf-analytics.client.ts (hanya di domain production)

  modules: [
    '@nuxt/ui',
    '@nuxt/image',
    '@pinia/nuxt',
    'pinia-plugin-persistedstate/nuxt',
  ],

  css: ['~/assets/css/main.css'],

  // 800 untuk wordmark logo (AppLogo); 400-700 sama dengan default Nuxt UI
  fonts: {
    families: [{ name: 'Public Sans', weights: [400, 500, 600, 700, 800] }],
  },

  app: {
    head: {
      // Simbol logo final (docs/Adsentral-Canvas-Desain.pdf). favicon.ico untuk browser tanpa dukungan favicon SVG
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
    },
  },

  ui: {
    colorMode: false,
    theme: {
      colors: [
        'primary', 'secondary', 'tertiary',
        'info', 'success', 'warning', 'error'
      ]
    }
  },

  // HAPUS routeRules yang pakai env variable
  // Panel admin & seller hanya dirender di browser: server tidak tahu siapa yang login (role-guard baru memeriksa
  // peran setelah auth-init), jadi HTML server memperlihatkan kerangka panel sebelum halaman 403 (F-112).
  routeRules: {
    '/admin/**': { ssr: false },
    '/seller/**': { ssr: false },
  },

  nitro: {
    // devProxy: untuk development lokal (cookie rewrite)
    devProxy: {
      '/backend': {
        target: `${process.env.NUXT_PUBLIC_BACKEND_URL}/api`,
        changeOrigin: true,
        cookieDomainRewrite: 'localhost',
        cookiePathRewrite: '/',
      }
    },
    // Import JSON ikon (icon.serverBundle.externalizeIconsJson) ditulis dengan `with`. Default Rollup `assert` sudah
    // usang (peringatan saat start) dan tidak didukung Node 22.
    rollupConfig: {
      output: { importAttributesKey: 'with' },
    },
  },

  runtimeConfig: {
    // Private: hanya tersedia di server-side.
    // Nuxt otomatis override value ini saat container start lewat env var
    // NUXT_BACKEND_INTERNAL_URL (wajib prefix NUXT_ agar dibaca ulang saat
    // runtime, bukan cuma saat build). Jangan baca process.env manual di sini
    // karena nuxt.config.ts dieksekusi saat build time, bukan runtime.
    backendInternalUrl: 'http://adsentral-be-dev:8080',

    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || '/backend',
      backendUrl: process.env.NUXT_PUBLIC_BACKEND_URL || 'http://localhost:8080',
      // Site key widget Cloudflare Turnstile di daftar & lupa password (BE EP02-22), diisi saat runtime lewat
      // NUXT_PUBLIC_TURNSTILE_SITE_KEY. Kosong = widget tidak tampil (dev; BE tanpa secret melewati verifikasi).
      turnstileSiteKey: '',
    }
  },

  icon: {
    serverBundle: {
      // JSON koleksi (±17 MB, terutama material-symbols, simple-icons, mdi) disalin ke .output/server/node_modules dan
      // dimuat Node saat runtime, tidak dibundel Rollup: membundelnya memakan RAM build berlipat (lihat Dockerfile).
      externalizeIconsJson: true,
      collections: [
        'heroicons',
        'mdi',
        'lucide',
        'material-symbols',
        'mdi',
        'fa6-solid',
        'simple-icons',
        'uiw',

      ]
    }
  },

})