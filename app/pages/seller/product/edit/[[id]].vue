<template>
  <UCard class="">
    <NuxtLink to="/seller/product">
      <div class="flex items-center gap-2 p-4 border rounded-2xl border-primary-500 hover:bg-primary-50 cursor-pointer w-1/2 md:w-1/5">
        <UIcon name="i-lucide-arrow-left" class="size-5 text-primary-500" />
        <span class="font-medium text-primary-500">Back to Products</span>
      </div>
    </NuxtLink>
    
    
  </UCard>

  <!-- Form -->
  <ClientOnly>
    <template #fallback>
      <div class="mt-6">
        <AppLoadingSkeleton />
      </div>
    </template>
  <div class="mt-6">

    <!-- Loading -->
    <div v-if="productLoading">
      <AppLoadingSkeleton/>
    </div>

    <!-- Product Not Found -->
    <UCard v-else-if="productError || !product">
      <div class="flex flex-col items-center justify-center py-16 gap-4 text-center">
        <UIcon name="i-lucide-package-x" class="size-16 text-gray-400" />
        <div class="text-xl font-semibold text-gray-700">Produk Tidak Ditemukan</div>
        <div class="text-sm text-gray-500">Produk yang Anda cari tidak ditemukan atau tidak dapat diakses.</div>
        <NuxtLink to="/seller/product">
          <UButton icon="i-lucide-arrow-left" variant="outline" color="primary">Kembali ke Daftar Produk</UButton>
        </NuxtLink>
      </div>
    </UCard>

    <UCard v-else>
      <template #header>
        <div class="text-lg font-semibold">Form Edit Product</div>
      </template>
      <UAlert
        v-if="product.status === 'ACTIVE'"
        class="mb-4"
        color="warning"
        variant="subtle"
        icon="i-heroicons-exclamation-triangle"
        title="Perubahan akan ditinjau admin"
        description="Setelah disimpan, produk kembali ke status Menunggu Review dan tidak tampil di katalog sampai disetujui admin."
      />
      <div class="">
        
        <div>
          <div class="font-medium">Unggah Jika Perlu Mengubah Foto Produk</div>
          <div>
            <ul class="list-disc list-inside mt-2 text-sm text-gray-600">
              <li class="mb-2">Foto utama produk (1 foto)</li>
              <li class="mb-2">Foto pendukung produk (maksimal 3 foto)</li>
              <li class="mb-2">Format: JPG, JPEG, PNG, WEBP</li>
              <li class="mb-2">Ukuran maksimal: 5MB per foto dan resolusi maksimal 1500x1500 piksel</li>
            </ul>
          </div>

          <div>
            <div class="font-medium p-4">Foto Utama <UBadge color="error">WAJIB</UBadge></div>
            <div class="flex gap-4 sm:flex-row flex-col">
              <img 
                v-if="product?.banner_url" 
                :src="getImageUrl(product?.banner_url)" :alt="product.name"
                class="w-64 min-h-48 rounded object-cover border"
              />
              <UFileUpload 
                label="Ubah Gambar Utama"
                description="JPG, PNG, atau WEBP (maks. 5MB)"
                class="w-64 min-h-48"
                v-model="productRequest.banner"
                @change="bannerValidation()"
               />
            <p v-if="errors.banner" class="mt-1 text-sm text-red-500">{{ errors.banner }}</p>
            </div>
          </div>

          <div class="font-medium p-4">Foto Tambahan (Opsional)</div>
          <div class="flex gap-4 sm:flex-row flex-col" v-if="product?.product_image_url[0]">

            <div v-if="product?.product_image_url[0]">
              <div class="text-sm p-1">Foto Tambahan 1</div>
              <img 
                v-if="product?.banner_url " 
                :src="getImageUrl(product?.product_image_url[0])" :alt="product.name"
                class="w-64 min-h-24 rounded object-cover border"
              />
            </div>
            <div v-if="product?.product_image_url[1]">
              <div class="text-sm p-1">Foto Tambahan 2</div>
              <img 
                v-if="product?.banner_url " 
                :src="getImageUrl(product?.product_image_url[1])" :alt="product.name"
                class="w-64 min-h-24 rounded object-cover border"
              />
            </div>
            <div v-if="product?.product_image_url[2]">
              <div class="text-sm p-1">Foto Tambahan 3</div>
              <img 
                v-if="product?.banner_url " 
                :src="getImageUrl(product?.product_image_url[2])" :alt="product.name"
                class="w-64 min-h-24 rounded object-cover border"
              />
            </div>
          </div>
          <div class="mt-4 flex flex-col sm:flex-row gap-4">
            <UFileUpload 
              label="Ubah Foto Tambahan 1"
              description="JPG, PNG, atau WEBP (maks. 5MB)"
              class="w-full sm:w-64 min-h-24"
              v-model="productRequest.product_image1" 
              @change="productImageValidation"
            />
            <UFileUpload 
              label="Ubah Foto Tambahan 2"
              description="JPG, PNG, atau WEBP (maks. 5MB)"
              class="w-full sm:w-64 min-h-24"
              v-model="productRequest.product_image2"
              @change="productImageValidation" 
            />
            <UFileUpload 
              label="Ubah Foto Tambahan 3"
              v-model="productRequest.product_image3"
              description="JPG, PNG, atau WEBP (maks. 5MB)"
              class="w-full sm:w-64 min-h-24"
              @change="productImageValidation" 
              />
          </div>
          
        </div>

        <USeparator class="py-4"/>

        <div>
          <div class="font-medium mb-4">Detail Produk</div>
          <UForm class="space-y-4 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2" :errors="errors">
            <div>
              <label for="product_name" class="block text-sm font-medium text-gray-900">Nama Produk <span class="text-red-500">*</span></label>
              <div class="mt-1">
                <UInput
                  name="product_name"
                  id="product_name"
                  class="block w-full text-base text-gray-900"
                  placeholder="Nama Produk"
                  label="Nama Produk"
                  label-for="product_name"
                  v-model="productRequest.name"
                  error="Terjadi Kesalahan"
                />
                <p class="mt-2 text-sm text-gray-500">Masukkan nama produk yang jelas dan deskriptif.</p>
                <p v-if="errors.name" class="mt-1 text-sm text-red-500">{{ errors.name }}</p>
              </div>
            </div>

            <div>
              <label for="slug" class="block text-sm font-medium text-gray-900">Slug <span class="text-red-500">*</span></label>
              <div class="mt-1">
                <UInput
                  v-model="productRequest.slug"
                  label="Slug"
                  id="slug"
                  name="slug"
                  class="block w-full text-base text-gray-900"
                  error="Terjadi Kesalahan"
                  disabled
                />             
                <p class="mt-2 text-sm text-gray-500">Otomatis dihasilkan dari nama produk.</p>
                <p v-if="errors.slug" class="mt-1 text-sm text-red-500">{{ errors.slug }}</p>
              </div>
            </div>

            <div>
              <label for="sell_price" class="block text-sm font-medium text-gray-900">Harga Jual <span class="text-red-500">*</span></label>
              <div class="mt-1">
                <UInputCurrency
                  v-model="productRequest.sell_price"
                  label="Harga Jual"
                  id="sell_price"
                  name="sell_price"
                  class="block w-full text-base text-gray-900"
                  @change="handleChange"
                />             
                <p class="mt-2 text-sm text-gray-500">Masukan Harga Jual</p>
                <p v-if="errors.sell_price" class="mt-1 text-sm text-red-500">{{ errors.sell_price }}</p>

                <div v-if="productRequest.sell_price > 0" class="mt-3 rounded-lg border border-primary-100 bg-primary-50 p-3 text-xs space-y-1">
                  <div class="flex justify-between text-gray-600">
                    <span>Harga Jual</span>
                    <span class="font-medium text-gray-800">Rp {{ productRequest.sell_price.toLocaleString('id-ID') }}</span>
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
            </div>

            <div class="sm:col-span-2">
              <label for="description" class="block text-sm font-medium text-gray-900">
                Description <span class="text-red-500">*</span>
              </label>
              <div class="mt-1">
                <ClientOnly>
                  <RichTextEditor v-model="productRequest.description" />
                  <template #fallback>
                    <UTextarea v-model="productRequest.description" />
                  </template>
                </ClientOnly>
                <p class="mt-2 text-sm text-gray-500">
                  Gunakan format yang jelas: list untuk fitur, heading untuk bagian, dll.
                </p>
                <p v-if="errors.description" class="mt-1 text-sm text-red-500">
                  {{ errors.description }}
                </p>
              </div>
            </div>

            <!-- Tipe Pengiriman -->
            <div class="sm:col-span-2">
              <label class="block text-sm font-medium text-gray-900 mb-3">
                Tipe Pengiriman Produk <span class="text-red-500">*</span>
              </label>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  v-for="opt in deliveryTypeOptions"
                  :key="opt.value"
                  @click="productRequest.delivery_type = opt.value"
                  class="relative flex flex-col gap-2 p-4 rounded-xl border-2 cursor-pointer transition-all"
                  :class="productRequest.delivery_type === opt.value
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 bg-white hover:border-primary-300'"
                >
                  <div class="flex items-center gap-2">
                    <UIcon :name="opt.icon" class="size-5" :class="productRequest.delivery_type === opt.value ? 'text-primary-500' : 'text-gray-400'" />
                    <span class="font-semibold text-sm" :class="productRequest.delivery_type === opt.value ? 'text-primary-700' : 'text-gray-700'">
                      {{ opt.label }}
                    </span>
                    <UBadge v-if="productRequest.delivery_type === opt.value" color="primary" size="xs" class="ml-auto">Dipilih</UBadge>
                  </div>
                  <p class="text-xs text-gray-500 leading-relaxed">{{ opt.description }}</p>
                </div>
              </div>
              <p v-if="errors.delivery_type" class="mt-1 text-sm text-red-500">{{ errors.delivery_type }}</p>
              <UAlert
                v-if="productRequest.delivery_type === 'STOCKING'"
                icon="i-lucide-info"
                color="info"
                variant="subtle"
                class="mt-3"
                title="Produk Stok Akun"
                description="Kelola stok di halaman manajemen stok produk berupa data akun (UID, username, password, dll.), file, atau keduanya. Setiap item stok menambah 1 stok produk dan akan dikirim otomatis ke pembeli saat pesanan masuk."
              />
              <UAlert
                v-if="productRequest.delivery_type === 'AUTO'"
                icon="i-lucide-info"
                color="success"
                variant="subtle"
                class="mt-3"
                title="Pengiriman Otomatis"
                description="Sistem akan otomatis mengirimkan informasi pesanan ke diskusi orderan begitu pembayaran dikonfirmasi."
              />
            </div>

            <!-- Konfigurasi AUTO -->
            <template v-if="productRequest.delivery_type === 'AUTO'">
              <div>
                <label for="auto_config_title" class="block text-sm font-medium text-gray-900">
                  Judul Pesan Otomatis <span class="text-red-500">*</span>
                </label>
                <div class="mt-1">
                  <UInput
                    id="auto_config_title"
                    name="auto_config_title"
                    class="block w-full text-base text-gray-900"
                    placeholder="Contoh: Terima kasih telah berbelanja!"
                    v-model="productRequest.auto_config_title"
                  />
                  <p class="mt-2 text-sm text-gray-500">Judul yang akan ditampilkan di diskusi orderan.</p>
                  <p v-if="errors.auto_config_title" class="mt-1 text-sm text-red-500">{{ errors.auto_config_title }}</p>
                </div>
              </div>

              <div>
                <label for="auto_config_file" class="block text-sm font-medium text-gray-900">
                  File Lampiran Otomatis
                </label>
                <div class="mt-1">
                  <div v-if="product?.auto_config?.file_url" class="mb-2 flex items-center gap-2 text-sm text-gray-600">
                    <UIcon name="i-lucide-file" class="size-4 text-primary-500" />
                    <span>File saat ini tersimpan</span>
                    <a href="#" class="text-primary-500 hover:underline" @click.prevent="openSignedFile(product.auto_config.file_url, product.auto_config.file_name)">Unduh</a>
                  </div>
                  <UFileUpload
                    id="auto_config_file"
                    label="Ganti File"
                    description="Kosongkan jika tidak ingin mengubah file"
                    class="w-full"
                    v-model="productRequest.auto_config_file"
                  />
                  <p class="mt-2 text-sm text-gray-500">File ini akan dikirim otomatis ke pembeli di diskusi orderan.</p>
                  <p v-if="errors.auto_config_file" class="mt-1 text-sm text-red-500">{{ errors.auto_config_file }}</p>
                </div>
              </div>

              <div class="sm:col-span-2">
                <label for="auto_config_description" class="block text-sm font-medium text-gray-900">
                  Deskripsi Pesan Otomatis <span class="text-red-500">*</span>
                </label>
                <div class="mt-1">
                  <UTextarea
                    id="auto_config_description"
                    name="auto_config_description"
                    class="block w-full text-base text-gray-900"
                    placeholder="Tulis pesan yang akan dikirim otomatis ke pembeli..."
                    :rows="4"
                    v-model="productRequest.auto_config_description"
                  />
                  <p class="mt-2 text-sm text-gray-500">Pesan ini akan dikirim bersama file ke diskusi orderan pembeli.</p>
                  <p v-if="errors.auto_config_description" class="mt-1 text-sm text-red-500">{{ errors.auto_config_description }}</p>
                </div>
              </div>
            </template>

            <div>
              <label for="stock" class="block text-sm font-medium text-gray-900">Stock <span class="text-red-500">*</span></label>
              <div class="mt-1">
                <UInputNumber
                  v-model="productRequest.stock"
                  orientation="vertical"
                  name="stock" id="stock"
                  class="block w-full text-base text-gray-900"
                  placeholder="Stock"
                  :min="0"
                  :disabled="stockDisabled"
                />
                <p v-if="productRequest.delivery_type === 'AUTO'" class="mt-2 text-sm text-orange-500">Stok otomatis diatur ke 0 untuk tipe Otomatis (tidak terpakai).</p>
                <p v-else-if="productRequest.delivery_type === 'STOCKING'" class="mt-2 text-sm text-primary-500">Stok diatur otomatis dari jumlah item stok akun yang ditambahkan (stok = 0).</p>
                <p v-else class="mt-2 text-sm text-gray-500">Wajib diisi. 0 = stok habis, lebih dari 0 = jumlah stok tersedia.</p>
                <p v-if="errors.stock" class="mt-1 text-sm text-red-500">{{ errors.stock }}</p>
              </div>
            </div>

            <div>
              <label for="min_qty" class="block text-sm font-medium text-gray-900">Minimal Pembelian <span class="text-red-500">*</span></label>
              <div class="mt-1">
                <UInputNumber
                  v-model="productRequest.min_qty"
                  orientation="vertical"
                  name="min_qty" id="min_qty"
                  class="block w-full text-base text-gray-900"
                  placeholder="Minimal Pembelian"
                  :min="1"
                />
                <p class="mt-2 text-sm text-gray-500">Jumlah minimal qty yang harus dibeli pembeli dalam satu kali transaksi.</p>
                <p v-if="errors.min_qty" class="mt-1 text-sm text-red-500">{{ errors.min_qty }}</p>
              </div>
            </div>

            <div>
              <label for="max_qty" class="block text-sm font-medium text-gray-900">Maksimal Pembelian</label>
              <div class="mt-1">
                <UInputNumber
                  v-model="productRequest.max_qty"
                  orientation="vertical"
                  name="max_qty" id="max_qty"
                  class="block w-full text-base text-gray-900"
                  placeholder="Maksimal Pembelian"
                  :min="1"
                />
                <p class="mt-2 text-sm text-gray-500">Jumlah maksimal qty yang boleh dibeli pembeli dalam satu kali transaksi. Kosongkan jika tidak ada batas.</p>
                <p v-if="errors.max_qty" class="mt-1 text-sm text-red-500">{{ errors.max_qty }}</p>
              </div>
            </div>

            <div>
              <label for="category_id" class="block text-sm font-medium text-gray-900">Category<span class="text-red-500">*</span></label>
              <div class="mt-1">
                <USelect
                  name="category_id"
                  id="category_id"
                  class="block w-full text-base text-gray-900"
                  placeholder="Category"
                  label="Category"
                  label-for="category_id"
                  v-model="productRequest.category_id"
                  :items="categoryItemsSelect"
                  @change="handleCategoryChange"
                />
                <p class="mt-2 text-sm text-gray-500">Masukkan nama produk yang jelas dan deskriptif.</p>
                <p v-if="errors.category_id" class="mt-1 text-sm text-red-500">{{ errors.category_id }}</p>
              </div>
            </div>

            <div v-if="productRequest.delivery_type === 'MANUAL'">
              <label for="delivery_days" class="block text-sm font-medium text-gray-900">Estimasi Pengiriman (Hari) <span class="text-red-500">*</span></label>
              <div class="mt-1">
                <UInputNumber
                  v-model="productRequest.delivery_days"
                  orientation="vertical"
                  name="delivery_days"
                  id="delivery_days"
                  class="block w-full text-base text-gray-900"
                  placeholder="Hari"
                  :min="1"
                />
                <p class="mt-2 text-sm text-gray-500">Estimasi jumlah hari pengiriman ke pembeli.</p>
                <p v-if="errors.delivery_days" class="mt-1 text-sm text-red-500">{{ errors.delivery_days }}</p>
              </div>
            </div>

            <div>
              <label for="guarantee_days" class="block text-sm font-medium text-gray-900">Masa Garansi (Hari)</label>
              <div class="mt-1">
                <UInputNumber
                  v-model="productRequest.guarantee_days"
                  orientation="vertical"
                  name="guarantee_days"
                  id="guarantee_days"
                  class="block w-full text-base text-gray-900"
                  placeholder="Hari"
                  :min="0"
                />
                <p class="mt-2 text-sm text-gray-500">Isi jika produk memiliki garansi. Kosongkan atau isi 0 jika tidak ada garansi.</p>
              </div>
            </div>

              <!-- Distributor -->
            <div>
              <label for="distributor" class="block text-sm font-medium text-gray-900">
                Distributor
              </label>
              <div class="mt-1">
                <UInput
                  name="distributor"
                  id="distributor"
                  class="block w-full text-base text-gray-900"
                  placeholder="Nama Distributor"
                  v-model="productRequest.distributor"
                />
                <p class="mt-2 text-sm text-gray-500">Masukkan nama distributor (Opsional).</p>
              </div>
            </div>

            <div class="mx-auto sm:col-span-2">
              <UButton :loading="loading" icon="uiw:edit" color="primary" variant="solid" size="xl" @click="handleSubmit" >Edit Product</UButton>
            </div>
            
          </UForm>
        </div>
          

      </div>
    </UCard>
  </div>
  </ClientOnly>
