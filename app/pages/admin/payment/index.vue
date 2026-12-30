<template>
  <div class="space-y-6">

    <ClientOnly>
      <template #fallback>
        <div class="space-y-4">
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div v-for="i in 4" :key="i" class="bg-white border border-gray-200 rounded-xl p-4">
              <USkeleton class="h-3 w-24 rounded mb-2" />
              <USkeleton class="h-7 w-20 rounded" />
            </div>
          </div>
          <UCard class="shadow-sm"><AppLoadingSkeleton /></UCard>
        </div>
      </template>

    <!-- Header Stats -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <UCard v-for="stat in statsCards" :key="stat.label" class="shadow-sm">
        <div class="flex items-start justify-between">
          <div>
            <p class="text-xs text-gray-400 mb-1">{{ stat.label }}</p>
            <p class="text-xl font-bold text-gray-800">{{ stat.value }}</p>
          </div>
          <div :class="`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${stat.bgColor}`">
            <UIcon :name="stat.icon" :class="`text-xl ${stat.iconColor}`" />
          </div>
        </div>
      </UCard>
    </div>

    <!-- Filters -->
    <UCard class="shadow-sm">
      <div class="flex flex-wrap gap-3 items-center">
        <UInput
          v-model="search"
          placeholder="Cari ID pembayaran..."
          icon="i-heroicons-magnifying-glass"
          class="w-full sm:w-auto sm:flex-1"
          clearable
          @keyup.enter="handleSearch"
        />
        <USelect
          v-model="filterStatus"
          :items="statusOptions"
          placeholder="Semua Status"
          value-key="value"
          class="w-full sm:w-52"
          @update:model-value="handleFilter"
        />
        <USelect v-model="perPageValue" :items="perPageItems" class="w-24" />
        <UButton icon="mdi:refresh" color="neutral" variant="outline" :loading="pending" aria-label="Refresh" @click="reload()">
          <span class="hidden sm:inline">Refresh</span>
        </UButton>
      </div>
    </UCard>

    <!-- Table -->
    <UCard class="shadow-sm">
      <template #header>
        <div class="flex items-center justify-between">
          <p class="font-semibold text-gray-800">
            Semua Pembayaran
            <span v-if="payments?.total_elements" class="text-xs text-gray-400 font-normal ml-2">
              ({{ payments.total_elements }} total)
            </span>
          </p>
        </div>
      </template>

      <AppLoadingSkeleton v-if="pending" />

      <UAlert
        v-else-if="error"
        title="Terjadi Kesalahan"
        :description="error.message || 'Gagal memuat data'"
        icon="mdi:alert-circle:error"
        color="error"
      />

      <div v-else-if="!payments?.content?.length" class="py-10 text-center text-gray-400 text-sm">
        <UIcon name="i-heroicons-inbox" class="text-4xl text-gray-300 mb-3" />
        <p>Tidak ada data pembayaran.</p>
      </div>

      <div v-else class="divide-y divide-gray-100">
        <div
          v-for="payment in payments.content"
          :key="payment.id"
          class="flex flex-col sm:flex-row gap-4 py-4 px-2 hover:bg-gray-50 rounded-xl transition-colors w-full"
        >
          <!-- Group Icon + ID + Method + Time -->
          <NuxtLink :to="`/admin/payment/${payment.id}`" class="flex gap-4">
            <!-- Icon -->
            <div
              :class="`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${payment.payment_type === 'DEPOSIT' ? 'bg-green-100' : 'bg-primary/10'}`"
            >
              <UIcon
                :name="payment.payment_type === 'DEPOSIT' ? 'i-heroicons-arrow-down-circle' : 'i-heroicons-shopping-bag'"
                :class="`text-lg ${payment.payment_type === 'DEPOSIT' ? 'text-green-600' : 'text-primary'}`"
              />
            </div>

            <!-- Payment ID & Method -->
            <div class="flex flex-col gap-1">
              <p class="text-sm font-semibold text-gray-800 font-mono">#{{ payment.id }}</p>
              <div class="flex gap-1">
                <UBadge
                  :color="payment.payment_type === 'DEPOSIT' ? 'success' : 'primary'"
                  variant="subtle"
                  size="xs"
                >
                  {{ payment.payment_type === 'DEPOSIT' ? 'Deposit' : 'Transaksi' }}
                </UBadge>
                <UBadge v-if="payment.payment_method" color="info" variant="soft" size="xs">
                  {{ payment.payment_method.name }}
                </UBadge>
              </div>
              
                <p class="text-xs text-gray-400">
                  {{ dayjs(payment.created_at).format('DD MMM YYYY, HH:mm') }}
                </p>
            </div>

            <!-- User -->
            <div class="flex flex-col">
              <p class="text-xs text-gray-500">
                <UIcon name="i-heroicons-user" class="text-xs" /> {{ payment.user?.full_name ?? payment.user?.username ?? '-' }}
              </p>
              <p class="text-xs text-gray-400 truncate">{{ payment.user?.email ?? '' }}</p>
              <div class="mt-2 flex flex-col gap-0.5">
                <p class="text-xs text-gray-400">Nominal: Rp {{ payment.amount.toLocaleString('id-ID') }}</p>
                <p class="text-sm font-bold text-gray-800">
                  Total: Rp {{ (payment.total_amount ?? payment.amount).toLocaleString('id-ID') }}
                </p>
                <p v-if="payment.unique_code" class="text-xs font-mono text-amber-600">
                  Kode Unik: +{{ payment.unique_code }}
                </p>
                <p class="text-xs text-gray-500">
                  Batas Bayar: {{ getPaymentDeadline(payment, now).label ?? '-' }}
                  <span
                    v-if="getPaymentDeadline(payment, now).remaining"
                    class="tabular-nums"
                    :class="getPaymentDeadline(payment, now).overdue ? 'text-red-600 font-medium' : 'text-amber-600'"
                  >
                    ({{ getPaymentDeadline(payment, now).remaining }})
                  </span>
                </p>
              </div>
            </div>
          </NuxtLink>

          <!-- Status -->
          <div class="flex flex-col gap-2 sm:ml-auto">
            <PaymentStatusBadge :status="payment.status" class="w-auto text-xs" />
                <!-- Actions -->
            <div class="flex items-center gap-2 flex-shrink-0">
              <!-- Bukti bayar -->
              <!-- <UTooltip text="Lihat Bukti Pembayaran">
                <UButton
                  v-if="payment.payment_proof_url"
                  :to="getImageUrl(payment.payment_proof_url)"
                  target="_blank"
                  size="xs"
                  variant="soft"
                  color="info"
                  icon="i-heroicons-photo"
                />
                <UButton
                  v-else
                  size="xs"
                  variant="ghost"
                  color="neutral"
                  icon="i-heroicons-photo"
                  disabled
                />
              </UTooltip> -->

              <!-- Konfirmasi -->
              <UTooltip text="Konfirmasi Pembayaran">
                <UButton
                  v-if="canConfirm(payment)"
                  size="xs"
                  color="success"
                  variant="soft"
                  icon="i-heroicons-check-circle"
                  label="Konfirmasi"
                  :loading="processingId === payment.id"
                  :disabled="!!processingId"
                  @click="handleConfirm(payment.id)"
                  />
              </UTooltip>

              <!-- Tolak -->
              <UTooltip text="Tolak Pembayaran">
                <UButton
                  v-if="canConfirm(payment)"
                  size="xs"
                  color="error"
                  variant="soft"
                  icon="i-heroicons-x-circle"
                  label="Tolak"
                  :disabled="!!processingId"
                  @click="handleReject(payment)"
                />
              </UTooltip>

              <!-- Detail -->
              <UTooltip v-if="payment.payment_type === 'TRANSACTION'" text="Detail Transaksi">
                <UButton
                  :to="`/admin/payment/${payment.id}`"
                  size="xs"
                  variant="ghost"
                  color="neutral"
                  label="Detail Pembayaran"
                  icon="i-heroicons-eye"
                />
              </UTooltip>
            </div>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div
        v-if="payments && payments.total_pages > 1 && !pending"
        class="flex justify-center items-center pt-4"
      >
        <UPagination
          :page="page + 1"
          :total="payments.total_elements"
          :items-per-page="perPageValue"
          :sibling-count="1"
          show-edges
          @update:page="onPageChange"
        />
      </div>
    </UCard>
    </ClientOnly>
  </div>
