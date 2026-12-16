<template>
  <section class="bg-navy-50">
    <div class="mx-auto flex w-full items-center justify-between gap-8 px-4 py-10 md:w-3/4 md:px-2 lg:py-14">
      <div>
        <p class="w-fit rounded-full bg-primary-50 px-3 py-1 text-[13px] font-bold text-primary-600">Marketplace produk digital</p>
        <h1 class="mt-4 max-w-[600px] text-3xl font-extrabold tracking-[-0.03em] text-navy-900 lg:text-4xl xl:text-[46px] xl:leading-[1.1]">
          Akun iklan &amp; aset digital, siap pakai.
        </h1>
        <p class="mt-4 max-w-[540px] text-navy-700 lg:text-lg">
          Temukan akun Facebook Ads, Business Manager, fanpage, dan akun TikTok Ads dari satu tempat.
        </p>
        <div class="mt-5 flex flex-wrap gap-3">
          <UButton to="#produk" size="xl" label="Jelajahi produk" class="px-5 py-3 font-bold" />
          <UButton to="/panduan-belanja" size="xl" color="neutral" variant="outline" label="Cara beli" class="px-5 py-3 font-bold text-navy-900 ring-navy-900" />
        </div>
      </div>

      <!-- Hiasan: di HP dan tablet disembunyikan supaya kategori & produk tidak terdorong jauh ke bawah -->
      <div class="hidden h-80 w-[44%] max-w-[506px] shrink-0 items-center justify-center rounded-[20px] bg-navy-900 lg:flex" aria-hidden="true">
        <AppLogo symbol-only class="text-white [&_svg]:size-[220px]" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
// Hero beranda sesuai docs/Adsentral-Canvas-Desain.pdf (lembar mockup website). "Jelajahi produk" menggulir ke #produk di pages/index.vue.
</script>
