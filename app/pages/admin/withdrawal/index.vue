<template>
  <div class="space-y-6">

    <ClientOnly>
      <template #fallback>
        <div class="space-y-4">
          <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div v-for="i in 5" :key="i" class="bg-white border border-gray-200 rounded-xl p-4">
              <USkeleton class="h-3 w-24 rounded mb-2" />
              <USkeleton class="h-7 w-20 rounded" />
            </div>
          </div>
          <UCard class="shadow-sm"><AppLoadingSkeleton /></UCard>
        </div>
      </template>

    <!-- Stats -->
    <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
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
        <USelect
          v-model="filterStatus"
          :items="statusOptions"
          placeholder="Semua Status"
          value-key="value"
          class="w-full sm:w-52"
          @update:model-value="handleFilter"
        />
        <USelect v-model="perPageValue" :items="perPageItems" class="w-24" />
        <UButton icon="mdi:refresh" color="neutral" variant="outline" :loading="pending" aria-label="Refresh" @click="refresh()">
          <span class="hidden sm:inline">Refresh</span>
        </UButton>
        <UBadge v-if="userFilter" color="neutral" variant="subtle" class="cursor-pointer self-center" @click="clearUserFilter">Filter seller #{{ userFilter }} ✕</UBadge>
      </div>
    </UCard>

    <!-- Table -->
    <UCard class="shadow-sm">
      <template #header>
        <div class="flex items-center justify-between">
          <p class="font-semibold text-gray-800">
            Semua Permintaan Penarikan
            <span v-if="withdrawals?.total_elements" class="text-xs text-gray-400 font-normal ml-2">
              ({{ withdrawals.total_elements }} total)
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

      <div v-else-if="!withdrawals?.content?.length" class="py-10 text-center text-gray-400 text-sm">
        <UIcon name="mdi:cash-remove" class="text-4xl text-gray-300 mb-3" />
        <p>Tidak ada data penarikan.</p>
      </div>

      <div v-else>
        <!-- Mulai Transfer massal: hanya withdrawal Menunggu di halaman ini (maks 100 = ukuran halaman terbesar) -->
        <div v-if="pagePendingItems.length" class="flex flex-wrap items-center gap-3 pb-3 mb-1 border-b border-gray-100">
          <UCheckbox
            :model-value="pageSelectState"
            :disabled="starting"
            label="Pilih semua yang menunggu di halaman ini"
            @update:model-value="togglePageSelection"
          />
          <template v-if="selected.size">
            <span class="text-sm font-medium text-gray-800">{{ selected.size }} dipilih</span>
            <UButton size="xs" color="neutral" variant="ghost" :disabled="starting" @click="selected = new Set()">Batal pilih</UButton>
            <UButton
              size="xs"
              color="primary"
              icon="mdi:bank-transfer-out"
              class="ml-auto"
              :loading="starting"
              @click="handleStart([...selected])"
            >
              Mulai Transfer ({{ selected.size }})
            </UButton>
          </template>
        </div>

      <div class="divide-y divide-gray-100">
        <div
          v-for="item in withdrawals.content"
          :key="item.id"
          class="py-4 px-2 hover:bg-gray-50 rounded-xl transition-colors"
        >
          <div class="flex flex-col sm:flex-row gap-4">

            <!-- Icon + Info Seller -->
            <div class="flex gap-3 flex-1 min-w-0">
              <UCheckbox
                v-if="item.status === 'PENDING'"
                class="flex-none mt-2.5"
                :model-value="selected.has(item.id)"
                :disabled="starting"
                :aria-label="`Pilih penarikan ${item.id}`"
                @update:model-value="(v) => toggleItem(item.id, v === true)"
              />
              <div
                class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                :class="{
                  'bg-amber-50': item.status === 'PENDING',
                  'bg-navy-50': item.status === 'PROCESSING',
                  'bg-green-50': item.status === 'COMPLETED',
                  'bg-red-50': item.status === 'REJECTED',
                  'bg-gray-100': item.status === 'CANCELLED',
                }"
              >
                <UIcon
                  :name="item.status === 'COMPLETED' ? 'mdi:check-circle' : item.status === 'REJECTED' ? 'mdi:close-circle' : item.status === 'CANCELLED' ? 'mdi:cancel' : item.status === 'PROCESSING' ? 'mdi:bank-transfer-out' : 'mdi:clock-outline'"
                  class="text-xl"
                  :class="{
                    'text-amber-500': item.status === 'PENDING',
                    'text-navy-500': item.status === 'PROCESSING',
                    'text-green-500': item.status === 'COMPLETED',
                    'text-red-500': item.status === 'REJECTED',
                    'text-gray-400': item.status === 'CANCELLED',
                  }"
                />
              </div>

              <div class="flex-1 min-w-0">
                <!-- Seller -->
                <p class="text-sm font-semibold text-gray-800">{{ item.user.full_name ?? item.user.username }}</p>
                <p class="text-xs text-gray-400">{{ item.user.email }}</p>
                <!-- Bank -->
                <p class="text-xs text-gray-600 mt-1">{{ item.bank_name }} — {{ item.account_number }}</p>
                <p class="text-xs text-gray-400">a.n. {{ item.account_holder_name }}</p>
                <NameCheckBadge :status="item.name_check_status" size="xs" class="mt-1" />
                <!-- Tanggal -->
                <p class="text-xs text-gray-400 mt-1">{{ dayjs(item.created_at).format('DD MMM YYYY, HH:mm') }}</p>
                <!-- Catatan seller -->
                <p v-if="item.notes" class="text-xs text-gray-400 italic mt-0.5">Catatan: {{ item.notes }}</p>
              </div>
            </div>

            <!-- Jumlah + Status + Aksi -->
            <div class="flex flex-col gap-2 sm:items-end sm:flex-shrink-0">
              <p class="text-lg font-bold text-gray-800">{{ formatRp(item.amount) }}</p>
              <UBadge
                :color="item.status === 'COMPLETED' ? 'success' : item.status === 'REJECTED' ? 'error' : item.status === 'CANCELLED' ? 'neutral' : item.status === 'PROCESSING' ? 'info' : 'warning'"
                variant="soft"
                size="sm"
              >
                {{ statusLabel(item.status) }}
              </UBadge>

              <!-- Rincian jika COMPLETED -->
              <div v-if="item.status === 'COMPLETED'" class="text-xs text-right text-gray-400 space-y-0.5">
                <p>Biaya admin: {{ formatRp(item.admin_fee) }}</p>
                <p class="text-green-600 font-medium">Diterima: {{ formatRp(item.amount_received) }}</p>
                <p v-if="item.processed_by">Oleh: {{ item.processed_by }}</p>
                <p v-if="item.admin_notes" class="max-w-[200px] break-words">Ref: {{ item.admin_notes }}</p>
              </div>

              <!-- Estimasi biaya jika belum selesai -->
              <div v-else-if="item.status === 'PENDING' || item.status === 'PROCESSING'" class="text-xs text-right text-gray-400 space-y-0.5">
                <p>Biaya admin: {{ formatRp(item.admin_fee) }}</p>
                <p class="text-green-600 font-medium">Akan diterima: {{ formatRp(item.amount_received) }}</p>
                <p v-if="item.status === 'PROCESSING' && item.processed_by">Ditransfer oleh: {{ item.processed_by }}</p>
              </div>

              <!-- Alasan jika REJECTED -->
              <div v-if="item.status === 'REJECTED' && item.admin_notes" class="text-xs text-right text-red-500 max-w-[200px]">
                <p>{{ item.admin_notes }}</p>
                <p v-if="item.processed_by" class="text-gray-400">Oleh: {{ item.processed_by }}</p>
              </div>

              <!-- Action buttons -->
              <div class="flex gap-2 mt-1 flex-wrap justify-end">
                <!-- Mulai Transfer dulu (seller tidak bisa batal lagi), baru transfer, lalu Tandai Selesai -->
                <UButton
                  v-if="item.status === 'PENDING'"
                  size="xs"
                  color="primary"
                  variant="soft"
                  icon="mdi:bank-transfer-out"
                  :loading="starting && startingIds.includes(item.id)"
                  :disabled="starting"
                  @click="handleStart([item.id])"
                >
                  Mulai Transfer
                </UButton>
                <UButton
                  v-if="item.status === 'PROCESSING'"
                  size="xs"
                  color="success"
                  variant="soft"
                  icon="mdi:bank-transfer"
                  @click="openApprove(item)"
                >
                  Tandai Selesai
                </UButton>
                <template v-if="item.status === 'PENDING' || item.status === 'PROCESSING'">
                  <UButton
                    size="xs"
                    color="error"
                    variant="soft"
                    icon="mdi:close-circle"
                    @click="openReject(item)"
                  >
                    Tolak
                  </UButton>
                </template>
                <UButton
                  size="xs"
                  color="neutral"
                  variant="outline"
                  icon="mdi:eye"
                  :to="`/admin/withdrawal/${item.id}`"
                >
                  Detail
                </UButton>
              </div>
            </div>

          </div>
        </div>
      </div>
      </div>

      <!-- Pagination -->
      <div
        v-if="withdrawals && withdrawals.total_pages > 1 && !pending"
        class="flex justify-center items-center pt-4"
      >
        <UPagination
          :page="page + 1"
          :total="withdrawals.total_elements"
          :items-per-page="perPageValue"
          :sibling-count="1"
          show-edges
          @update:page="onPageChange"
        />
      </div>
    </UCard>
    </ClientOnly>

    <!-- Modal Tandai Selesai -->
    <UModal v-model:open="isApproveOpen" title="Konfirmasi Transfer Selesai">
      <template #body>
        <div class="space-y-4 p-1">
          <UAlert
            v-if="actionError"
            :description="actionError"
            color="error"
            icon="material-symbols:error-outline"
          />

          <!-- Instruksi -->
          <UAlert
            title="Pastikan transfer sudah dilakukan"
            description="Tandai selesai hanya setelah Anda benar-benar mentransfer dana ke rekening seller di bawah ini."
            color="warning"
            icon="mdi:information-outline"
          />

          <div v-if="selectedItem" class="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-1">
            <p class="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">Transfer ke</p>
            <p class="text-sm font-semibold text-gray-800">{{ selectedItem.user.full_name ?? selectedItem.user.username }}</p>
            <p class="text-sm text-gray-700">{{ selectedItem.bank_name }} — {{ selectedItem.account_number }}</p>
            <p class="text-xs text-gray-500">a.n. {{ selectedItem.account_holder_name }}</p>
            <p class="text-lg font-bold text-gray-800 mt-2">{{ formatRp(selectedItem.amount) }}</p>
          </div>

          <div class="flex justify-between items-center text-sm px-1">
            <span class="text-gray-400">Biaya Admin (ditetapkan saat pengajuan)</span>
            <span class="font-semibold text-gray-700">{{ formatRp(selectedItem.admin_fee) }}</span>
          </div>

          <div v-if="selectedItem" class="rounded-lg bg-green-50 border border-green-200 px-4 py-3 flex justify-between items-center">
            <span class="text-sm text-gray-600">Jumlah diterima seller</span>
            <span class="text-base font-bold text-green-700">{{ formatRp(selectedItem.amount_received) }}</span>
          </div>

          <UFormField label="Referensi Transfer" required help="No. referensi atau berita transfer dari bank, untuk penelusuran bila seller menanyakan dana.">
            <UInput
              v-model="transferRef"
              placeholder="Contoh: BCA 20261125 123456"
              :maxlength="255"
              class="w-full"
            />
          </UFormField>

          <div class="flex justify-end gap-2 pt-1">
            <UButton color="neutral" variant="outline" @click="isApproveOpen = false">Batal</UButton>
            <UButton color="success" icon="mdi:bank-transfer" :loading="actionLoading" @click="handleApprove">
              Tandai Transfer Selesai
            </UButton>
          </div>
        </div>
      </template>
    </UModal>

    <!-- Modal Tolak -->
    <UModal v-model:open="isRejectOpen" title="Tolak Penarikan">
      <template #body>
        <div class="space-y-4 p-1">
          <UAlert
            v-if="actionError"
            :description="actionError"
            color="error"
            icon="material-symbols:error-outline"
          />

          <UAlert
            v-if="selectedItem?.status === 'PROCESSING'"
            title="Penarikan ini sedang ditransfer"
            description="Tolak hanya bila transfer gagal atau belum dilakukan. Dana kembali ke saldo seller, jadi jangan tolak bila transfer sudah berhasil."
            color="warning"
            icon="mdi:alert-outline"
          />

          <div v-if="selectedItem" class="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-2">
            <div>
              <p class="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Seller</p>
              <p class="text-sm font-semibold text-gray-800">{{ selectedItem.user.full_name ?? selectedItem.user.username }}</p>
              <p class="text-xs text-gray-500">{{ selectedItem.user.email }}</p>
            </div>
            <USeparator />
            <div>
              <p class="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Rekening Tujuan</p>
              <p class="text-sm text-gray-700">{{ selectedItem.bank_name }} — {{ selectedItem.account_number }}</p>
              <p class="text-xs text-gray-500">a.n. {{ selectedItem.account_holder_name }}</p>
            </div>
            <USeparator />
            <div class="space-y-1">
              <div class="flex justify-between text-sm">
                <span class="text-gray-400">Jumlah Penarikan</span>
                <span class="font-semibold text-gray-800">{{ formatRp(selectedItem.amount) }}</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="text-gray-400">Biaya Admin</span>
                <span class="text-gray-600">{{ formatRp(selectedItem.admin_fee) }}</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="text-gray-400">Diterima Seller</span>
                <span class="text-gray-600">{{ formatRp(selectedItem.amount_received) }}</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="text-gray-400">Tanggal Pengajuan</span>
                <span class="text-gray-600">{{ dayjs(selectedItem.created_at).format('DD MMM YYYY, HH:mm') }}</span>
              </div>
            </div>
            <template v-if="selectedItem.notes">
              <USeparator />
              <p class="text-xs text-gray-400 italic">Catatan seller: {{ selectedItem.notes }}</p>
            </template>
          </div>

          <UFormField label="Alasan Penolakan" required>
            <UTextarea
              v-model="rejectReason"
              placeholder="Masukkan alasan penolakan..."
              :rows="3"
              class="w-full"
            />
          </UFormField>

          <div class="flex justify-end gap-2 pt-1">
            <UButton color="neutral" variant="outline" @click="isRejectOpen = false">Batal</UButton>
            <UButton color="error" icon="mdi:close-circle" :loading="actionLoading" @click="handleReject">
              Tolak Penarikan
            </UButton>
          </div>
        </div>
      </template>
    </UModal>

  </div>