</template>

<script lang="ts" setup>
import RichTextEditor from '~/components/form/RichTextEditor.vue';
import { useProductsApi } from '~/composables/api/product';
import { useSystemSettingApi } from '~/composables/api/system-setting';
import { validateImage } from '~/helper/imageHelper';
import { ProductRequest } from '~/types/product/ProductRequest';
import type { ProductResponse } from '~/types/product/ProductResponse';
import type { SystemSettingResponse } from '~/types/system-setting/SystemSettingResponse';

/* Validasi images
    1. tidak boleh menggunakan gambar yang sama
    2. max 5MB/image
    3. resolusi maksimal 1500x1500px (helper/imageHelper.ts)
  */
const bannerValidation = async() =>{
  if (!productRequest.banner) return

  try {
    await validateImage(productRequest.banner)
  } catch (err: any) {
    productRequest.banner = null
    toast.add({ title: 'Gambar ditolak', description: String(err), color: 'error' })
  }
}

const productImageValidation  = async() =>{
  if(productRequest.product_image1 != null){
    try {
      await validateImage(productRequest.product_image1)
    } catch (err: any) {
      productRequest.product_image1 = null
      toast.add({ title: 'Gambar ditolak', description: String(err), color: 'error' })
    }
  }

  if(productRequest.product_image2 != null){
    try {
      await validateImage(productRequest.product_image2)
    } catch (err: any) {
      productRequest.product_image2 = null
      toast.add({ title: 'Gambar ditolak', description: String(err), color: 'error' })
    }
  }

  if(productRequest.product_image3 != null){
    try {
    await validateImage(productRequest.product_image3)
    } catch (err: any) {
      productRequest.product_image3 = null
      toast.add({ title: 'Gambar ditolak', description: String(err), color: 'error' })
    }
  }
}


