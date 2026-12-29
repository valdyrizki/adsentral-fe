<template>
  <UCard>
    <NuxtLink to="/admin/product">
      <div class="flex items-center gap-2 p-4 border rounded-2xl border-primary-500 hover:bg-primary-50 cursor-pointer w-1/2 md:w-1/5">
        <UIcon name="i-lucide-arrow-left" class="size-5 text-primary-500" />
        <span class="font-medium text-primary-500">Kembali ke Produk</span>
      </div>
    </NuxtLink>
  </UCard>

  <ClientOnly>
    <template #fallback>
      <div class="mt-6"><AppLoadingSkeleton /></div>
    </template>

  <div class="mt-6">

    <div v-if="productLoading">
      <AppLoadingSkeleton />
    </div>

    <UCard v-else-if="productError || !product">
      <div class="flex flex-col items-center justify-center py-16 gap-4 text-center">
        <UIcon name="i-lucide-package-x" class="size-16 text-gray-400" />
        <div class="text-xl font-semibold text-gray-700">Produk Tidak Ditemukan</div>
        <div class="text-sm text-gray-500">Produk yang Anda cari tidak ditemukan atau tidak dapat diakses.</div>
        <NuxtLink to="/admin/product">
          <UButton icon="i-lucide-arrow-left" variant="outline" color="primary">Kembali ke Daftar Produk</UButton>
        </NuxtLink>
      </div>
    </UCard>

    <UCard v-else>
      <template #header>
        <div class="flex items-center gap-3">
          <div class="text-lg font-semibold">Detail Produk</div>
          <UBadge :color="statusColor(product.status)" :label="statusLabel(product.status)" />
          <UBadge color="neutral" variant="outline" size="sm">
            <UIcon name="i-lucide-eye" class="mr-1" />
            Mode Lihat
          </UBadge>
        </div>
      </template>

      <div>
        <AppContactWarning :found="contacts" class="mb-4" />

        <!-- Foto Produk -->
        <div>
          <div class="font-medium mb-2">Foto Produk</div>

          <div>
            <div class="font-medium p-4">Foto Utama</div>
            <div class="flex gap-4 sm:flex-row flex-col">
              <img
                v-if="product.banner_url"
                :src="getImageUrl(product.banner_url)"
                :alt="product.name"
                class="w-64 min-h-48 rounded object-cover border"
              />
              <div v-else class="w-64 min-h-48 rounded border border-dashed border-gray-300 flex items-center justify-center text-gray-400 text-sm">
                Tidak ada foto utama
              </div>
            </div>
          </div>

          <div v-if="product.product_image_url?.length">
            <div class="font-medium p-4">Foto Tambahan</div>
            <div class="flex gap-4 sm:flex-row flex-col">
              <div v-for="(imgUrl, idx) in product.product_image_url.slice(0, 3)" :key="idx">
                <div class="text-sm p-1">Foto Tambahan {{ idx + 1 }}</div>
                <img
                  :src="getImageUrl(imgUrl)"
                  :alt="product.name"
                  class="w-64 min-h-24 rounded object-cover border"
                />
              </div>
            </div>
          </div>
        </div>

        <USeparator class="py-4" />

        <!-- Detail Produk -->
        <div>
          <div class="font-medium mb-4">Detail Produk</div>
          <div class="grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2">

            <div>
              <label class="block text-sm font-medium text-gray-900 mb-1">Nama Produk</label>
              <div class="w-full min-h-9 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 break-words"><AppContactText :text="product.name" /></div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-900 mb-1">Slug</label>
              <UInput :model-value="product.slug" disabled class="block w-full" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-900 mb-1">Merchant</label>
              <UInput :model-value="product.merchant_name" disabled class="block w-full" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-900 mb-1">Kategori</label>
              <UInput :model-value="product.category_name" disabled class="block w-full" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-900 mb-1">Harga Jual</label>
              <UInput :model-value="'Rp ' + product.sell_price.toLocaleString('id-ID')" disabled class="block w-full" />

              <div v-if="product.sell_price > 0" class="mt-3 rounded-lg border border-primary-100 bg-primary-50 p-3 text-xs space-y-1">
                <div class="flex justify-between text-gray-600">
                  <span>Harga Jual</span>
                  <span class="font-medium text-gray-800">Rp {{ product.sell_price.toLocaleString('id-ID') }}</span>
                </div>
                <div class="flex justify-between text-gray-600">
                  <span>Biaya Admin ({{ trxFeePercent }}%)</span>
                  <span class="font-medium text-red-500">- Rp {{ adminFeeAmount.toLocaleString('id-ID') }}</span>
                </div>
                <div class="flex justify-between border-t border-primary-200 pt-1 font-semibold text-primary-700">
                  <span>Estimasi Pendapatan Diterima</span>
                  <span>Rp {{ estimatedIncome.toLocaleString('id-ID') }}</span>
                </div>
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-900 mb-1">Stok</label>
              <UInput :model-value="product.stock === null ? 'Unlimited' : String(product.stock)" disabled class="block w-full" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-900 mb-1">Minimal Pembelian</label>
              <UInput :model-value="(product.min_qty ?? 1) + ' pcs'" disabled class="block w-full" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-900 mb-1">Maksimal Pembelian</label>
              <UInput :model-value="product.max_qty != null ? product.max_qty + ' pcs' : 'Tidak terbatas'" disabled class="block w-full" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-900 mb-1">Terjual</label>
              <UInput :model-value="String(product.sold)" disabled class="block w-full" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-900 mb-1">Tipe Pengiriman</label>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-1">
                <div
                  v-for="opt in deliveryTypeOptions"
                  :key="opt.value"
                  class="relative flex flex-col gap-2 p-4 rounded-xl border-2 transition-all"
                  :class="product.delivery_type === opt.value
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 bg-white opacity-50'"
                >
                  <div class="flex items-center gap-2">
                    <UIcon :name="opt.icon" class="size-5" :class="product.delivery_type === opt.value ? 'text-primary-500' : 'text-gray-400'" />
                    <span class="font-semibold text-sm" :class="product.delivery_type === opt.value ? 'text-primary-700' : 'text-gray-700'">
                      {{ opt.label }}
                    </span>
                    <UBadge v-if="product.delivery_type === opt.value" color="primary" size="xs" class="ml-auto">Dipilih</UBadge>
                  </div>
                  <p class="text-xs text-gray-500 leading-relaxed">{{ opt.description }}</p>
                </div>
              </div>
            </div>

            <div v-if="product.delivery_type === 'MANUAL'">
              <label class="block text-sm font-medium text-gray-900 mb-1">Estimasi Pengiriman (Hari)</label>
              <UInput :model-value="product.delivery_days !== null ? String(product.delivery_days) : '-'" disabled class="block w-full" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-900 mb-1">Masa Garansi (Hari)</label>
              <UInput :model-value="product.guarantee_days ? String(product.guarantee_days) : 'Tidak ada garansi'" disabled class="block w-full" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-900 mb-1">Distributor</label>
              <div class="w-full min-h-9 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 break-words"><AppContactText :text="product.distributor || '-'" /></div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-900 mb-1">Rating</label>
              <UInput :model-value="product.average_rating ? product.average_rating.toFixed(1) + ' / 5' : '-'" disabled class="block w-full" />
            </div>

            <div class="sm:col-span-2">
              <label class="block text-sm font-medium text-gray-900 mb-1">Deskripsi</label>
              <div
                class="w-full min-h-32 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 prose max-w-none"
                v-html="description.html"
              />
            </div>

            <!-- Konfigurasi AUTO -->
            <template v-if="product.auto_config">
              <div class="sm:col-span-2">
                <USeparator class="mb-4" />
                <div class="font-medium mb-4 text-primary-700">Konfigurasi Pengiriman Otomatis</div>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-900 mb-1">Judul Pesan Otomatis</label>
                <div class="w-full min-h-9 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 break-words"><AppContactText :text="product.auto_config.title" /></div>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-900 mb-1">File Lampiran</label>
                <div v-if="product.auto_config.file_url" class="flex items-center gap-2 text-sm text-gray-600 p-2 border rounded-md bg-gray-50">
                  <UIcon name="i-lucide-file" class="size-4 text-primary-500" />
                  <span>{{ product.auto_config.file_name || 'File tersimpan' }}</span>
                  <a href="#" class="text-primary-500 hover:underline ml-auto" @click.prevent="openSignedFile(product.auto_config.file_url, product.auto_config.file_name)">Unduh</a>
                </div>
                <div v-else class="p-2 border rounded-md bg-gray-50 text-sm text-gray-400">Tidak ada file</div>
              </div>

              <div class="sm:col-span-2">
                <label class="block text-sm font-medium text-gray-900 mb-1">Deskripsi Pesan Otomatis</label>
                <div class="w-full min-h-9 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 break-words whitespace-pre-wrap"><AppContactText :text="product.auto_config.description" /></div>
              </div>
            </template>

          </div>
        </div>

      </div>
    </UCard>
  </div>
  </ClientOnly>