</template>

<script lang="ts" setup>
import dayjs from 'dayjs'
import NameCheckBadge from '~/components/bank-account/NameCheckBadge.vue'
import { useAdminWithdrawalApi } from '~/composables/api/admin-withdrawal'
import type { AdminWithdrawalResponse } from '~/types/balance/AdminWithdrawalResponse'
import type { PageResponse } from '~/types/PageResponse'

definePageMeta({ layout: 'admin', label: 'Manajemen Penarikan Dana' })

const toast = useToast()
const { fetchAllWithdrawals, fetchWithdrawalSummary, processWithdrawals, approveWithdrawal, rejectWithdrawal } = useAdminWithdrawalApi()
const { confirm, close } = useConfirm()

// ===== FILTER =====
const page = ref(0)
const perPageValue = ref(20)
const perPageItems = [10, 20, 50, 100]
const filterStatus = ref('ALL')

const statusOptions = [
  { label: 'Semua Status', value: 'ALL' },
  { label: 'Menunggu', value: 'PENDING' },
  { label: 'Sedang Ditransfer', value: 'PROCESSING' },
  { label: 'Selesai', value: 'COMPLETED' },
  { label: 'Ditolak', value: 'REJECTED' },
  { label: 'Dibatalkan', value: 'CANCELLED' },
]