definePageMeta({
  layout: "seller",
  label: "Edit Products",
  ssr: false,
  // middleware: ["auth", "seller-only"] // opsional kalau mau validasi role
})

const productRequest = reactive<ProductRequest>(new ProductRequest())
const selectedCategory = ref(0)

// ===== TRX_FEE (biaya admin transaksi, untuk estimasi pendapatan diterima) =====
const { fetchPublicSystemSetting } = useSystemSettingApi()

const { data: publicSystemSettings } = await useAsyncData<SystemSettingResponse[]>(
  'public-system-settings-seller-product-edit',
  async () => (await fetchPublicSystemSetting()) ?? [],
  { server: false }
)

// status verifikasi dimuat ulang dari BE (cookie merchant bisa basi setelah KTP disetujui)
const merchantStore = useMerchantStore()
useAsyncData('seller-product-edit-merchant', () => merchantStore.refreshMerchant().then(() => true).catch(() => false), { server: false })
const trxFeePercent = computed(() => trxFeePercentFor(publicSystemSettings.value, !!merchantStore.merchant?.verified_seller))

const adminFeeAmount = computed(() => Math.round((productRequest.sell_price || 0) * trxFeePercent.value / 100))
const estimatedIncome = computed(() => Math.max(0, (productRequest.sell_price || 0) - adminFeeAmount.value))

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