</template>

<script lang="ts" setup>
import { useProductsApi } from '~/composables/api/product'
import { useSystemSettingApi } from '~/composables/api/system-setting'
import type { ProductResponse } from '~/types/product/ProductResponse'
import type { SystemSettingResponse } from '~/types/system-setting/SystemSettingResponse'

definePageMeta({
  layout: 'admin',
  label: 'Detail Produk',
  ssr: false,
})

const route = useRoute()
const { fetchProductByIdAdmin } = useProductsApi()

const deliveryTypeOptions = [
  {
    value: 'MANUAL',
    label: 'Manual',
    icon: 'i-lucide-package',
    description: 'Proses pengiriman dilakukan secara manual oleh seller. Cocok untuk produk fisik.',
  },
  {
    value: 'AUTO',
    label: 'Otomatis',
    icon: 'i-lucide-zap',
    description: 'Sistem otomatis mengirim info pesanan ke diskusi orderan saat pembayaran dikonfirmasi.',
  },
  {
    value: 'STOCKING',
    label: 'Stok Akun',
    icon: 'i-lucide-file-check',
    description: 'Akun dan/atau file dikirim otomatis ke pembeli. Seller perlu mengisi stok akun terlebih dahulu. Setiap item stok = 1 stok.',
  },
]

type BadgeColor = 'error' | 'primary' | 'secondary' | 'tertiary' | 'info' | 'success' | 'warning' | 'neutral'