</template>

<script lang="ts" setup>
  import dayjs from 'dayjs'
  import PaymentStatusBadge from '~/components/app/PaymentStatusBadge.vue'
  import { usePaymentApi } from '~/composables/api/payment'
  import type { PageResponse } from '~/types/PageResponse'
  import type { PaymentResponse } from '~/types/payment/PaymentResponse'
import type { StringIdRequest } from '~/types/StringIdRequest'

  definePageMeta({ layout: 'admin', label: 'Manajemen Pembayaran' })

    const toast = useToast()
  const alertsStore = useAlertsStore()
  const { fetchAllPayments, fetchConfirmPayment, fetchCancelPayment } = usePaymentApi()

  // Tick tiap detik untuk countdown batas bayar
  const now = usePaymentNow()

  // ===== FILTER STATE =====
  const page = ref(0)
  const perPageValue = ref(20)
  const perPageItems = [10, 20, 50, 100]
  const search = ref('')
  const keyword = ref('')
  const filterStatus = ref('ALL')

  const statusOptions = [
    { label: 'Semua Status', value: 'ALL' },
    { label: 'Menunggu Bayar', value: 'UNPAID' },
    { label: 'Dibayar', value: 'PAID' },
    { label: 'Dibatalkan', value: 'CANCELLED' },
    // tidak ada opsi REJECTED: status payment hanya UNPAID/PAID/EXPIRED/CANCELLED; "Tolak" admin = CANCELLED (EP04-14, F-06)
  ]

  let searchTimeout: ReturnType<typeof setTimeout> | null = null

  // ===== FETCH =====
  const {
    data: payments,
    pending,
    error,
    refresh,
  } = await useAsyncData<PageResponse<PaymentResponse>>(
    'admin-payments',
    () => fetchAllPayments(page.value, perPageValue.value, keyword.value, filterStatus.value === 'ALL' ? '' : filterStatus.value),
    { watch: [page, perPageValue, keyword, filterStatus], server: false }
  )

  // ===== STATS =====
  // Jumlah dari seluruh data (total_elements per status), bukan dari baris halaman aktif
  const { data: counts, refresh: refreshCounts } = await useAsyncData(
    'admin-payment-counts',
    async () => {
      const [all, unpaid, paid] = await Promise.all(
        ['', 'UNPAID', 'PAID'].map(async status => (await fetchAllPayments(0, 1, '', status)).total_elements)
      )
      return { all, unpaid, paid }
    },
    { server: false }
  )

  const reload = () => Promise.all([refresh(), refreshCounts()])

  const statsCards = computed(() => {
    const count = (n: number | undefined) => n?.toLocaleString('id-ID') ?? '-'
    const pageAmount = (payments.value?.content ?? []).filter(p => p.status === 'PAID').reduce((s, p) => s + p.amount, 0)

    return [
      { label: 'Total Payment', value: count(counts.value?.all), icon: 'i-heroicons-credit-card', bgColor: 'bg-primary-50', iconColor: 'text-primary-500' },
      { label: 'Menunggu Bayar', value: count(counts.value?.unpaid), icon: 'i-heroicons-clock', bgColor: 'bg-yellow-50', iconColor: 'text-yellow-500' },
      { label: 'Lunas', value: count(counts.value?.paid), icon: 'i-heroicons-check-circle', bgColor: 'bg-green-50', iconColor: 'text-green-500' },
      { label: 'Nominal Lunas (halaman ini)', value: 'Rp ' + pageAmount.toLocaleString('id-ID'), icon: 'i-heroicons-banknotes', bgColor: 'bg-purple-50', iconColor: 'text-purple-500' },
    ]
  })

  // ===== HELPERS =====
  function canConfirm(payment: PaymentResponse) {
    return payment.status === 'UNPAID' && (payment.payment_type === 'DEPOSIT' || payment.payment_method?.id === 'MANUAL_BANK')
  }

  function onPageChange(newPage: number) {
    page.value = newPage - 1
  }

  function handleFilter() {
    page.value = 0
    refresh()
  }

  watch(search, (val) => {
    if (searchTimeout) clearTimeout(searchTimeout)
    searchTimeout = setTimeout(() => {
      keyword.value = val
      page.value = 0
      refresh()
    }, 500)
  })

  function handleSearch() {
    if (searchTimeout) clearTimeout(searchTimeout)
    keyword.value = search.value
    page.value = 0
    refresh()
  }

  // ===== CONFIRM =====
  const { confirm, close } = useConfirm()
  const processingId = ref<string | null>(null) // cegah klik ganda selama request berjalan

  async function handleConfirm(paymentId: string) {
    
    const yes = await confirm({
      title: 'Konfirmasi Pembayaran?',
      message: 'Pembayaran yang dikonfirmasi tidak bisa dibatalkan. Yakin?',
      confirmText: 'Ya, Konfirmasi',
      cancelText: 'Tidak',
      confirmColor: 'success',
    })
    
    if (!yes) return

    processingId.value = paymentId
    try {
      await fetchConfirmPayment(paymentId)
      toast.add({ title: 'Pembayaran dikonfirmasi', color: 'success', icon: 'i-heroicons-check-circle' })
      alertsStore.refresh()
      await reload()
    } catch (err: any) {
      toast.add({ title: 'Gagal konfirmasi', description: err.statusMessage || err.message, color: 'error' })
      if (isStaleActionError(err)) await reload()
    } finally {
      processingId.value = null
      close()
    }
  }

  // ===== REJECT =====

  async function handleReject(payment: PaymentResponse) {
    const isDeposit = payment.payment_type === 'DEPOSIT'

    const yes = await confirm({
      title: isDeposit ? 'Batalkan Deposit?' : 'Tolak Pembayaran?',
      message: isDeposit
        ? 'Deposit yang dibatalkan tidak bisa dikembalikan. Yakin?'
        : 'Pembayaran yang ditolak tidak bisa dikembalikan. Yakin?',
      confirmText: isDeposit ? 'Ya, Batalkan' : 'Ya, Tolak',
      cancelText: 'Tidak',
      confirmColor: 'error',
    })

    if (!yes) return

    processingId.value = payment.id
    try {
      await fetchCancelPayment(payment.id)
      toast.add({ title: isDeposit ? 'Pembayaran dibatalkan' : 'Pembayaran ditolak', color: 'success', icon: 'i-heroicons-check-circle' })
      alertsStore.refresh()
      await reload()
    } catch (err: any) {
      toast.add({ title: isDeposit ? 'Gagal membatalkan' : 'Gagal menolak', description: err.statusMessage || err.message, color: 'error' })
      if (isStaleActionError(err)) await reload()
    } finally {
      processingId.value = null
      close()
    }
  }
</script>