const stockDisabled = computed(() =>
  productRequest.delivery_type === 'AUTO' || productRequest.delivery_type === 'STOCKING'
)

const originalStock = ref<number | null>(null)
const originalDeliveryType = ref<string | null>(null)

watch(
  () => productRequest.delivery_type,
  (type) => {
    if (type === 'AUTO') {
      productRequest.stock = 0
    } else if (type === 'STOCKING') {
      productRequest.stock = originalDeliveryType.value === 'STOCKING'
        ? (originalStock.value ?? 0)
        : 0
    }
  }
)

// Ambil API function
const { updateProduct,fetchMyProductById } = useProductsApi()

//ambil route param
const route = useRoute() 

// Store for categories
const categoryStore  = useCategoryStore()
categoryStore.getCategoriesStore();
const { categoryItemsSelect } = storeToRefs(categoryStore)

const authStore  = useAuthStore()

// Pagination options
const perPageitems = ref([5, 10, 25, 50])
const perPageValue = ref(5)
const search = ref('')

const handleCategoryChange = () => {
  console.log(selectedCategory)
}

const handleChange = () => {
  console.log(productRequest)
}

const errors = reactive<Record<string, string>>({})
const validateProduct = (): boolean => {
  Object.keys(errors).forEach(key => delete errors[key])

  // name
  if (!productRequest.name.trim()) {
    errors.name = 'Nama produk tidak boleh kosong'
  } else if (productRequest.name.length > 255) {
    errors.name = 'Nama produk maksimal 255 karakter'
  }

  // slug
  if (!productRequest.slug.trim()) {
    errors.slug = 'Slug tidak boleh kosong'
  } else if (productRequest.slug.length > 255) {
    errors.slug = 'Slug maksimal 255 karakter'
  }

  // description
  if (!productRequest.description.trim()) {
    errors.description = 'Deskripsi produk wajib diisi'
  }

  // sell_price
  if (productRequest.sell_price === null || productRequest.sell_price === undefined) {
    errors.sell_price = 'Harga jual wajib diisi'
  } else if (Number(productRequest.sell_price) < 1000) {
    errors.sell_price = 'Harga jual minimal Rp 1.000'
  }

  // category_id
  if (!productRequest.category_id || productRequest.category_id <= 0) {
    errors.category_id = 'Kategori wajib dipilih'
  }

  // stock
  if (productRequest.stock === null || productRequest.stock === undefined) {
    errors.stock = 'Stok wajib diisi'
  } else if (productRequest.stock < 0) {
    errors.stock = 'Stok tidak boleh negatif'
  }

  // min_qty
  if (productRequest.min_qty === null || productRequest.min_qty === undefined) {
    errors.min_qty = 'Minimal pembelian wajib diisi'
  } else if (productRequest.min_qty < 1) {
    errors.min_qty = 'Minimal pembelian minimal 1'
  } else if (productRequest.delivery_type === 'MANUAL' && productRequest.stock != null && productRequest.min_qty > productRequest.stock) {
    errors.min_qty = 'Minimal pembelian tidak boleh melebihi stok'
  }

  // max_qty (opsional)
  if (productRequest.max_qty !== null && productRequest.max_qty !== undefined) {
    if (productRequest.max_qty < 1) {
      errors.max_qty = 'Maksimal pembelian minimal 1'
    } else if (productRequest.min_qty != null && productRequest.max_qty < productRequest.min_qty) {
      errors.max_qty = 'Maksimal pembelian tidak boleh kurang dari minimal pembelian'
    }
  }

  // delivery_days (hanya wajib untuk MANUAL)
  if (productRequest.delivery_type === 'MANUAL') {
    if (productRequest.delivery_days === null || productRequest.delivery_days === undefined) {
      errors.delivery_days = 'Estimasi pengiriman wajib diisi'
    } else if (productRequest.delivery_days < 1) {
      errors.delivery_days = 'Estimasi pengiriman minimal 1 hari'
    }
  }

  // banner
  // if (!productRequest.banner) {
  //   errors.banner = 'Banner produk wajib diisi'
  // }

  // delivery_type
  const validDeliveryTypes = ['MANUAL', 'AUTO', 'STOCKING']
  if (!validDeliveryTypes.includes(productRequest.delivery_type)) {
    errors.delivery_type = 'Tipe pengiriman wajib dipilih'
  }

  // auto config (wajib hanya jika AUTO)
  if (productRequest.delivery_type === 'AUTO') {
    if (!productRequest.auto_config_title.trim()) {
      errors.auto_config_title = 'Judul pesan otomatis wajib diisi'
    }
    if (!productRequest.auto_config_description.trim()) {
      errors.auto_config_description = 'Deskripsi pesan otomatis wajib diisi'
    }
    // file hanya wajib jika belum ada file sebelumnya
    if (!productRequest.auto_config_file && !product.value?.auto_config?.file_url) {
      errors.auto_config_file = 'File lampiran otomatis wajib diupload'
    }
  }

  return Object.keys(errors).length === 0
}


  // Reactive state
  const toast = useToast()
  const loading = ref<boolean>(false)
  const error = ref<string | null | any >(null)

  // fungsi Fetch data di server-side (Nuxt auto-handle hydration)
  const {
  data: product,
  pending: productLoading,
  error: productError
} = await useAsyncData<ProductResponse | null>(
  `get-product-${route.params.id}`,
  async () => {
    try {
      const res = await fetchMyProductById(route.params.id as string)

      // isi form
      productRequest.id = res.id
      productRequest.name = res.name
      productRequest.slug = res.slug
      productRequest.description = res.description
      productRequest.base_price = res.base_price
      productRequest.sell_price = res.sell_price
      productRequest.delivery_days = res.delivery_days
      productRequest.guarantee_days = res.guarantee_days ?? null
      productRequest.distributor = res.distributor
      productRequest.category_id = res.category_id
      productRequest.delivery_type = res.delivery_type ?? 'MANUAL'
      productRequest.min_qty = res.min_qty ?? 1
      productRequest.max_qty = res.max_qty ?? null
      productRequest.auto_config_title = res.auto_config?.title ?? ''
      productRequest.auto_config_description = res.auto_config?.description ?? ''
      // Set stock setelah nextTick agar tidak tertimpa watcher delivery_type
      await nextTick()
      productRequest.stock = res.stock
      originalStock.value = res.stock
      originalDeliveryType.value = res.delivery_type ?? 'MANUAL'

      return res
    } catch {
      return null
    }
  },
  { server: false }
)