// ?status=PENDING (mis. dari badge sidebar) -> pilih filter yang sudah ada
const route = useRoute()
const statusFromQuery = (q: unknown) => {
  const v = Array.isArray(q) ? q[0] : q
  return typeof v === 'string' && statusOptions.some(o => o.value === v) ? v : ''
}
filterStatus.value = statusFromQuery(route.query.status) || 'ALL'
// ?user_id= dari detail seller (EP06-08): withdrawal satu seller
const router = useRouter()
const userFilter = computed(() => {
  const v = Number(route.query.user_id)
  return Number.isInteger(v) && v > 0 ? v : undefined
})
function clearUserFilter() {
  router.replace({ query: { ...route.query, user_id: undefined } })
}
watch(() => route.query.status, (q) => {
  const v = statusFromQuery(q)
  if (v && v !== filterStatus.value) {
    page.value = 0
    filterStatus.value = v
  }
})

// ===== FETCH =====
const {
  data: withdrawals,
  pending,
  error,
  refresh,
} = await useAsyncData<PageResponse<AdminWithdrawalResponse>>(
  'admin-withdrawals',
  () => fetchAllWithdrawals(page.value, perPageValue.value, filterStatus.value, userFilter.value),
  { watch: [page, perPageValue, filterStatus, userFilter], server: false }
)

