<template>
  <div class="space-y-6">

    <!-- Modal buka kunci login -->
    <UModal
      v-if="showUnlock"
      v-model:open="showUnlock"
      title="Buka Kunci Login"
      :description="unlockTarget ? `${unlockTarget.email} terkunci s/d ${formatDate(unlockTarget.locked_until)}` : ''"
    >
      <template #body>
        <div class="space-y-3">
          <p class="text-sm text-gray-600">
            Pastikan pemilik akun sudah diverifikasi (email/nomor terdaftar cocok). Alasan dicatat di audit.
          </p>
          <UFormField label="Alasan" required :error="formError || undefined">
            <UTextarea
              v-model="notes"
              :rows="3"
              :maxlength="500"
              placeholder="Mis. pemilik terverifikasi via WA, salah ketik password"
              class="w-full"
            />
          </UFormField>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton color="neutral" variant="outline" :disabled="saving" @click="showUnlock = false">Batal</UButton>
          <UButton color="primary" icon="mdi:lock-open-variant" :loading="saving" @click="handleUnlock">
            Buka Kunci
          </UButton>
        </div>
      </template>
    </UModal>

    <!-- Detail pengguna: mutasi saldo, ringkasan seller, rekening (EP06-08) -->
    <AppUserDetailModal v-model:open="detailOpen" :user="detailUser" />

    <!-- Modal aktifkan kembali akun nonaktif (EP06-06) -->
    <FormAdminReasonModal
      v-model:open="activateOpen"
      title="Aktifkan Akun"
      :description="activateTarget ? `${activateTarget.email} dinonaktifkan pemiliknya sendiri. Pastikan kepemilikan akun sudah dicek; pemilik perlu login ulang.` : ''"
      confirm-text="Aktifkan Akun"
      confirm-color="primary"
      placeholder="Contoh: pemilik terverifikasi via WA minta akun dibuka"
      :loading="activating"
      @submit="handleActivate"
    />

    <!-- Modal kode reset password (super admin, EP03-07) -->
    <UModal
      v-if="showResetCode"
      v-model:open="showResetCode"
      title="Kode Reset Password"
      :description="resetTarget?.email ?? ''"
    >
      <template #body>
        <div v-if="resetCode" class="space-y-3">
          <p class="text-sm text-gray-600">Sampaikan kode ini hanya ke pemilik akun yang sudah diverifikasi.</p>
          <div class="flex items-center justify-center gap-3 py-2">
            <span data-testid="reset-code" class="font-mono text-3xl font-bold tracking-widest">{{ resetCode.code }}</span>
            <UButton icon="mdi:content-copy" color="neutral" variant="ghost" aria-label="Salin kode" @click="copyResetCode" />
          </div>
          <p class="text-xs text-gray-500">
            Berlaku s/d {{ formatDate(resetCode.expires_at) }} · sisa {{ resetCode.remaining_attempts }} percobaan
          </p>
        </div>
        <div v-else class="space-y-3">
          <p class="text-sm text-gray-600">
            Pastikan pemilik akun sudah diverifikasi (email terdaftar + transaksi terakhir) dan sudah mengisi form lupa password.
            Alasan dicatat di audit.
          </p>
          <UAlert v-if="noActiveCode" color="warning" icon="mdi:information" :description="noActiveCode" />
          <UFormField label="Alasan" required :error="resetFormError || undefined">
            <UTextarea
              v-model="resetNotes"
              :rows="3"
              :maxlength="500"
              placeholder="Mis. pemilik terverifikasi via WA, transaksi terakhir cocok"
              class="w-full"
            />
          </UFormField>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton color="neutral" variant="outline" :disabled="loadingCode" @click="showResetCode = false">Tutup</UButton>
          <UButton v-if="!resetCode" color="primary" icon="mdi:key" :loading="loadingCode" @click="handleViewResetCode">
            Lihat Kode
          </UButton>
        </div>
      </template>
    </UModal>

    <!-- Modal pencairan refund tunai (super admin, EP04-16, SOP S2b) -->
    <UModal
      v-if="showPayout"
      v-model:open="showPayout"
      title="Cairkan Refund ke Rekening"
      :description="payoutTarget?.email ?? ''"
    >
      <template #body>
        <div v-if="payoutDuplicate" class="space-y-2">
          <UAlert color="warning" icon="mdi:information" title="Pencairan sudah tercatat" :description="payoutDuplicate" />
        </div>
        <div v-else-if="payoutResult" class="space-y-2">
          <UAlert color="success" icon="mdi:check-circle" :description="`Saldo belanja dipotong ${formatRupiah(payoutDone)}. Lanjutkan transfer manual.`" />
          <p class="text-sm text-gray-600">Sisa saldo belanja: <span class="font-semibold">{{ formatRupiah(payoutResult.deposit_balance) }}</span></p>
        </div>
        <div v-else class="space-y-3">
          <p class="text-sm text-gray-600">
            Hanya untuk dana <b>refund</b> yang belum dibelanjakan (cek riwayat saldo pembeli), rekening atas nama pembeli.
            Saldo belanja dipotong sekarang; transfer dilakukan manual setelahnya. Catatan dicatat di riwayat saldo dan audit.
          </p>
          <UFormField label="Nominal" required>
            <UInputCurrency v-model="payoutAmount" placeholder="Rp 0" />
          </UFormField>
          <UFormField label="Catatan" required :error="payoutFormError || undefined">
            <UTextarea
              v-model="payoutNotes"
              :rows="3"
              :maxlength="500"
              placeholder="Mis. refund TX... ke BCA 123... a.n. ..."
              class="w-full"
            />
          </UFormField>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton color="neutral" variant="outline" :disabled="payingOut" @click="showPayout = false">Tutup</UButton>
          <UButton
            v-if="!payoutResult && !payoutDuplicate"
            color="primary"
            icon="mdi:bank-transfer-out"
            :loading="payingOut"
            :disabled="payingOut"
            @click="handlePayout"
          >
            Potong Saldo
          </UButton>
        </div>
      </template>
    </UModal>

    <!-- Modal buat akun admin/CS (super admin): password sementara tampil sekali -->
    <UModal
      v-if="showCreateAdmin"
      v-model:open="showCreateAdmin"
      title="Tambah Admin"
      description="Akun baru langsung berperan ADMIN (CS). Satu akun per orang, jangan dipakai bergantian."
    >
      <template #body>
        <div v-if="createdAdmin" class="space-y-3">
          <UAlert
            color="warning"
            icon="mdi:alert"
            title="Simpan password ini sekarang"
            description="Password tidak ditampilkan lagi. Serahkan langsung ke CS, lalu minta CS menggantinya di halaman profil setelah login."
          />
          <p class="text-sm text-gray-600">{{ createdAdmin.email }} · @{{ createdAdmin.username }}</p>
          <div class="flex items-center gap-2 rounded-lg border border-gray-300 bg-white p-3">
            <code data-testid="temporary-password" class="flex-1 font-mono text-lg break-all">{{ createdAdmin.temporary_password }}</code>
            <AppCopyButton :value="createdAdmin.temporary_password" label="Salin password" show-label />
          </div>
        </div>
        <div v-else class="space-y-3">
          <UFormField label="Username" required>
            <UInput v-model="adminForm.username" :maxlength="20" placeholder="Mis. cs_rina" class="w-full" />
          </UFormField>
          <UFormField label="Email" required>
            <UInput v-model="adminForm.email" type="email" :maxlength="50" placeholder="email kerja CS" class="w-full" />
          </UFormField>
          <UFormField label="Nama Lengkap">
            <UInput v-model="adminForm.full_name" :maxlength="50" class="w-full" />
          </UFormField>
          <UFormField label="Nomor HP">
            <UInput v-model="adminForm.phone_number" :maxlength="20" class="w-full" />
          </UFormField>
          <UFormField label="Alasan" required :error="adminFormError || undefined">
            <UTextarea
              v-model="adminForm.reason"
              :rows="2"
              :maxlength="500"
              placeholder="Mis. CS baru untuk shift pagi"
              class="w-full"
            />
          </UFormField>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton color="neutral" variant="outline" :disabled="creatingAdmin" @click="showCreateAdmin = false">Tutup</UButton>
          <UButton v-if="!createdAdmin" color="primary" icon="mdi:account-plus" :loading="creatingAdmin" @click="handleCreateAdmin">
            Buat Akun
          </UButton>
        </div>
      </template>
    </UModal>

    <!-- Filter -->
    <UCard class="shadow-sm">
      <div class="flex flex-wrap gap-3 items-center">
        <UInput
          v-model="search"
          placeholder="Cari email, username, atau nama..."
          icon="mdi:magnify"
          class="w-full sm:w-auto sm:flex-1 sm:min-w-48"
          clearable
        />
        <USelect v-model="perPageValue" :items="perPageItems" class="w-24" @update:model-value="page = 0" />
        <UButton icon="mdi:refresh" color="neutral" variant="outline" :loading="pending" aria-label="Refresh" @click="refresh()">
          <span class="hidden sm:inline">Refresh</span>
        </UButton>
        <UButton v-if="authStore.isSuperAdmin" icon="mdi:account-plus" color="primary" class="ml-auto" aria-label="Tambah Admin" @click="openCreateAdmin">
          <span class="sm:hidden">Tambah</span><span class="hidden sm:inline">Tambah Admin</span>
        </UButton>
      </div>
    </UCard>

    <ClientOnly>
      <template #fallback>
        <USkeleton class="h-64 w-full" />
      </template>
      <UCard class="shadow-sm">
        <AppLoadingSkeleton v-if="pending" />

        <UAlert
          v-else-if="error"
          color="error"
          icon="mdi:alert-circle"
          title="Terjadi Kesalahan"
          :description="error.message || 'Gagal memuat data'"
        />

        <div v-else-if="!users.length" class="py-10 text-center text-gray-400 text-sm">
          <UIcon name="i-lucide-users" class="text-4xl text-gray-300 mb-3" />
          <p>Tidak ada user.</p>
        </div>

        <div v-else class="divide-y divide-gray-100">
          <div
            v-for="user in users"
            :key="user.id"
            class="flex flex-col sm:flex-row sm:items-center gap-3 py-4 px-2"
          >
            <div class="flex flex-col gap-1 min-w-0 flex-1">
              <p class="text-sm font-semibold text-gray-800 truncate">{{ user.full_name ?? user.username }}</p>
              <p class="text-xs text-gray-400 truncate">{{ user.email }} · @{{ user.username }}</p>
              <div class="flex flex-wrap gap-1 mt-0.5">
                <UBadge color="neutral" variant="subtle" size="xs">{{ user.role }}</UBadge>
                <UBadge :color="statusColor(user.status)" variant="subtle" size="xs">{{ accountLabel(user) }}</UBadge>
                <UBadge v-if="isLocked(user)" color="error" variant="subtle" size="xs" icon="mdi:lock">
                  Login terkunci s/d {{ formatDate(user.locked_until) }}
                </UBadge>
              </div>
            </div>
            <div class="sm:ml-auto flex-shrink-0 flex gap-2">
              <UButton
                v-if="authStore.isSuperAdmin"
                size="sm"
                color="neutral"
                variant="outline"
                icon="mdi:key"
                @click="openResetCode(user)"
              >
                Kode Reset
              </UButton>
              <UButton
                v-if="authStore.isSuperAdmin"
                size="sm"
                color="neutral"
                variant="outline"
                icon="mdi:bank-transfer-out"
                @click="openPayout(user)"
              >
                Cairkan Refund
              </UButton>
              <UButton size="sm" color="neutral" variant="outline" icon="mdi:card-account-details-outline" @click="detailUser = user">
                Detail
              </UButton>
              <UButton
                v-if="canActivate(user)"
                size="sm"
                color="success"
                variant="outline"
                icon="mdi:account-check"
                @click="activateTarget = user"
              >
                Aktifkan
              </UButton>
              <UButton
                v-if="canUnlock(user)"
                size="sm"
                color="primary"
                variant="outline"
                icon="mdi:lock-open-variant"
                @click="openUnlock(user)"
              >
                Buka Kunci
              </UButton>
            </div>
          </div>
        </div>

        <div v-if="data && data.total_pages > 1" class="flex justify-center pt-4">
          <UPagination
            :page="page + 1"
            :total="data.total_elements"
            :items-per-page="perPageValue"
            :sibling-count="1"
            show-edges
            @update:page="(p) => { page = p - 1 }"
          />
        </div>
      </UCard>
    </ClientOnly>
  </div>