// File lampiran produk AUTO presigned (1 jam). Refresh hanya memperbarui auto_config
// supaya isian form yang sedang diedit tidak tertimpa.
const openSignedFile = provideSignedFileSource(async () => {
  const res = await fetchMyProductById(route.params.id as string)
  if (product.value) product.value = { ...product.value, auto_config: res.auto_config }
}, () => product.value?.auto_config)

  const handleSubmit = async () =>{
    console.log(productRequest);

    //validasi
    productImageValidation()
    bannerValidation()

    if (!validateProduct()) {
      return
    }

    // ✅ Submit ke backend (nanti pakai FormData) versi create merchant 
    try { 
      loading.value = true
      const wasActive = product.value?.status === 'ACTIVE'
      await updateProduct(productRequest)
      
      toast.add({
        title: "Produk berhasil diperbarui ✅",
        description: wasActive ? "Produk akan tampil lagi di katalog setelah perubahan disetujui admin." : "Anda akan diarahkan ke daftar produk.",
        color: "success"
      })

      navigateTo("/seller/product")
      
    } catch (err: any) {
      toast.add({
        title: "Gagal menyimpan produk ❌",
        description: err.message || "Terjadi kesalahan",
        color: "error"
      })
    } finally {
      loading.value = false
    }


  }


  //Auto isi input slug
  watch(
    () => productRequest.name,
    (newName) => {
      if (!newName) {
        productRequest.slug = ''
        return
      }

      productRequest.slug = slugify(newName)
    }
  )


</script>

<style>

</style>