// ===== STATS =====
// Dari seluruh data (GET /admin/withdrawal/summary), bukan dari baris halaman aktif (F-23)
const { data: summary, refresh: refreshSummary } = await useAsyncData(
  'admin-withdrawal-summary',
  () => fetchWithdrawalSummary(),
  { server: false }
)

const statsCards = computed(() => {
  const s = summary.value
  const count = (n: number | undefined) => (s ? String(n ?? 0) : '-')
  return [
    { label: 'Menunggu', value: count(s?.pending_count), icon: 'mdi:clock-outline', bgColor: 'bg-amber-50', iconColor: 'text-amber-500' },
    { label: 'Sedang Ditransfer', value: count(s?.processing_count), icon: 'mdi:bank-transfer-out', bgColor: 'bg-navy-50', iconColor: 'text-navy-500' },
    { label: 'Selesai', value: count(s?.completed_count), icon: 'mdi:check-circle', bgColor: 'bg-green-50', iconColor: 'text-green-500' },
    { label: 'Ditolak', value: count(s?.rejected_count), icon: 'mdi:close-circle', bgColor: 'bg-red-50', iconColor: 'text-red-500' },
    { label: 'Total Dicairkan', value: s ? formatRp(s.total_disbursed) : '-', icon: 'mdi:cash-multiple', bgColor: 'bg-primary-50', iconColor: 'text-primary-500' },
  ]
})