</template>

<script lang="ts" setup>
import dayjs from 'dayjs'
import { useAdminUserApi } from '~/composables/api/admin-user'
import type { AdminUserResponse } from '~/types/user/AdminUserResponse'
import type { ResetCodeResponse } from '~/types/user/ResetCodeResponse'
import type { CreateAdminResponse } from '~/types/user/CreateAdminResponse'
import type { BalanceResponse } from '~/types/balance/BalanceResponse'
import type { PageResponse } from '~/types/PageResponse'

definePageMeta({ layout: 'admin', label: 'Pengguna' })

const toast = useToast()
const authStore = useAuthStore()
const { fetchUsers, unlockLogin, viewResetCode, payoutRefund, activateAccount, createAdmin } = useAdminUserApi()

// ===== FILTER & PAGINATION =====
const page = ref(0)
const perPageValue = ref(20)
const perPageItems = [10, 20, 50, 100]
const search = ref('')
const debouncedSearch = ref('')
let searchTimer: ReturnType<typeof setTimeout> | null = null

watch(search, (val) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    debouncedSearch.value = val
    page.value = 0
  }, 400)
})

// ===== FETCH =====
const { data, pending, error, refresh } = useAsyncData<PageResponse<AdminUserResponse>>(
  'admin-users',
  () => fetchUsers({ page: page.value, size: perPageValue.value, keyword: debouncedSearch.value || undefined }),
  { watch: [page, perPageValue, debouncedSearch], server: false },
)

