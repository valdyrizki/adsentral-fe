<template>
  <div class="w-full p-1 md:p-0 bg-white">
    <!-- ClientOnly: tidak render di server, langsung client -->
    <ClientOnly>
      <div v-if="pending || error || !sections.length" :class="CARD">
        <AppHeaderSection
          title="Produk"
          description="Cari produk yang kamu cari disini!"
          to="/category#produk"
          icon="material-symbols:shopping-bag-sharp"
        />
        <USeparator />
        <div class="p-4">
          <AppLoadingSkeleton v-if="pending" />
          <UAlert
            v-else-if="error"
            title="Terjadi Kesalahan"
            :description="error.message || 'Gagal memuat produk'"
            icon="mdi:alert-circle"
            color="error"
          />
          <UAlert
            v-else
            title="Tidak ada produk"
            description="Belum ada produk tersedia saat ini"
            icon="lucide:history"
            color="neutral"
          />
        </div>
      </div>

      <div v-else class="space-y-4">
        <section v-for="section in sections" :key="section.title" :class="CARD">
          <AppHeaderSection
            :title="section.title"
            :description="section.description"
            :to="section.to"
            :icon="section.icon"
          />
          <USeparator />
          <div class="p-4 grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-4">
            <div
              v-for="product in section.products"
              :key="product.id"
              class="relative group border border-transparent hover:border hover:rounded-2xl hover:border-primary-200 p-1 transition-all duration-300 ease-in-out"
            >
              <AppProductItem :product="product" />
            </div>
          </div>
        </section>
      </div>

      <!-- Fallback: ditampilkan saat SSR dan sebelum client mount -->
      <template #fallback>
        <div :class="CARD">
          <div class="p-4">
            <AppLoadingSkeleton />
          </div>
        </div>
      </template>
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { useProductsApi } from '~/composables/api/product'
import type { HomeProductsResponse } from '~/types/product/HomeProductsResponse'

const CARD = 'mx-auto w-full md:w-3/4 border rounded-2xl border-primary-200 bg-gray-100'

const { fetchHomeProducts } = useProductsApi()

// useAsyncData dengan server: false karena endpoint ini public
// tapi pakai nitro proxy, jadi fetch di client lebih aman
const { data: home, pending, error } = await useAsyncData<HomeProductsResponse>(
  'products-home',
  () => fetchHomeProducts(),
  {
    server: false  // fetch di client, hindari SSR fetch tanpa context
  }
)

// Isi dan urutannya dari BE (PL-04); bagian kosong tidak ditampilkan
const sections = computed(() => [
  {
    title: 'Terlaris',
    description: 'Paling banyak dipesan dalam 30 hari terakhir',
    to: '/category?sort=terlaris#produk',
    icon: 'lucide:flame',
    products: home.value?.best_sellers ?? [],
  },
  {
    title: 'Rekomendasi',
    description: 'Produk pilihan yang siap dibeli sekarang',
    to: '/category#produk',
    icon: 'material-symbols:shopping-bag-sharp',
    products: home.value?.recommended ?? [],
  },
  {
    title: 'Baru Ditambahkan',
    description: 'Produk terbaru dari para penjual',
    to: '/category#produk',
    icon: 'material-symbols:fiber-new',
    products: home.value?.newest ?? [],
  },
].filter((section) => section.products.length))
</script>
