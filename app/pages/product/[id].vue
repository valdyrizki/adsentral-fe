<template>
  <div class="bg-white">
    <div class="pt-6 pb-6">
      
      <!-- Breadcrumb -->
      <nav aria-label="Breadcrumb" class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-4">
        <UBreadcrumb :items="breadcrumb" />
      </nav>

      <ClientOnly>
        <template #fallback>
          <AppLoadingSkeleton />
        </template>

      <div v-if="pending">
        <AppLoadingSkeleton/>
      </div>
      <div v-else-if="product == null">
        <UAlert
            title="Terjadi Kesalahan"
            description="Produk tidak ditemukan atau telah dihapus."
            icon="mdi:alert-circle:error"
            color="neutral"
        />
      </div>
      <div v-else>
        <!-- HEADER PRODUCT & ACTION -->
        <div class="mx-auto max-w-7xl mt-2 border rounded-2xl overflow-x-hidden border-primary-200 bg-gray-100">
          <div class="m-2 md:m-4">
            <div class="flex md:flex-row flex-col gap-4">
              <div class="basis-1/3">
                <img
                  :src="getImageUrl(product?.banner_url)"
                  alt="Product Banner"
                  class="mx-auto cursor-zoom-in hover:opacity-90 transition-opacity"
                  width="300"
                  height="300"
                  @click="openImagePreview(product?.banner_url)"
                />
              </div>
              <div class="ml-4 basis-auto">
                <p class="text-2xl "> {{ product?.name }} </p>
                <div class="flex gap-2 mt-2 justify-between">
                  <div class="flex gap-2 items-center">
                    <p class="font-medium">{{ avgRating.toFixed(1) }}</p>
                    <div class="flex gap-0.5">
                      <UIcon
                        v-for="i in 5"
                        :key="i"
                        name="i-heroicons-star-20-solid"
                        :class="i <= Math.round(avgRating) ? 'text-yellow-400' : 'text-gray-300'"
                        class="size-4"
                      />
                    </div>
                    <p class="text-sm text-gray-500">( {{ product?.review_count ?? 0 }} ulasan )</p>
                  </div>
                </div>
                <USeparator class="py-4" />
                <div>
                  <div class="text-5xl text-red-500">
                    Rp {{ product?.sell_price?.toLocaleString('id-ID') ?? '0' }}
                  </div>
                </div>
                <USeparator class="py-4" />

                <!-- Informasi Stock -->
                <div class="flex flex-wrap gap-4 text-sm">
                  <div v-if="product?.delivery_type !== 'AUTO'" class="flex items-center gap-1.5">
                    <UIcon name="lucide:box" class="size-4 text-gray-400" />
                    <span class="text-gray-500">Stok:</span>
                    <span v-if="product?.stock === null || product?.stock === undefined" class="font-medium text-green-600">Tidak terbatas</span>
                    <span v-else-if="product.stock === 0" class="font-medium text-red-500">Habis</span>
                    <span v-else class="font-medium text-gray-800">{{ product.stock.toLocaleString('id-ID') }}</span>
                  </div>
                  <div v-if="product?.min_qty && product.min_qty > 1" class="flex items-center gap-1.5">
                    <UIcon name="lucide:shopping-cart" class="size-4 text-gray-400" />
                    <span class="text-gray-500">Min. pembelian:</span>
                    <span class="font-medium text-gray-800">{{ product.min_qty.toLocaleString('id-ID') }} pcs</span>
                  </div>
                  <div v-if="product?.max_qty" class="flex items-center gap-1.5">
                    <UIcon name="lucide:shopping-cart" class="size-4 text-gray-400" />
                    <span class="text-gray-500">Maks. pembelian:</span>
                    <span class="font-medium text-gray-800">{{ product.max_qty.toLocaleString('id-ID') }} pcs</span>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <UIcon name="mdi:shopping-outline" class="size-4 text-gray-400" />
                    <span class="text-gray-500">Terjual:</span>
                    <span class="font-medium text-gray-800">{{ product?.sold?.toLocaleString('id-ID') ?? 0 }}</span>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <template v-if="product?.delivery_type === 'AUTO' || product?.delivery_type === 'STOCKING'">
                      <UIcon name="i-lucide-zap" class="size-4 text-green-500" />
                      <span class="text-gray-500">Pengiriman:</span>
                      <UTooltip text="Produk ini dikirim secara otomatis begitu pembayaran dikonfirmasi, tanpa perlu menunggu proses manual dari seller.">
                        <span class="inline-flex items-center gap-1 bg-green-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full cursor-default">
                          <UIcon name="i-lucide-zap" class="size-3" />
                          Instant
                        </span>
                      </UTooltip>
                    </template>
                    <template v-else>
                      <UIcon name="mdi:truck-delivery-outline" class="size-4 text-gray-400" />
                      <span class="text-gray-500">Estimasi Pengiriman:</span>
                      <span v-if="product?.delivery_days" class="font-medium text-primary-600">{{ product.delivery_days }} hari</span>
                      <span v-else class="font-medium text-gray-400">-</span>
                    </template>
                  </div>
                  <div v-if="product?.guarantee_days && product.guarantee_days > 0" class="flex items-center gap-1.5">
                    <UIcon name="material-symbols:shield" class="size-4 text-green-500" />
                    <span class="text-gray-500">Garansi:</span>
                    <span class="font-medium text-green-600">{{ product.guarantee_days }} hari</span>
                  </div>
                </div>

                <USeparator class="py-4" />
                <!-- Keterangan status jika bukan ACTIVE -->
                <UAlert
                  v-if="product.status !== 'ACTIVE'"
                  :icon="productStatusInfo.icon"
                  :color="productStatusInfo.color as any"
                  :title="productStatusInfo.title"
                  :description="productStatusInfo.description"
                  variant="subtle"
                  class="mt-2"
                />

                <!-- Seller disuspend penalti (F-110): BE menolak checkout, jadi tombol beli disembunyikan seperti saat libur -->
                <template v-if="product.status === 'ACTIVE' && (merchant?.is_suspended || merchant?.is_holiday)">
                  <UAlert
                    v-if="merchant?.is_suspended"
                    icon="i-heroicons-shield-exclamation"
                    color="error"
                    variant="subtle"
                    title="Toko Sedang Ditangguhkan"
                    description="Toko ini sedang ditangguhkan dan belum bisa menerima pesanan baru."
                    class="mt-4"
                  />
                  <UAlert
                    v-else
                    icon="mdi:beach"
                    color="warning"
                    variant="subtle"
                    title="Toko Sedang Libur"
                    description="Toko ini belum menerima pesanan baru. Chat penjual untuk info kapan buka lagi."
                    class="mt-4"
                  />
                  <div class="flex flex-row gap-2 pt-2">
                    <UButton icon="uiw:message" size="md" color="primary" variant="outline" @click="isChatOpen = true">Chat Penjual</UButton>
                  </div>
                </template>

                <template v-else-if="product.status === 'ACTIVE' && !isOutOfStock">
                  <div class="flex flex-row gap-2 justify-center md:justify-normal mt-4">
                    <UInputNumber v-model="qty" :min="product?.min_qty ?? 1" :max="effectiveMaxQty" size="xl"/>
                  </div>

                  <div class="flex flex-row gap-2 pt-2">
                    <UButton icon="uiw:message" size="md" color="primary" variant="outline" @click="isChatOpen = true">Chat Penjual</UButton>
                    <UButton icon="mdi:cart-outline" color="primary" variant="soft" size="xl" class="basis-auto" @click="addToCart">Masukan Keranjang</UButton>
                    <UButton trailing-icon="i-lucide-arrow-right" color="primary" variant="solid" size="xl" class="basis-auto" @click="buyNow">Beli Sekarang</UButton>
                  </div>
                </template>

                <template v-else-if="product.status === 'ACTIVE' && isOutOfStock">
                  <UAlert
                    icon="mdi:package-variant-remove"
                    color="error"
                    variant="subtle"
                    title="Stok Habis"
                    description="Produk ini sedang tidak tersedia. Chat penjual untuk info ketersediaan berikutnya."
                    class="mt-4"
                  />
                  <div class="flex flex-row gap-2 pt-2">
                    <UButton icon="uiw:message" size="md" color="primary" variant="outline" @click="isChatOpen = true">Chat Penjual</UButton>
                  </div>
                </template>

                <div v-else class="flex flex-row gap-2 pt-2">
                  <UButton icon="uiw:message" size="md" color="primary" variant="outline" @click="isChatOpen = true">Chat Penjual</UButton>
                </div>
              </div>
            </div>
          </div>
          
        </div>

        <div class="mx-auto max-w-7xl mt-2 border rounded-2xl overflow-x-hidden border-primary-200 bg-gray-100">
          <div class="m-2 md:m-4">
            <div class="flex md:flex-row flex-col gap-4">
              <div class="basis-1/3 mx-auto">
                <div class="text-2xl text-center">
                  Gambar Produk
                </div>

                <div v-if="product?.product_image_url.length == 0" class="flex flex-col *:**:items-center justify-center">
                  <h1 class="mx-auto text-center pt-4 md:pt-10">Tidak ada gambar lain</h1>
                </div>
                <div v-else>
                  <UCarousel
                    v-slot="{ item }"
                    :auto-scroll="{ startDelay: 100 }"
                    loop
                    :items="product?.product_image_url"
                    :ui="{ item: 'basis-1/2 hover:transition-all hover:duration-300 hover:ease-in-out hover:-mt-1' }"
                    class="mt-4"
                  >
                    <div class="m-1">
                      <img
                        :src="getImageUrl(item)"
                        class="mx-auto rounded-2xl cursor-zoom-in hover:opacity-90 transition-opacity"
                        @click="openImagePreview(item)"
                      />
                    </div>
                  </UCarousel>
                </div>
              </div>
              <USeparator class="sm:hidden " />
              <div class="ml-4 basis-2/3">

                <div class="flex flex-row gap-2">
                  <div class="basis-auto">
                    <NuxtLink :to="`/merchant/${product?.merchant_id}`" class="text-xs text-gray-600 hover:underline">
                      <UAvatar
                      :src="getImageUrl(product?.merchant_logo)"
                      
                      size="3xl"
                    />

                    
                    </NuxtLink>
                  </div>

                  <div class="basis-auto">
                    <NuxtLink :to="`/merchant/${product?.merchant_id}`" class="text-2xl hover:underline inline-flex items-center gap-1.5">
                      {{ product?.merchant_name }}
                      <UTooltip v-if="product?.verified_seller" text="Seller Terverifikasi">
                        <UIcon name="mdi:check-decagram" class="text-primary size-5 shrink-0" />
                      </UTooltip>
                    </NuxtLink>
                    <div v-if="merchantLoading">
                      <AppLoadingSkeleton/>
                    </div>
                    <div v-else class="flex flex-row gap-2 items-center">
                      <div v-if="merchant?.average_rating != null && merchant.average_rating > 0" class="flex items-center gap-1 text-sm">
                        <UIcon name="material-symbols:star-rounded" class="text-yellow-400 size-4" />
                        <span class="font-medium">{{ merchant.average_rating.toFixed(1) }}</span>
                        <span class="text-gray-500">({{ merchant.review_count }} ulasan)</span>
                      </div>
                      <div v-else class="text-sm text-gray-400">
                        Toko baru
                      </div>
                    </div>
                  </div>
                </div>

                <div class="pt-2">
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <div class="flex flex-row gap-1 items-center">
                      <UIcon name="lucide:box" class="size-5 text-gray-500 shrink-0" />
                      <span class="text-gray-600 text-sm">Produk :</span>
                      <span class="text-sm font-medium">{{ merchant?.product_count?.toLocaleString('id-ID') ?? '-' }}</span>
                    </div>

                    <div class="flex flex-row gap-1 items-center">
                      <UIcon name="mdi:shopping-outline" class="size-5 text-gray-500 shrink-0" />
                      <span class="text-gray-600 text-sm">Terjual :</span>
                      <span class="text-sm font-medium">{{ merchant?.total_sold?.toLocaleString('id-ID') ?? '-' }}</span>
                    </div>

                    <div class="flex flex-row gap-1 items-center">
                      <UIcon name="lucide:calendar-plus" class="size-5 text-gray-500 shrink-0" />
                      <span class="text-gray-600 text-sm">Bergabung :</span>
                      <span class="text-sm font-medium">{{ merchant?.created_at ? formatDate(merchant.created_at) : '-' }}</span>
                    </div>

                    <div class="flex flex-row gap-1 items-center">
                      <UIcon name="material-symbols:star-rounded" class="size-5 text-yellow-400 shrink-0" />
                      <span class="text-gray-600 text-sm">Ulasan :</span>
                      <span class="text-sm font-medium">{{ merchant?.review_count?.toLocaleString('id-ID') ?? '-' }}</span>
                    </div>

                    <div class="flex flex-row gap-1 items-center">
                      <UIcon name="heroicons:globe-alt" class="size-5 text-gray-500 shrink-0" />
                      <span class="text-gray-600 text-sm">Negara :</span>
                      <span class="text-sm font-medium">{{ merchant?.country ?? '-' }}</span>
                    </div>

                    <div class="flex flex-row gap-1 items-center">
                      <UIcon name="lucide:clock" class="size-5 text-gray-500 shrink-0" />
                      <span class="text-gray-600 text-sm">Jam Operasional :</span>
                      <span class="text-sm font-medium">
                        {{ merchant?.open_time && merchant?.close_time ? `${merchant.open_time} - ${merchant.close_time}` : '24 Jam' }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        <!-- DESKRIPSI & RATING -->
        <div class="mx-auto max-w-7xl mt-2 border rounded-2xl overflow-x-hidden border-primary-200 bg-gray-100">
          <div class="m-2 md:m-4">
            <UTabs size="xl" color="primary" variant="link" :items="items" class="w-full">
              <template #description>
                <div 
                  class="prose prose-sm md:prose-base max-w-none p-4" 
                  v-html="sanitizedDescription"
                ></div>
              </template>
              
              <template #review>
                <div class="p-4">
                  <!-- Filter -->
                  <div class="flex flex-col sm:flex-row gap-3 mb-5">
                    <UInput
                      v-model="reviewKeyword"
                      icon="i-lucide-search"
                      placeholder="Cari ulasan..."
                      class="sm:w-64"
                    />
                    <div class="flex gap-2 flex-wrap items-center">
                      <UButton
                        size="sm"
                        :variant="reviewRating === null ? 'solid' : 'outline'"
                        color="primary"
                        @click="reviewRating = null; reviewPage = 1"
                      >Semua</UButton>
                      <UButton
                        v-for="r in [5, 4, 3, 2, 1]"
                        :key="r"
                        size="sm"
                        :variant="reviewRating === r ? 'solid' : 'outline'"
                        color="primary"
                        @click="reviewRating = r; reviewPage = 1"
                      >
                        <UIcon name="i-heroicons-star-20-solid" class="size-3 text-yellow-400" />
                        {{ r }}
                      </UButton>
                    </div>
                  </div>

                  <!-- Loading -->
                  <div v-if="reviewLoading">
                    <AppLoadingSkeleton />
                  </div>

                  <!-- Empty -->
                  <div v-else-if="!reviews?.content?.length" class="flex flex-col items-center justify-center py-12 gap-3 text-center">
                    <UIcon name="i-heroicons-chat-bubble-left-ellipsis" class="size-12 text-gray-300" />
                    <p class="text-gray-500">Tidak ada ulasan yang ditemukan.</p>
                  </div>

                  <!-- Review List -->
                  <div v-else class="space-y-4">
                    <!-- Summary -->
                    <div class="flex items-center gap-3 pb-4 border-b">
                      <div class="text-4xl font-bold text-yellow-500">{{ avgRating.toFixed(1) }}</div>
                      <div>
                        <div class="flex gap-0.5">
                          <UIcon
                            v-for="i in 5"
                            :key="i"
                            name="i-heroicons-star-20-solid"
                            :class="i <= Math.round(avgRating) ? 'text-yellow-400' : 'text-gray-300'"
                            class="size-5"
                          />
                        </div>
                        <p class="text-sm text-gray-500 mt-0.5">{{ product?.review_count ?? 0 }} ulasan</p>
                      </div>
                    </div>

                    <!-- Each Review Group -->
                    <div
                      v-for="group in reviewGroups"
                      :key="group.buyer.id"
                      class="border-b pb-5 last:border-0 last:pb-0 space-y-3"
                    >
                      <!-- Buyer Review -->
                      <div class="flex gap-3">
                        <UAvatar :alt="group.buyer.reviewer_username" size="md" />
                        <div class="flex-1">
                          <div class="flex items-center justify-between">
                            <span class="font-medium text-sm">{{ group.buyer.reviewer_username }}</span>
                            <span class="text-xs text-gray-400">{{ formatDate(group.buyer.created_at) }}</span>
                          </div>
                          <div class="flex gap-0.5 mt-1">
                            <UIcon
                              v-for="i in 5"
                              :key="i"
                              name="i-heroicons-star-20-solid"
                              :class="i <= group.buyer.rating ? 'text-yellow-400' : 'text-gray-300'"
                              class="size-4"
                            />
                          </div>
                          <p class="mt-2 text-sm text-gray-700 whitespace-pre-line">{{ group.buyer.comment }}</p>
                        </div>
                      </div>

                      <!-- Seller Reply -->
                      <div v-if="group.seller" class="ml-10 pl-4 border-l-2 border-primary-200 bg-primary-50 rounded-r-xl py-3 pr-3">
                        <div class="flex gap-3">
                          <UAvatar
                            :src="getImageUrl(product?.merchant_logo)"
                            :alt="product?.merchant_name"
                            size="sm"
                          />
                          <div class="flex-1">
                            <div class="flex items-center justify-between gap-2">
                              <div class="flex items-center gap-1.5">
                                <span class="font-semibold text-sm text-primary-700">{{ product?.merchant_name }}</span>
                                <UBadge size="xs" color="primary" variant="subtle">Penjual</UBadge>
                              </div>
                              <span class="text-xs text-gray-400 shrink-0">{{ formatDate(group.seller.created_at) }}</span>
                            </div>
                            <p class="mt-1.5 text-sm text-gray-700 whitespace-pre-line">{{ group.seller.comment }}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <!-- Pagination -->
                    <div v-if="reviews.total_pages > 1" class="flex justify-center pt-4">
                      <UPagination
                        v-model:page="reviewPage"
                        :total="reviews.total_elements"
                        :items-per-page="reviewSize"
                      />
                    </div>
                  </div>
                </div>
              </template>
            </UTabs>
          </div>
        </div>
      </div>
      </ClientOnly>


    </div>
  </div>

  <ChatModalBuyer
    v-model="isChatOpen"
    :product="product"
    :merchant-id="product?.merchant_id"
  />

  <!-- Preview Gambar Produk -->
  <UModal v-model:open="isPreviewOpen" :ui="{ content: 'max-w-3xl' }">
    <template #content>
      <div class="relative bg-black flex items-center justify-center min-h-[50vh]">
        <UButton
          icon="i-lucide-x"
          color="neutral"
          variant="ghost"
          class="absolute top-2 right-2 z-10 text-white hover:bg-white/10"
          @click="isPreviewOpen = false"
        />

        <UButton
          v-if="previewImages.length > 1"
          icon="i-lucide-chevron-left"
          color="neutral"
          variant="ghost"
          size="xl"
          class="absolute left-2 z-10 text-white hover:bg-white/10"
          @click="prevPreviewImage"
        />

        <img
          :src="getImageUrl(previewImages[previewIndex])"
          alt="Preview gambar produk"
          class="max-h-[80vh] w-auto mx-auto object-contain"
        />

        <UButton
          v-if="previewImages.length > 1"
          icon="i-lucide-chevron-right"
          color="neutral"
          variant="ghost"
          size="xl"
          class="absolute right-2 z-10 text-white hover:bg-white/10"
          @click="nextPreviewImage"
        />

        <div
          v-if="previewImages.length > 1"
          class="absolute bottom-2 left-1/2 -translate-x-1/2 text-white text-xs bg-black/50 px-2 py-1 rounded-full"
        >
          {{ previewIndex + 1 }} / {{ previewImages.length }}
        </div>
      </div>
    </template>
  </UModal>

</template>

<script setup lang="ts" >
import ChatModalBuyer from '~/components/form/ChatModalBuyer.vue'
import { useMerchantApi } from '~/composables/api/merchant'
import { useProductsApi } from '~/composables/api/product'
import { useReviewApi } from '~/composables/api/review'
import type { MerchantResponse } from '~/types/MerchantResponse'
import type { ProductResponse } from '~/types/product/ProductResponse'
import type { ReviewResponse } from '~/types/review/ReviewResponse'
import type { PageResponse } from '~/types/PageResponse'
import dayjs from 'dayjs'
import 'dayjs/locale/id'

dayjs.locale('id')

definePageMeta({
  // /product/123 dan /product/123-nama halaman yang sama: mengganti alamat ke bentuk lengkap tidak memuat ulang produk (PL-08)
  key: route => `product-${String(route.params.id).split('-')[0]}`,
})

//reactive state
const isChatOpen = ref(false)
const qty = ref<number>(1)

//preview gambar produk
const isPreviewOpen = ref(false)
const previewIndex = ref(0)
const previewImages = computed(() => [
  product.value?.banner_url,
  ...(product.value?.product_image_url ?? []),
].filter((url): url is string => !!url))

function openImagePreview(url?: string | null) {
  if (!url) return
  const index = previewImages.value.indexOf(url)
  previewIndex.value = index === -1 ? 0 : index
  isPreviewOpen.value = true
}

function nextPreviewImage() {
  previewIndex.value = (previewIndex.value + 1) % previewImages.value.length
}

function prevPreviewImage() {
  previewIndex.value = (previewIndex.value - 1 + previewImages.value.length) % previewImages.value.length
}

//ambil config
const config = useRuntimeConfig()
const route = useRoute()
const toast = useToast()

//store
const useUserStore = useAuthStore()

// Ambil API function
const { fetchProductById } = useProductsApi()
const { fetchMerchantById } = useMerchantApi()
const { fetchReviewByProduct } = useReviewApi()

// Parameter /product/123-akun-ml-epic: yang dipakai hanya ID di depan; parameter tanpa angka di depan diteruskan apa adanya
// sehingga tetap berakhir "Produk tidak ditemukan" seperti sebelumnya
const productId = productIdFromParam(route.params.id) ?? String(route.params.id)

const router = useRouter()

// ✅ SSR SAFE FETCH OLD
const { data: product, pending, refresh } = await useAsyncData<ProductResponse>(
  `product-${productId}`,
  async () => {
    const p = await fetchProductById(productId)
    // Alamat lama (/product/123) atau slug yang tidak sesuai nama sekarang → ganti ke alamat lengkap tanpa menambah riwayat.
    // Ditunggu sebelum produk tampil: selama navigasi ini berjalan Nuxt mengabaikan navigateTo lain, jadi klik
    // "Beli Sekarang" di jeda itu tidak berpindah ke /cart. Bukan 301 di server karena produk hanya dimuat di browser.
    // Lewati bila pengguna sudah berpindah halaman sebelum produk termuat.
    const path = productPath(p.id, p.name)
    if (route.path !== path && router.currentRoute.value.path === route.path) {
      await navigateTo({ path, query: route.query, hash: route.hash }, { replace: true })
    }
    return p
  },
  { server: false }
)

watch(
  () => product.value?.min_qty,
  (minQty) => {
    qty.value = minQty ?? 1
  },
  { immediate: true }
)

  const {
  data: merchant,
  pending: merchantLoading,
  refresh: refreshMerchant
} = await useAsyncData<MerchantResponse | null>(
  () => `merchant-${product.value?.merchant_id}`,  // ✅ key dinamis
  () => {
    if (!product.value?.merchant_id) return Promise.resolve(null)
    return fetchMerchantById(product.value.merchant_id)
  },
  {
    watch: [() => product.value?.merchant_id],  // ✅ re-fetch saat merchant_id berubah
    // tanpa `immediate: false`: saat halaman dibuka langsung produk belum ada, dan key yang berubah setelah
    // produk dimuat tidak memicu fetch bila immediate false, sehingga kartu toko kosong (F-82)
    server: false,
  }
)

const reviewPage = ref(1)
const reviewSize = ref(5)
const reviewRating = ref<number | null>(null)
const reviewKeyword = ref('')
const reviewKeywordDebounced = ref('')

let _kwTimer: ReturnType<typeof setTimeout>
watch(reviewKeyword, (val) => {
  clearTimeout(_kwTimer)
  _kwTimer = setTimeout(() => {
    reviewKeywordDebounced.value = val
    reviewPage.value = 1
  }, 400)
})

const {
  data: reviews,
  pending: reviewLoading,
} = await useAsyncData<PageResponse<ReviewResponse> | null>(
  `reviews-${productId}`,
  async () => {
    if (!product.value?.id) return null
    try {
      return await fetchReviewByProduct(
        product.value.id,
        reviewPage.value - 1,
        reviewSize.value,
        reviewKeywordDebounced.value || undefined,
        reviewRating.value ?? undefined,
      )
    } catch {
      return null
    }
  },
  {
    server: false,
    // product.id: fetch pertama berjalan sebelum produk termuat (return null), jadi ulang saat id tersedia (F-44)
    watch: [() => product.value?.id, reviewPage, reviewRating, reviewKeywordDebounced],
  }
)

const isOutOfStock = computed(() =>
  product.value?.delivery_type !== 'AUTO' && product.value?.stock === 0
)

const effectiveMaxQty = computed(() => {
  const limits: number[] = []
  if (product.value?.delivery_type !== 'AUTO' && product.value?.stock != null) {
    limits.push(product.value.stock)
  }
  if (product.value?.max_qty != null) {
    limits.push(product.value.max_qty)
  }
  return limits.length ? Math.min(...limits) : undefined
})

const productStatusInfo = computed(() => {
  const map: Record<string, { title: string; description: string; icon: string; color: string }> = {
    REVIEW: {
      title: 'Produk Sedang Direview',
      description: 'Produk ini sedang menunggu persetujuan admin dan belum dapat dibeli.',
      icon: 'i-heroicons-clock',
      color: 'info',
    },
    INACTIVE: {
      title: 'Produk Tidak Tersedia',
      description: 'Produk ini sedang ditangguhkan oleh seller dan tidak dapat dibeli saat ini.',
      icon: 'i-heroicons-pause-circle',
      color: 'warning',
    },
    NONACTIVE: {
      title: 'Produk Tidak Aktif',
      description: 'Produk ini dinonaktifkan dan tidak dapat dibeli saat ini.',
      icon: 'i-heroicons-x-circle',
      color: 'error',
    },
    SUSPEND: {
      title: 'Produk Disuspend',
      description: 'Produk ini disuspend karena melanggar ketentuan dan tidak dapat dibeli.',
      icon: 'i-heroicons-shield-exclamation',
      color: 'error',
    },
  }
  return map[product.value?.status ?? ''] ?? {
    title: 'Produk Tidak Tersedia',
    description: 'Produk ini tidak dapat dibeli saat ini.',
    icon: 'i-heroicons-exclamation-circle',
    color: 'neutral',
  }
})

const deliveryTypeInfo = computed(() => {
  const map: Record<string, { label: string; icon: string; iconClass: string; color: string }> = {
    MANUAL: {
      label: 'Manual',
      icon: 'i-lucide-package',
      iconClass: 'text-gray-500',
      color: 'neutral',
    },
    AUTO: {
      label: 'Otomatis',
      icon: 'i-lucide-zap',
      iconClass: 'text-primary-500',
      color: 'info',
    },
    STOCKING: {
      label: 'File Digital',
      icon: 'i-lucide-file-check',
      iconClass: 'text-green-500',
      color: 'success',
    },
  }
  return map[product.value?.delivery_type ?? 'MANUAL'] ?? map['MANUAL']
})

// rata-rata & jumlah dari produk (semua ulasan pembeli), bukan dari halaman ulasan yang sedang tampil (T-65)
const avgRating = computed(() => Number(product.value?.average_rating ?? 0))

// BE mengirim ulasan pembeli saja; balasan penjual (ulasan seller di transaksi yang sama) ada di seller_reply (T-65)
const reviewGroups = computed(() => {
  const content = reviews.value?.content ?? []
  return content
    .filter(r => r.user_type === 'BUYER')
    .map(buyer => ({ buyer, seller: buyer.seller_reply ?? null }))
})

const formatDate = (iso: string) => dayjs(iso).format('D MMM YYYY')

//add to cart
const cartStore = useCartStore()

const addToCart = async() =>{
  try{
    cartStore.addToCart(qty.value,product.value)
    toast.add({
    title: 'Berhasil !',
    description: "Berhasil masukan produk ke keranjang",
    color: "success",
    actions: [{
      icon: 'mdi:cart',
      label: 'Lihat Keranjang',
      color: 'neutral',
      variant: 'outline',
      onClick: () => {
        navigateTo("/cart")
      }
    }]
  })
  }catch(e:any){
    toast.add({
      title: "Terjadi Kesalahan",
      description: e.message,
      color: "error",
      icon: "material-symbols:error-outline"
    })
  }
}

//Beli sekarang
const buyNow = async() =>{
  try{
    cartStore.addToCart(qty.value,product.value)
    navigateTo("/cart")
    
  }catch(e:any){
    toast.add({
      title: "Terjadi Kesalahan",
      description: e.message,
      color: "error",
      icon: "material-symbols:error-outline"
    })
  }
  
  
}


  
const items = ref([
  {
    label: 'Deskripsi Produk',
    icon: 'lucide:box',
    slot: 'description' as const
  },
  {
    label: 'Review Pembeli',
    icon: 'i-heroicons-star-20-solid',
    slot: 'review' as const
  }
])


const breadcrumb = computed(() => [
  { label: 'Home', icon: 'i-lucide-home', to: '/' },
  { label: 'Produk', icon: 'i-lucide-box', to: '/category' },
  { label: product.value?.name ?? 'Detail Produk', icon: 'i-lucide-package' },
])

const requestUrl = useRequestURL()
useHead({
  title: () => `${product.value?.name ?? 'Detail Produk'} — Adsentral`,
  link: () => product.value ? [{ rel: 'canonical', href: requestUrl.origin + productPath(product.value.id, product.value.name) }] : [],
})

// ✅ Sanitize description sebelum render (daftar tag bersama: utils/productDescription.ts)
const sanitizedDescription = computed(() => sanitizeProductDescription(product.value?.description))




</script>

<style>
/* Fix spacing TipTap output: <p> nested di <li> */
.prose li > p {
  margin: 0;
}

/* Hide paragraph kosong dari double-enter user */
.prose p:empty {
  display: none;
}
</style>