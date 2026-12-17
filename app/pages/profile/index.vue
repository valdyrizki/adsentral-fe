<template>
  <div class="w-full">
    <div class="mx-auto  px-4 py-4 sm:px-6 sm:py-6 max-w-7xl lg:px-8">
      <UBreadcrumb :items="breadcrumb" class="mb-4" />
      <div class="mx-auto w-full border rounded-2xl border-primary-200 bg-gray-100">
        <AppHeaderSection
          title="Profil Saya"
          description="Kelola informasi profil Anda"
          icon="material-symbols:person"
        />
      </div>  

      <UAlert
        v-if="error"
        class="mt-4"
        title="Gagal memuat profil"
        :description="error.message"
        icon="mdi:alert-circle"
        color="error"
      />

      <div class="mx-auto w-full border rounded-2xl border-primary-200 bg-gray-100 p-4 mt-4">
        <form>
          <div class="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2">
            
             <div class="sm:col-span-2 sm:mx-auto">
              <div class="mt-2 flex sm:flex-row flex-col gap-4">

                <div v-if="profile?.avatar_url" class="mb-4 text-center">
                  <label for="avatar_url" class="block text-sm/6 font-medium text-gray-900 dark:text-white">Avatar</label>
                  <NuxtImg :src="getImageUrl(profile?.avatar_url)" alt="Avatar" class="w-32 h-32 rounded-full object-cover mx-auto"/>
                </div>
                <div>
                  <UFileUpload 
                  v-model="userRequest.avatar" 
                  label="Tarik gambar ke sini atau klik untuk memilih"
                  description="JPG, PNG, atau WEBP (maks. 2MB)"
                  class="w-full sm:w-96 min-h-48" />
                </div>

                
              </div>
            </div>
            
            <div class="">
              <label for="username" class="block text-sm/6 font-medium text-gray-900 dark:text-white">Username</label>
              <div class="mt-2">
                  <UInput name="username" id="username" v-model="userRequest.username" class="block  text-base text-gray-900" placeholder="username" :disabled="true"/>
              </div>
            </div>

            <div class="">
              <label for="email" class="block text-sm/6 font-medium text-gray-900 dark:text-white">Email</label>
              <div class="mt-2">
                  <UInput name="email" v-model="userRequest.email" id="email" class="block text-base text-gray-900" placeholder="email" :disabled="true"/>
              </div>
            </div>

            <div class="">
              <label for="full_name" class="block text-sm/6 font-medium text-gray-900 dark:text-white">Nama Lengkap</label>
              <div class="mt-2">
                  <UInput name="full_name" id="full_name" v-model="userRequest.full_name" class="block  text-base text-gray-900" placeholder="Nama lengkap"/>
              </div>
            </div>

            <div class="">
              <label for="phone_number" class="block text-sm/6 font-medium text-gray-900 dark:text-white">Nomor Telepon</label>
              <div class="mt-2">
                  <UInput name="phone_number" id="phone_number" v-model="userRequest.phone_number" class="block  text-base text-gray-900" placeholder="Nomor telepon"/>
              </div>
            </div>

            <div class="">
              <label for="address" class="block text-sm/6 font-medium text-gray-900 dark:text-white">Alamat</label>
              <div class="mt-2">
                  <UTextarea name="address" id="address" v-model="userRequest.address" class="block  text-base text-gray-900" placeholder="Alamat"/>
              </div>
            </div>

            <div class="">
              <label for="birth_date" class="block text-sm/6 font-medium text-gray-900 dark:text-white">Tanggal Lahir</label>
              <div class="mt-2">
                  <UInput name="birth_date" id="birth_date" v-model="userRequest.birth_date" type="date" class="block  text-base text-gray-900" placeholder="Tanggal lahir"/>
              </div>
            </div>

            <div class="">
              <label for="new_password" class="block text-sm/6 font-medium text-gray-900 dark:text-white">Password Baru</label>
              <div class="mt-2">
                <UInput
                    v-model="userRequest.new_password"
                    placeholder="Password"
                    type="password"
                    autocomplete="new-password"
                    class="block  text-base text-gray-900"
                  >
                  </UInput>              
                </div>
            </div>

            <div v-if="userRequest.new_password" class="">
              <label for="confirm_password" class="block text-sm/6 font-medium text-gray-900 dark:text-white">Konfirmasi Password</label>
              <div class="mt-2">
                <UInput
                    v-model="confirm_password"
                    placeholder="Password"
                    type="password"
                    autocomplete="new-password"
                    class="block  text-base text-gray-900"
                  >
                  </UInput>              
                </div>
            </div>

            <div v-if="userRequest.new_password" class="">
              <label for="old_password" class="block text-sm/6 font-medium text-gray-900 dark:text-white">Password Lama</label>
              <div class="mt-2">
                <UInput
                    v-model="userRequest.old_password"
                    placeholder="Password saat ini"
                    type="password"
                    autocomplete="current-password"
                    class="block  text-base text-gray-900"
                  >
                  </UInput>              
                </div>
            </div>

          </div>

          <div class="mt-6 flex justify-end">
            <UButton type="submit" size="lg" :disabled="!!error || !profile" @click.prevent="onSubmit">Simpan</UButton>
          </div>
        </form>
      </div>

      <!-- Hapus akun (EP03-05) -->
      <div class="mx-auto w-full border rounded-2xl border-red-200 bg-red-50 p-4 mt-4" data-testid="delete-account-section">
        <h3 class="text-base font-semibold text-red-700">Hapus Akun</h3>
        <p class="mt-1 text-sm text-gray-700">
          Akun langsung dinonaktifkan dan data akun (nama, email, nomor HP, alamat, rekening) dihapus permanen
          30 hari kemudian. Selama 30 hari itu Anda masih bisa membatalkan lewat CS. Riwayat transaksi tetap disimpan
          sesuai kebijakan privasi.
        </p>
        <p class="mt-1 text-sm text-gray-700">
          Syarat: saldo Rp 0, dan tidak ada pesanan, pembayaran, penarikan, atau klaim garansi yang masih berjalan.
        </p>
        <div class="mt-3 flex justify-end">
          <UButton color="error" variant="outline" icon="mdi:account-remove-outline" @click="openDeleteModal">Hapus Akun</UButton>
        </div>
      </div>

      <UModal v-if="showDeleteModal" v-model:open="showDeleteModal" title="Hapus Akun" :ui="{ footer: 'justify-end' }">
        <template #body>
          <div class="space-y-4">
            <p class="text-sm text-gray-700">
              Akun akan dinonaktifkan sekarang dan dihapus permanen dalam 30 hari. Masukkan password untuk melanjutkan.
            </p>
            <UFormField label="Password" required>
              <UInput v-model="deletePassword" type="password" autocomplete="current-password" placeholder="Password saat ini" class="w-full" data-testid="delete-account-password" @keyup.enter="confirmDelete" />
            </UFormField>
            <p v-if="deleteError" class="text-sm text-red-500" data-testid="delete-account-error">{{ deleteError }}</p>
          </div>
        </template>
        <template #footer>
          <UButton color="neutral" variant="outline" @click="showDeleteModal = false">Batal</UButton>
          <UButton color="error" :loading="deleting" :disabled="!deletePassword" data-testid="delete-account-confirm" @click="confirmDelete">
            Hapus Akun Saya
          </UButton>
        </template>
      </UModal>
      


      
    </div>
  </div>