const users = computed(() => data.value?.content ?? [])

// ===== HELPERS =====
const isLocked = (u: AdminUserResponse) => !!u.locked_until && dayjs(u.locked_until).isAfter(dayjs())
// Kunci akun ADMIN/SUPER_ADMIN hanya bisa dibuka super admin (BE menjawab 403 untuk admin biasa)
const canUnlock = (u: AdminUserResponse) =>
  isLocked(u) && (authStore.isSuperAdmin || (u.role !== 'ADMIN' && u.role !== 'SUPER_ADMIN'))
// Akun admin/super admin hanya bisa diaktifkan super admin (BE 403 untuk admin biasa), sama dengan buka kunci
// Akun yang sudah dihapus permanen (EP03-05) tidak bisa diaktifkan lagi (BE 409 ACCOUNT_ANONYMIZED)
const canActivate = (u: AdminUserResponse) =>
  u.account_status === 'DEACTIVATED' && !u.anonymized_at
  && (authStore.isSuperAdmin || (u.role !== 'ADMIN' && u.role !== 'SUPER_ADMIN'))
// Minta hapus: dihapus permanen 30 hari sesudahnya (EP03-05); mengaktifkan kembali = membatalkan hapus akun
const accountLabel = (u: AdminUserResponse) =>
  u.anonymized_at ? 'Dihapus permanen'
  : u.deletion_requested_at ? `Minta hapus (dihapus ${dayjs(u.deletion_requested_at).add(30, 'day').format('DD MMM YYYY')})`
  : u.account_status === 'DEACTIVATED' ? 'Nonaktif (oleh pemilik)' : u.status
