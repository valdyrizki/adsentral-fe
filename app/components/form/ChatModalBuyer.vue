<template>
  <UModal v-model:open="open" title="Kirim pesan ke penjual">
    <template #body>
      <div class="p-2 space-y-3">
        <div v-if="product">
          <div class="flex flex-col gap-2 border-1 border-gray-300 p-4 rounded-2xl bg-primary-100">
            <p class="text-sm"> Produk Terkait : </p>
            <div class="flex gap-4">
              <NuxtImg :src="getImageUrl(product.banner_url)" width="50" height="50" />
              <div class="flex flex-col">
                <p class="text-sm">{{ product.name }}</p>
                <p class="text-sm text-error">Rp {{ product.sell_price.toLocaleString('id-ID') }}</p>
              </div>
            </div>
          </div>
          
          <USeparator class="mt-4"/>
        </div>

        <div v-if="transaction">
          <div class="flex flex-col gap-2 border-1 border-gray-300 p-4 rounded-2xl bg-primary-100">
            <p class="text-sm"> Transaksi Terkait : </p>
            <div class="flex gap-4">
              <NuxtImg :src="getImageUrl(transaction.product.banner_url)" width="50" height="50" />
                <div class="flex flex-col">
                  <p class="text-sm"><UBadge>#{{ transaction.id }}</UBadge></p>
                  <p class="text-sm">{{ transaction.product.name }}</p>
                  <p class="text-sm text-error">{{transaction.qty}} x {{transaction.price.toLocaleString('id-ID')}} = Rp {{ transaction.total_price.toLocaleString('id-ID') }}</p>
              </div>
            </div>
          </div>
          
          <USeparator class="mt-4"/>
        </div>
        

        <div class="flex flex-col gap-2">
          <label class="text-sm font-medium">
            Pesan <span class="text-red-500">*</span>
          </label>

          <UTextarea
            v-model="message"
            placeholder="Tulis pesanmu untuk penjual disini..."
            :rows="4"
          />

          <p v-if="localError || error" class="text-sm text-red-500 mt-1">
            {{ localError || error }}
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <UButton
            size="xs"
            variant="outline"
            @click="message = 'Siap kirim?'"
          >
            Siap kirim? 
          </UButton>
          <UButton
            size="xs"
            variant="outline"
            @click="message = 'Masih ada?'"
          >
            Masih ada? 
          </UButton>
          <UButton
            size="xs"
            variant="outline"
            @click="message = 'Berapa lama prosesnya?'"
          >
            Berapa lama prosesnya? 
          </UButton>
        </div>

        <div class="flex justify-end gap-2">
          <UButton
            size="sm"
            variant="ghost"
            icon="mdi:close"
            @click="close"
          >
            Batal
          </UButton>

          <UButton
            size="sm"
            color="primary"
            icon="mdi:send"
            :loading="isSubmitting"
            :disabled="!message.trim() || message.trim().length < 5"
            @click="submit"
          >
            Kirim Pesan
          </UButton>
        </div>

      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { useChatApi } from '~/composables/api/chat';
import type { ProductResponse } from '~/types/product/ProductResponse';
import type { TransactionResponse } from '~/types/TransactionResponse';

  const props = defineProps<{
    modelValue: boolean
    product? : ProductResponse
    loading?: boolean
    error?: string | null
    buyerId?: number
    merchantId?: number
    transaction?: TransactionResponse
  }>()

  // Ambil API function
  const { fetchSendChat } = useChatApi()

  const authStore = useAuthStore()
  const route = useRoute()

  // Emit untuk update modelValue
  const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void
  }>()

  const toast = useToast()

  // Reactive open & close state yang terhubung dengan modelValue
  const open = computed({
    get: () => props.modelValue,
    set: (val: boolean) => emit('update:modelValue', val)
  })

  const close = () => {
    emit('update:modelValue', false)
  }

  //reactive state
  const message = ref('')
  const localError = ref<string | null>(null)
  const isSubmitting = ref<boolean>(false)

  // Reset saat modal dibuka
  watch(() => props.modelValue, (val) => {
    if (val) {
      message.value = ''
      localError.value = null
    }
  })

  // 🔥 VALIDATION
  const isValid = computed(() => {
    return message.value.trim().length >= 5
  })

  // Watcher untuk validasi pesan
  watch(message, () => {
    if (message.value.trim().length === 0) {
      localError.value = 'Pesan wajib diisi'
    } else {
      localError.value = null
    }
  })

  //submit handler
  const submit = async() => {
    if (!isValid.value) {
      localError.value = 'Pesan wajib diisi'
      return
    }

    if (!authStore.accessToken) {
      emit('update:modelValue', false)
      toast.add({
        title: 'Perlu Login',
        description: 'Silakan login terlebih dahulu untuk mengirim pesan ke penjual',
        color: 'error',
        icon: 'material-symbols:error-outline'
      })
      navigateTo({ path: '/login', query: { redirect: route.fullPath } })
      return
    }

    try {
      isSubmitting.value = true
      const formData = new FormData()
      if(props.product?.id) formData.append("productId", props.product?.id.toString() || '')
      formData.append("senderType", "BUYER")
      formData.append("message", message.value)
      if(props.merchantId) formData.append("merchantId", props.merchantId.toString())
      if(props.transaction?.id) formData.append("transactionId", props.transaction?.id.toString() || '')

      const sent = await fetchSendChat(formData)
      toast.add({
        title: "Berhasil",
        description: "Pesan terkirim",
        color: "success",
        icon: "material-symbols:check-circle-outline"
      })
      message.value = '' // reset textarea
      // buka percakapannya langsung, bukan daftar chat kosong
      navigateTo(sent?.conversation_id ? { path: '/chat', query: { conversation: String(sent.conversation_id) } } : '/chat')
      emit('update:modelValue', false)
    } catch (err:any) {
      const authErrorCodes = ['TOKEN_MISSING', 'TOKEN_EXPIRED', 'TOKEN_INVALID_SIGNATURE', 'TOKEN_MALFORMED']
      const errorCode = err.statusMessage || err.message

      if (authErrorCodes.includes(errorCode)) {
        emit('update:modelValue', false)
        toast.add({
          title: 'Sesi Login Berakhir',
          description: 'Silakan login kembali untuk mengirim pesan',
          color: 'error',
          icon: 'material-symbols:error-outline'
        })
        navigateTo({ path: '/login', query: { redirect: route.fullPath } })
        return
      }

      toast.add({
        title: 'Gagal Mengirim Pesan',
        description: errorCode || 'Terjadi kesalahan saat mengirim pesan',
        color: "error",
        icon: "i-heroicons-x-circle-solid"
      })
    } finally {
      isSubmitting.value = false
    }
  }

  


</script>