</template>

<script lang="ts" setup>
import { useAuthStore } from '~/stores/auth';
import { ref } from 'vue';
import type { UserRequest } from '~/types/UserRequest';
import { useUserApi } from '~/composables/api/user';

definePageMeta({ label: 'Profil Saya' })

const breadcrumb = [
  { label: 'Home', icon: 'i-lucide-home', to: '/' },
  { label: 'Profil Saya', icon: 'i-heroicons-user' },
]
import type { UserResponse } from '~/types/UserResponse';

  const toast = useToast()
  const authStore  = useAuthStore()
  const userRequest = reactive<Partial<UserRequest>>({})
  const { updateProfile } = useUserApi()
  const config = useRuntimeConfig()

  const confirm_password = ref<string>("");
  const errors = ref<string[]>([])

  const { fetchMe, deleteAccount } = useUserApi()

  // Hapus akun (EP03-05)
  const showDeleteModal = ref(false)
  const deletePassword = ref('')
  const deleteError = ref('')
  const deleting = ref(false)

  const openDeleteModal = () => {
    deletePassword.value = ''
    deleteError.value = ''
    showDeleteModal.value = true
  }

  const confirmDelete = async () => {
    if (!deletePassword.value || deleting.value) return
    deleting.value = true
    deleteError.value = ''
    try {
      const message = await deleteAccount(deletePassword.value)
      showDeleteModal.value = false
      // Sesi sudah diakhiri BE; cukup bersihkan state lokal (logout ke BE akan ditolak)
      authStore.clearAuth()
      toast.add({ title: 'Akun dihapus', description: message, color: 'success', duration: 10000 })
      await navigateTo('/')
    } catch (err: any) {
      // 409 ACCOUNT_DELETION_BLOCKED: pesan BE sudah menyebut semua alasannya
      deleteError.value = apiErrorMessage(err, 'Gagal menghapus akun')
    } finally {
      deleting.value = false
    }
  }

  const {
    data: profile, 
    pending, 
    error, 
    refresh 
  } = await useAsyncData<UserResponse>(
    `my-profile`, () => fetchMe(),
    { server: false }
  )

  
  
  

  const onSubmit = async() => {
  errors.value = []
  // Reactive state
  const loading = ref<boolean>(true)

  // ✅ Validasi avatar
  if (userRequest.avatar) {
    const file = userRequest.avatar as File
    const maxSize = 2 * 1024 * 1024 // 2 MB
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"] // sama dengan BE

    if (file.size > maxSize) {
      errors.value.push("Ukuran foto profil maksimal 2MB")
    }

    if (!allowedTypes.includes(file.type)) {
      errors.value.push("Avatar harus JPG, PNG, atau WEBP")
    }
  }

  // ✅ Validasi password
  if (userRequest.new_password) {
    const passwordError = newPasswordError(userRequest.new_password)
    if (passwordError) {
      errors.value.push(passwordError)
    }
    if (userRequest.new_password !== confirm_password.value) {
      errors.value.push("Password dan konfirmasi password tidak sama")
    }
    if (!userRequest.old_password) {
      errors.value.push("Password lama wajib diisi untuk mengganti password")
    }
  }

  // ✅ Validasi username & lainnya
  if (userRequest.username && userRequest.username.length > 20) {
    errors.value.push("Username maksimal 20 karakter")
  }
  if (userRequest.full_name && userRequest.full_name.length > 50) {
    errors.value.push("Nama lengkap maksimal 50 karakter")
  }
  if (userRequest.phone_number && userRequest.phone_number.length > 20) {
    errors.value.push("Nomor telepon maksimal 20 karakter")
  }

  if (errors.value.length > 0) {

    toast.add({
      title: "Gagal Simpan User ❌",
      description: errors.value.join(", "),
      color: "error"
    })
    return
  }

  // ✅ Submit ke backend (nanti pakai FormData)
  try { 
    loading.value = true

    const formData = new FormData()
    if (userRequest.full_name) formData.append("fullName", userRequest.full_name)
    // string kosong tetap dikirim agar HP/alamat bisa dikosongkan; null/undefined = tidak diubah
    if (typeof userRequest.phone_number === 'string') formData.append("phoneNumber", userRequest.phone_number)
    if (typeof userRequest.address === 'string') formData.append("address", userRequest.address)
    if (userRequest.birth_date) formData.append("birthDate", userRequest.birth_date)
    if (userRequest.new_password) formData.append("newPassword", userRequest.new_password)
    if (userRequest.old_password) formData.append("oldPassword", userRequest.old_password)
    if (userRequest.avatar) formData.append("avatar", userRequest.avatar as File)

    const data = await updateProfile(formData)
    authStore.setUser(data) // nama & foto di sidebar panel ikut berubah tanpa refresh
    // Ganti password: BE mengakhiri sesi perangkat lain, perangkat ini tetap login (jangan logout)
    const passwordChanged = !!userRequest.new_password
    toast.add({
      title: "Berhasil Simpan User ✅",
      description: passwordChanged ? "Password diubah. Perangkat lain telah dikeluarkan." : "Profil Anda telah diperbarui.",
      color: "success"
    })
    if (passwordChanged) {
      // Kosongkan supaya simpan berikutnya tidak mengirim ulang password lama (dihitung salah oleh BE)
      userRequest.new_password = ''
      userRequest.old_password = ''
      confirm_password.value = ''
    }
    
  } catch (err: any) {
    errors.value.push(err.statusMessage || 'Gagal memperbarui profil')
    // 403 ACCOUNT_LOCKED: password lama salah berulang → kunci sementara dari BE. Cukup tampilkan
    // pesannya; sesi tetap aktif (bukan 401, jadi useApi tidak me-logout).
    const locked = apiErrorDetail(err)?.code === 'ACCOUNT_LOCKED'
    toast.add({
      title: locked ? "Ganti Password Dikunci Sementara" : "Gagal Simpan User ❌",
      description: errors.value.join(", "),
      color: "error",
      ...(locked ? { icon: "mdi:lock-clock", duration: 10000 } : {}),
    })
  } finally {
    loading.value = false
    refresh() // Refresh data profil setelah update
    userRequest.avatar = null
  }
}

watch(profile, (val) => {
  if (!val) return

  Object.assign(userRequest, {
    username: val.username,
    email: val.email,
    full_name: val.full_name,
    phone_number: val.phone_number,
    address: val.address,
    birth_date: val.birth_date,
    avatar_url: val.avatar_url
  })
}, { immediate: true })
</script>