const formatDate = (v: string | null | undefined) => (v ? dayjs(v).format('DD MMM YYYY, HH:mm') : '-')
const statusColor = (s: AdminUserResponse['status']) =>
  s === 'ACTIVE' ? 'success' : s === 'SUSPEND' ? 'error' : 'warning'

// ===== BUKA KUNCI LOGIN =====
const showUnlock = ref(false)
const unlockTarget = ref<AdminUserResponse | null>(null)
const notes = ref('')
const formError = ref('')
const saving = ref(false)

function openUnlock(user: AdminUserResponse) {
  unlockTarget.value = user
  notes.value = ''
  formError.value = ''
  showUnlock.value = true
}

async function handleUnlock() {
  if (!unlockTarget.value || saving.value) return
  const reason = notes.value.trim()
  if (reason.length < 5) {
    formError.value = 'Alasan minimal 5 karakter'
    return
  }
  saving.value = true
  formError.value = ''
  try {
    await unlockLogin(unlockTarget.value.id, reason)
    toast.add({ title: 'Kunci login dibuka', color: 'success', icon: 'mdi:check-circle' })
    showUnlock.value = false
    await refresh()
  } catch (err: any) {
    if (apiErrorDetail(err)?.code === 'LOGIN_NOT_LOCKED') {
      // kunci sudah habis atau dibuka admin lain
      toast.add({ title: 'Akun sudah tidak terkunci', description: apiErrorMessage(err), color: 'warning' })
      showUnlock.value = false
      await refresh()
      return
    }
    formError.value = apiErrorMessage(err, 'Gagal membuka kunci login')
    toast.add({ title: 'Gagal membuka kunci', description: formError.value, color: 'error' })
  } finally {
    saving.value = false
  }
}