const statusColor = (status: string): BadgeColor => {
  const map: Record<string, BadgeColor> = {
    REVIEW: 'info',
    ACTIVE: 'success',
    INACTIVE: 'warning',
    NONACTIVE: 'error',
    SUSPEND: 'neutral',
  }
  return map[status] ?? 'neutral'
}

const statusLabel = (status: string) => {
  const map: Record<string, string> = {
    REVIEW: 'Menunggu Review',
    ACTIVE: 'Aktif',
    INACTIVE: 'Ditangguhkan',
    NONACTIVE: 'Nonaktif',
    SUSPEND: 'Suspend',
    DELETED: 'Dihapus',
  }
  return map[status] ?? status
}

const {
  data: product,
  pending: productLoading,
  error: productError,
  refresh: refreshProduct,
} = await useAsyncData<ProductResponse | null>(
  `admin-view-product-${route.params.id}`,
  async () => {
    try {
      return await fetchProductByIdAdmin(route.params.id as string)
    } catch {
      return null
    }
  },
  { server: false }
)

// HTML deskripsi dari seller: jangan dirender mentah di panel admin (F-81)
const description = computed(() => highlightContactsInHtml(sanitizeProductDescription(product.value?.description)))

const contacts = computed(() => [
  ...findContacts(product.value?.name),
  ...description.value.contacts,
  ...findContacts(product.value?.distributor),
  ...findContacts(product.value?.auto_config?.title),
  ...findContacts(product.value?.auto_config?.description),
])

// File lampiran produk AUTO presigned (1 jam): dimuat ulang otomatis sebelum dibuka bila basi
const openSignedFile = provideSignedFileSource(refreshProduct, () => product.value?.auto_config)

// ===== TRX_FEE (biaya admin transaksi, untuk estimasi pendapatan diterima) =====
const { fetchPublicSystemSetting } = useSystemSettingApi()

const { data: publicSystemSettings } = await useAsyncData<SystemSettingResponse[]>(
  'public-system-settings-admin-product-view',
  async () => (await fetchPublicSystemSetting()) ?? [],
  { server: false }
)

const trxFeePercent = computed(() => trxFeePercentFor(publicSystemSettings.value, !!product.value?.verified_seller))

const adminFeeAmount = computed(() => Math.round((product.value?.sell_price || 0) * trxFeePercent.value / 100))
const estimatedIncome = computed(() => Math.max(0, (product.value?.sell_price || 0) - adminFeeAmount.value))
</script>
