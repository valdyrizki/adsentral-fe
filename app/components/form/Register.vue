<template>
  <div class="w-full brounded-lg md:mt-0 sm:max-w-md xl:p-0">
    <div class="space-y-4 md:space-y-6">
      <div>
        <label for="fullname" class="block mb-2 text-sm font-medium text-gray-900 dark:text-white">Nama Lengkap</label>
        <UInput v-model="registerRequest.full_name" id="fullname" placeholder="Nama lengkap Anda" class="block" size="lg"/>
      </div>

      <div>
        <label for="email" class="block mb-2 text-sm font-medium text-gray-900 dark:text-white">Email</label>
        <UInput v-model="registerRequest.email" id="email" placeholder="Email Anda" class="block" size="lg"/>
      </div>

      <div>
        <label for="username" class="block mb-2 text-sm font-medium text-gray-900 dark:text-white">Username</label>
        <UInput v-model="registerRequest.username" id="username" placeholder="Username Anda" class="block" size="lg"/>
      </div>

      <div>
        <label for="phone_number" class="block mb-2 text-sm font-medium text-gray-900 dark:text-white">Nomor Telepon</label>
        <UInput v-model="registerRequest.phone_number" id="phone_number" placeholder="Nomor telepon Anda" class="block" size="lg"/>
      </div>

      <div>
        <label for="password" class="block mb-2 text-sm font-medium text-gray-900 dark:text-white">Kata Sandi</label>
        <UInput type="password" v-model="registerRequest.password" id="password" placeholder="Kata sandi Anda" class="block" size="lg"/>
      </div>

      <div>
        <label for="confirmPassword" class="block mb-2 text-sm font-medium text-gray-900 dark:text-white">Konfirmasi Kata Sandi</label>
        <UInput type="password" v-model="confirmPassword" id="confirmPassword" placeholder="Ulangi kata sandi Anda" class="block" size="lg"/>
      </div>

      <!-- EP08-05: persetujuan wajib, dicatat BE sebagai bukti (accepted_terms) -->
      <label class="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300" data-testid="register-terms">
        <input v-model="acceptedTerms" type="checkbox" class="mt-1 accent-primary-600" data-testid="register-terms-checkbox" />
        <span>
          Saya berusia minimal 18 tahun (atau mendapat izin orang tua/wali) dan menyetujui
          <NuxtLink to="/syarat-ketentuan" target="_blank" class="font-medium text-primary-600 hover:underline">Syarat &amp; Ketentuan</NuxtLink>
          serta
          <NuxtLink to="/kebijakan-privasi" target="_blank" class="font-medium text-primary-600 hover:underline">Kebijakan Privasi</NuxtLink>
          Adsentral.
        </span>
      </label>

      <AppTurnstile v-if="captchaRequired" ref="captcha" v-model="captchaToken" />

      <!-- 429 RATE_LIMITED: tombol dikunci selama hitung mundur dari BE -->
      <UAlert
        v-if="rateLimitMessage"
        color="error"
        variant="soft"
        icon="mdi:lock-clock"
        :title="rateLimitMessage"
        data-testid="register-block-alert"
      />
      <UButton :loading="loading" :disabled="cooldownActive || !acceptedTerms || captchaPending" type="submit" size="lg" class="w-full flex justify-center items-center" @click="handleRegister">
        {{ cooldownActive ? `Coba lagi dalam ${cooldownLabel}` : 'Daftar' }}
      </UButton>

      <p class="text-sm font-light text-gray-500 dark:text-gray-400">
        Sudah punya akun?
        <NuxtLink to="/login" class="font-medium text-primary-600 hover:underline dark:text-primary-500">Masuk</NuxtLink>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, useRuntimeConfig } from '#imports'
import { NuxtLink, UButton, UInput } from '#components'
import type { RegisterRequest } from '~/types/RegisterRequest'
import { useUserApi } from '~/composables/api/user'

const confirmPassword = ref('')
const acceptedTerms = ref(false)

// Cloudflare Turnstile (BE EP02-22): tanpa site key (dev) atau saat admin menyalakan TURNSTILE_BYPASS, widget tidak
// tampil dan tombol tidak menunggu token
const captcha = ref<{ reset: () => void } | null>(null)
const captchaToken = ref<string | null>(null)
const captchaRequired = useCaptchaRequired()
const captchaPending = computed(() => captchaRequired.value && !captchaToken.value)

const registerRequest = reactive({
  username: '',
  email: '',
  password: '',
  full_name: null,
  phone_number: null
} as Partial<RegisterRequest>)
  

const router = useRouter()
const config = useRuntimeConfig()
const api = config.public.apiBase
const toast = useToast()
const errors = ref<string[]>([])
const {registerUser} = useUserApi()
const loading = ref<boolean>(false)

const emit = defineEmits(["register-success"])

// BE membatasi register per IP (429 RATE_LIMITED); tunggu `retryAfterSeconds`, jangan auto-retry
const rateLimitMessage = ref<string | null>(null)
const { active: cooldownActive, label: cooldownLabel, start: startCooldown } = useCooldown()
watch(cooldownActive, (active) => {
  if (!active) rateLimitMessage.value = null
})

const handleRegister = async () => {
  if (cooldownActive.value || !acceptedTerms.value || captchaPending.value) return

  console.log(registerRequest);
  
  errors.value = []
  loading.value = true;

  if(registerRequest.full_name === '' || registerRequest.email === '' || registerRequest.password === ''){
    errors.value.push("Semua kolom wajib diisi")
  }
  if (registerRequest.email && !/\S+@\S+\.\S+/.test(registerRequest.email)) {
    errors.value.push("Format email tidak valid")
  }
  const passwordError = registerRequest.password ? newPasswordError(registerRequest.password) : null
  if (passwordError) {
    errors.value.push(passwordError)
  }
  if (registerRequest.password !== confirmPassword.value) {
    errors.value.push("Kata sandi dan konfirmasi kata sandi tidak sama")
  }

    if (errors.value.length > 0) {

    loading.value = false;
    toast.add({
      title: "Gagal Simpan User ❌",
      description: errors.value.join(", "),
      color: "error"
    })

    
    return
  }

  try {
    const response = await registerUser({
      ...registerRequest,
      accepted_terms: true,
      captcha_token: captchaToken.value ?? undefined,
    } as RegisterRequest)

    console.log(response)
    toast.add({
      title: "Register Berhasil✅",
      description: "Anda telah berhasil mendaftar, silahkan login.",
      color: "success"
    })
    // router.push('/login') // arahkan ke login setelah daftar
    emit('register-success')
    navigateTo("/login")

  } catch (e:any) {
    console.log(e)
    // Token sudah dipakai BE (sah atau tidak), jadi apa pun errornya minta token baru untuk percobaan berikutnya
    captcha.value?.reset()
    if (apiErrorDetail(e)?.code === 'RATE_LIMITED') {
      rateLimitMessage.value = apiErrorMessage(e)
      startCooldown(apiErrorRetryAfter(e))
      return
    }
    toast.add({
      title: "Gagal Register ❌",
      description: e.message || 'Failed to register',
      color: "error"
    })
  } finally {
    loading.value = false
  }
}
</script>