// ===== DETAIL PENGGUNA (EP06-08) =====
const detailUser = ref<AdminUserResponse | null>(null)
const detailOpen = computed({
  get: () => detailUser.value !== null,
  set: (v: boolean) => { if (!v) detailUser.value = null },
})

// ===== AKTIFKAN KEMBALI AKUN (EP06-06) =====
const activateTarget = ref<AdminUserResponse | null>(null)
const activateOpen = computed({
  get: () => activateTarget.value !== null,
  set: (v: boolean) => { if (!v) activateTarget.value = null },
})
const activating = ref(false)

async function handleActivate(reason: string) {
  if (!activateTarget.value || activating.value) return
  activating.value = true
  try {
    await activateAccount(activateTarget.value.id, reason)
    toast.add({ title: 'Akun diaktifkan kembali', description: activateTarget.value.email, color: 'success', icon: 'mdi:check-circle' })
    activateTarget.value = null
    await refresh()
  } catch (err: any) {
    const stale = apiErrorDetail(err)?.code === 'ACCOUNT_NOT_DEACTIVATED' // sudah diaktifkan admin lain
    toast.add({ title: stale ? 'Akun sudah aktif' : 'Gagal mengaktifkan akun', description: apiErrorMessage(err), color: stale ? 'warning' : 'error' })
    if (stale) {
      activateTarget.value = null
      await refresh()
    }
  } finally {
    activating.value = false
  }
}

// ===== KODE RESET PASSWORD (super admin) =====
const showResetCode = ref(false)
const resetTarget = ref<AdminUserResponse | null>(null)
const resetNotes = ref('')
const resetFormError = ref('')
const noActiveCode = ref('')
const resetCode = ref<ResetCodeResponse | null>(null)
const loadingCode = ref(false)

function openResetCode(user: AdminUserResponse) {
  clearResetCode()
  resetTarget.value = user
  showResetCode.value = true
}

// kode tidak disimpan lebih lama dari modal terbuka
watch(showResetCode, (open) => { if (!open) clearResetCode() })

function clearResetCode() {
  resetCode.value = null
  resetNotes.value = ''
  resetFormError.value = ''
  noActiveCode.value = ''
}

async function handleViewResetCode() {
  if (!resetTarget.value || loadingCode.value) return
  const reason = resetNotes.value.trim()
  if (reason.length < 5) {
    resetFormError.value = 'Alasan minimal 5 karakter'
    return
  }
  loadingCode.value = true
  resetFormError.value = ''
  noActiveCode.value = ''
  try {
    resetCode.value = await viewResetCode(resetTarget.value.id, reason)
  } catch (err: any) {
    if (apiErrorDetail(err)?.code === 'NO_ACTIVE_RESET_CODE') {
      noActiveCode.value = 'Tidak ada kode reset aktif. Minta pelanggan mengisi form lupa password dulu, lalu coba lagi.'
      return
    }
    resetFormError.value = apiErrorMessage(err, 'Gagal mengambil kode reset')
  } finally {
    loadingCode.value = false
  }
}