// ===== HELPERS =====
function formatRp(val: number) {
  return 'Rp ' + val.toLocaleString('id-ID')
}

function statusLabel(status: string) {
  const map: Record<string, string> = {
    PENDING: 'Menunggu',
    PROCESSING: 'Sedang Ditransfer',
    COMPLETED: 'Selesai',
    REJECTED: 'Ditolak',
    CANCELLED: 'Dibatalkan',
  }
  return map[status] ?? status
}

function onPageChange(newPage: number) {
  page.value = newPage - 1
}

function handleFilter() {
  page.value = 0
}

// ===== MULAI TRANSFER (massal) =====
const selected = ref(new Set<string>())
const starting = ref(false)
const startingIds = ref<string[]>([])
const pagePendingItems = computed(() => withdrawals.value?.content.filter(i => i.status === 'PENDING') ?? [])

const pageSelectState = computed<boolean | 'indeterminate'>(() => {
  const count = pagePendingItems.value.filter(i => selected.value.has(i.id)).length
  if (!count) return false
  return count === pagePendingItems.value.length ? true : 'indeterminate'
})

function toggleItem(id: string, checked: boolean) {
  const next = new Set(selected.value)
  if (checked) next.add(id)
  else next.delete(id)
  selected.value = next
}

function togglePageSelection() {
  const selectAll = pageSelectState.value !== true
  selected.value = new Set(selectAll ? pagePendingItems.value.map(i => i.id) : [])
}

