<template>
  <ClientOnly>
    <template #fallback>
      <div class="flex gap-2 items-center">
        <USkeleton class="h-9 w-9 rounded-lg" />
        <USkeleton class="h-9 w-9 rounded-lg" />
        <USkeleton class="h-9 w-9 rounded-lg" />
        <USkeleton class="h-10 w-28 rounded-lg" />
      </div>
    </template>

  <div class="flex gap-2 items-center">
    <!-- Always visible -->
    <div flex class="flex gap-2">
        <template v-if="authStore.accessToken">
          <UChip :text="notificationBadge ?? undefined" :show="!!notificationBadge" color="error" size="3xl">
            <UButton to="/notification" color="neutral" variant="subtle" icon="mdi:bell-outline" />
          </UChip>
          <UChip :text="chatBadge ?? undefined" :show="!!chatBadge" color="error" size="3xl">
            <UButton to="/chat" color="neutral" variant="subtle" icon="mdi:email-outline" />
          </UChip>
          <!-- admin tidak memakai angka /alerts pembeli, jadi tidak ada suara pembeli. Di HP header tidak muat
               (360 px): saklarnya ada di drawer (AppSidebar) -->
          <AppAlertSoundButton v-if="!authStore.isAnyAdmin" variant="subtle" compact class="hidden md:inline-flex" />
        </template>
        <!-- akun admin tidak berbelanja (EP04-09) -->
        <UChip v-if="!authStore.isAnyAdmin" :text="totalItems" color="error" size="3xl">
          <UButton to="/cart" color="neutral" variant="soft" icon="mdi:cart-outline" />
        </UChip>
      </div>
    
    

  <!-- Auth conditional -->
    <!-- Profile dropdown disembunyikan di mobile, fungsinya sudah ada di drawer (AppSidebar) -->
    <div v-if="authStore.isInitializing" class="hidden md:block">
      <USkeleton class="h-10 w-32" />
    </div>
    <div v-else-if="authStore.accessToken" class="hidden md:block">
      <UDropdownMenu :items="itemsProfile">
        <UButton label="Profil" icon="i-lucide-user" size="xl" color="neutral" variant="outline"/>
      </UDropdownMenu>
    </div>
    <div v-else>
      <div class="flex gap-2">
        <UButton @click="isRegisterOpen = true">Daftar</UButton>
        <UModal v-model:open="isRegisterOpen" title="Daftar Akun">
          <template #body>
            <FormRegister @register-success="handleRegisterSuccess" />
          </template>
        </UModal>

        <UButton @click="isLoginOpen = true">Masuk</UButton>
        <UModal v-model:open="isLoginOpen" title="Masuk">
          <template #body>
            <FormLogin @login-success="handleLoginSuccess" />
          </template>
        </UModal>
      </div>
    </div>
      
  </div>
  
  </ClientOnly>
</template>

<style>

</style>

<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

const authStore = useAuthStore()
const alertsStore = useAlertsStore()

// Data dari GET /alerts (di-poll oleh layout default). Admin tidak memanggil /alerts,
// jadi untuk admin pakai data /admin/alerts terakhir yang dimuat layout admin.
const notificationBadge = computed(() => formatBadgeCount(
  authStore.isAnyAdmin ? alertsStore.admin?.unread_notifications : alertsStore.buyer?.unread_notifications,
))
const chatBadge = computed(() => formatBadgeCount(authStore.isAnyAdmin ? null : alertsStore.buyer?.unread_chats))
const toast = useToast()

const isLoginOpen = ref(false)
const isRegisterOpen = ref(false)

const handleLoginSuccess = () => {
  isLoginOpen.value = false
}

const handleRegisterSuccess = () => {
  isRegisterOpen.value = false
}

const balanceStore = useBalanceStore()

const itemsProfile = computed<DropdownMenuItem[][]>(() => {
  const role = authStore.role

  const merchantItem: DropdownMenuItem = 
    role === 'SELLER' ? { label: 'Kelola Toko', icon: 'material-symbols:store', to: '/seller/dashboard' }
    : authStore.isAnyAdmin ? { label: 'Dashboard Admin', icon: 'material-symbols:dashboard', to: '/admin/dashboard' }
    : { label: 'Buat Merchant', icon: 'material-symbols:store-outline', to: '/merchant/create' }

  return [
    [
      { label: 'Info Akun', icon: 'mdi:user', to: '/profile' },
      // akun admin tidak top up / berbelanja (EP04-09)
      ...(authStore.isAnyAdmin ? [] : [{
        label: 'Saldo Belanja : ' + `Rp ${balanceStore.depositBalance.toLocaleString('id-ID')}`,
        icon: 'i-lucide-credit-card',
        to: '/balance'
      }]),
      { label: 'Riwayat Pesanan', icon: 'i-lucide-package', to: '/transaction' },
      { label: 'Klaim Garansi', icon: 'material-symbols:shield', to: '/guarantee' },
      { label: 'Riwayat Pembayaran', icon: 'i-heroicons-credit-card', to: '/payment' },
      { label: 'Riwayat Penalty', icon: 'i-heroicons-shield-exclamation', to: '/penalty' },
    ],
    [merchantItem],
    [
      {
        label: 'Logout',
        icon: 'material-symbols:logout',
        onSelect() {
          authStore.logout()
          toast.add({
            title: 'Logout Berhasil 🎉',
            description: 'anda sudah keluar dari profil anda...',
            color: 'success',
          })
        },
      },
    ],
  ]
})



const cartStore = useCartStore()
const { items, totalItems } = storeToRefs(cartStore)

const cartOptions = computed(() =>
  items.value.map(item => ({
    label: item.product?.name || 'Loading...',
    avatar: {
      src: item.product?.banner_url || '/placeholder.png'
    },
    badge: String(item.quantity),
    slot: item.product?.sell_price 
      ? `Rp ${(item.product.sell_price * item.quantity).toLocaleString('id-ID')}` 
      : ''
  }))
)

</script>