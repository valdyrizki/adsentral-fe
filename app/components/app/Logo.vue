<template>
  <span class="inline-flex items-center gap-1">
    <svg viewBox="0 0 64 64" :class="small ? 'size-8' : 'size-8 md:size-10'" class="shrink-0" aria-hidden="true">
      <g fill="none" stroke="currentColor" stroke-linecap="round">
        <path :class="small ? 'stroke-[9.5]' : 'stroke-[9.5] md:stroke-8'" d="M16 12 48 52" />
        <path :class="small ? 'stroke-8' : 'stroke-8 md:stroke-[6.5]'" d="M35.2 36C44 35 48 26 46 14M28.8 28C20 29 16 38 18 50" />
      </g>
      <circle cx="28.3" cy="43" r="4.3" class="fill-primary-500" />
    </svg>
    <span :class="symbolOnly ? 'sr-only' : 'flex flex-col'">
      <span class="font-extrabold tracking-[-0.03em]" :class="[small ? 'text-lg' : 'text-base md:text-2xl', subtitle && 'leading-5']">Adsentral</span>
      <span v-if="subtitle" class="text-xs text-muted">{{ subtitle }}</span>
    </span>
  </span>
</template>

<script setup lang="ts">
// Logo final horizontal (docs/Adsentral-Canvas-Desain.pdf, lembar logo & mockup website). Warna simbol dan wordmark
// mengikuti warna teks: beri class text-white di latar navy, text-navy-900 di latar putih.
// Simbol 32 px memakai garis lebih tebal agar tidak pecah. Default (header): di HP mengecil supaya header pengunjung
// (keranjang + Daftar + Masuk) muat di 360 px. small (footer, sidebar panel): selalu ukuran kecil.
withDefaults(defineProps<{ small?: boolean, symbolOnly?: boolean, subtitle?: string }>(), {
  small: false, symbolOnly: false, subtitle: undefined,
})
</script>