// Pilihan hanya berlaku untuk baris yang sedang tampil; ganti halaman/filter/refresh = mulai lagi
watch(withdrawals, () => { selected.value = new Set() })

async function handleStart(ids: string[]) {
  if (!ids.length || starting.value) return
  const ok = await confirm({
    title: ids.length === 1 ? 'Mulai transfer penarikan ini?' : `Mulai transfer ${ids.length} penarikan?`,
    message: 'Seller tidak bisa membatalkan lagi. Transfer dananya setelah ini, lalu Tandai Selesai satu per satu dengan referensi transfer.',
    confirmText: 'Ya, Mulai Transfer',
    confirmColor: 'primary',
  })
  if (!ok) return
  try {
    starting.value = true
    startingIds.value = ids
    const res = await processWithdrawals(ids)
    if (res.processed.length) {
      toast.add({
        title: `${res.processed.length} penarikan siap ditransfer`,
        description: 'Transfer dananya, lalu klik Tandai Selesai.',
        color: 'success',
        icon: 'mdi:bank-transfer-out',
      })
    }
    // Sudah dibatalkan seller, diproses admin lain, atau toko ditangguhkan: dilewati, bukan gagal semua
    if (res.skipped.length) {
      toast.add({
        title: `${res.skipped.length} penarikan dilewati`,
        description: res.skipped.map(s => `${s.id}: ${s.message}`).join('; '),
        color: 'warning',
        icon: 'mdi:alert-outline',
      })
    }
  } catch (err) {
    toast.add({ title: 'Gagal memulai transfer', description: apiErrorMessage(err, 'Coba lagi.'), color: 'error' })
  } finally {
    starting.value = false
    startingIds.value = []
    close()
    await Promise.all([refresh(), refreshSummary()])
  }
}

// ===== ACTION STATE =====
const isApproveOpen = ref(false)
const isRejectOpen = ref(false)
const selectedItem = ref<AdminWithdrawalResponse | null>(null)
const rejectReason = ref('')
const transferRef = ref('')
const actionLoading = ref(false)
const actionError = ref<string | null>(null)

function openApprove(item: AdminWithdrawalResponse) {
  selectedItem.value = item
  transferRef.value = ''
  actionError.value = null
  isApproveOpen.value = true
}

function openReject(item: AdminWithdrawalResponse) {
  selectedItem.value = item
  rejectReason.value = ''
  actionError.value = null
  isRejectOpen.value = true
}

// ===== APPROVE =====
async function handleApprove() {
  if (!selectedItem.value) return
  if (!transferRef.value.trim()) {
    actionError.value = 'Referensi transfer harus diisi.'
    return
  }

  try {
    actionLoading.value = true
    actionError.value = null
    await approveWithdrawal(selectedItem.value.id, transferRef.value.trim())
    toast.add({
      title: 'Transfer Ditandai Selesai',
      description: `Seller menerima ${formatRp(selectedItem.value.amount_received)}.`,
      color: 'success',
      icon: 'mdi:bank-transfer',
    })
    isApproveOpen.value = false
    await Promise.all([refresh(), refreshSummary()])
  } catch (err: any) {
    actionError.value = err.statusMessage || 'Gagal menyetujui penarikan.'
  } finally {
    actionLoading.value = false
  }
}

// ===== REJECT =====
async function handleReject() {
  if (!selectedItem.value) return
  if (!rejectReason.value.trim()) {
    actionError.value = 'Alasan penolakan harus diisi.'
    return
  }

  try {
    actionLoading.value = true
    actionError.value = null
    await rejectWithdrawal(selectedItem.value.id, rejectReason.value.trim())
    toast.add({
      title: 'Penarikan Ditolak',
      description: 'Permintaan penarikan telah ditolak.',
      color: 'warning',
      icon: 'mdi:close-circle',
    })
    isRejectOpen.value = false
    await Promise.all([refresh(), refreshSummary()])
  } catch (err: any) {
    actionError.value = err.statusMessage || 'Gagal menolak penarikan.'
  } finally {
    actionLoading.value = false
  }
}
</script>