async function copyResetCode() {
  if (!resetCode.value) return
  try {
    await navigator.clipboard.writeText(resetCode.value.code)
    toast.add({ title: 'Kode disalin', color: 'success', icon: 'mdi:check-circle' })
  } catch {
    toast.add({ title: 'Gagal menyalin kode', color: 'error' })
  }
}

// ===== TAMBAH ADMIN (super admin) =====
const showCreateAdmin = ref(false)
const emptyAdminForm = () => ({ username: '', email: '', full_name: '', phone_number: '', reason: '' })
const adminForm = ref(emptyAdminForm())
const adminFormError = ref('')
const createdAdmin = ref<CreateAdminResponse | null>(null)
const creatingAdmin = ref(false)

function openCreateAdmin() {
  clearCreateAdmin()
  showCreateAdmin.value = true
}

// password sementara tidak disimpan lebih lama dari modal terbuka
watch(showCreateAdmin, (open) => { if (!open) clearCreateAdmin() })

function clearCreateAdmin() {
  adminForm.value = emptyAdminForm()
  adminFormError.value = ''
  createdAdmin.value = null
}

async function handleCreateAdmin() {
  if (creatingAdmin.value) return
  const f = adminForm.value
  const username = f.username.trim()
  const email = f.email.trim()
  const reason = f.reason.trim()
  if (username.length < 3 || !email) {
    adminFormError.value = 'Username (minimal 3 karakter) dan email wajib diisi'
    return
  }
  if (reason.length < 10) {
    adminFormError.value = 'Alasan minimal 10 karakter'
    return
  }
  creatingAdmin.value = true
  adminFormError.value = ''
  try {
    createdAdmin.value = await createAdmin({
      username,
      email,
      full_name: f.full_name.trim() || undefined,
      phone_number: f.phone_number.trim() || undefined,
      reason,
    })
    await refresh()
  } catch (err: any) {
    adminFormError.value = apiErrorMessage(err, 'Gagal membuat akun admin')
  } finally {
    creatingAdmin.value = false
  }
}

// ===== PENCAIRAN REFUND TUNAI (super admin, EP04-16) =====
const showPayout = ref(false)
const payoutTarget = ref<AdminUserResponse | null>(null)
const payoutAmount = ref(0)
const payoutNotes = ref('')
const payoutFormError = ref('')
const payoutResult = ref<BalanceResponse | null>(null)
const payoutDone = ref(0)
const payoutDuplicate = ref('')
const payingOut = ref(false)

function openPayout(user: AdminUserResponse) {
  payoutTarget.value = user
  payoutAmount.value = 0
  payoutNotes.value = ''
  payoutFormError.value = ''
  payoutResult.value = null
  payoutDuplicate.value = ''
  showPayout.value = true
}

async function handlePayout() {
  if (!payoutTarget.value || payingOut.value) return
  const notes = payoutNotes.value.trim()
  if (!payoutAmount.value || payoutAmount.value <= 0) {
    payoutFormError.value = 'Nominal wajib diisi'
    return
  }
  if (notes.length < 5) {
    payoutFormError.value = 'Catatan minimal 5 karakter'
    return
  }
  const confirmDialog = useConfirm()
  const confirmed = await confirmDialog.confirm({
    title: 'Potong saldo belanja?',
    message: `Saldo belanja ${payoutTarget.value.email} dipotong ${formatRupiah(payoutAmount.value)}. Tindakan ini tidak bisa dibatalkan dari sistem.`,
    confirmText: 'Ya, Potong',
    confirmColor: 'error',
  })
  if (!confirmed) return
  payingOut.value = true
  payoutFormError.value = ''
  try {
    payoutResult.value = await payoutRefund(payoutTarget.value.id, payoutAmount.value, notes)
    payoutDone.value = payoutAmount.value
  } catch (err: any) {
    if (apiErrorDetail(err)?.code === 'DUPLICATE_PAYOUT') {
      // pencairan yang sama sudah tercatat (mis. klik ulang setelah timeout); saldo tidak dipotong lagi
      payoutDuplicate.value = apiErrorMessage(err)
      return
    }
    payoutFormError.value = apiErrorMessage(err, 'Gagal memotong saldo')
  } finally {
    payingOut.value = false
    confirmDialog.close()
  }
}
</script>
