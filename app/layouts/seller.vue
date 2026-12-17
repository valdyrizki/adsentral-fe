<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'
const merchantStore = useMerchantStore()
const authStore = useAuthStore()
const config = useRuntimeConfig()

const alertsStore = useAlertsStore()
// Satu request GET /seller/alerts per interval untuk semua badge seller
useAlertsPolling('seller')
useAlertSound('seller')
const alerts = computed(() => alertsStore.seller)
// Nama dan logo toko; akun user hanya dipakai selama data toko belum termuat
const accountName = computed(() => merchantStore.merchant?.name ?? authStore.user?.username ?? 'Seller')
const accountImage = computed(() => getImageUrl(merchantStore.merchant ? merchantStore.merchant.logo_url : authStore.user?.avatar_url))
// Badge Orders = menunggu konfirmasi + ditolak pembeli + permintaan pembatalan (yang bukan null)
const orderAlertCount = computed(() => sumKnownCounts(
  alerts.value?.pending_confirmation,
  alerts.value?.rejected_orders,
  alerts.value?.cancel_requests,
))
const orderAlertTooltip = computed(() => ([
  [alerts.value?.pending_confirmation, 'pesanan menunggu konfirmasi Anda'],
  [alerts.value?.rejected_orders, 'pesanan ditolak pembeli, perlu diperbaiki'],
  [alerts.value?.cancel_requests, 'permintaan pembatalan menunggu respons Anda'],
] as const)
  .filter(([n]) => typeof n === 'number' && n > 0)
  .map(([n, text]) => `${n} ${text}`)
  .join(', '))
// Klik Orders -> daftar terfilter status pertama yang butuh tindakan
const ordersLink = computed(() => {
  const a = alerts.value
  if ((a?.pending_confirmation ?? 0) > 0) return '/seller/order?status=PAID'
  if ((a?.cancel_requests ?? 0) > 0) return '/seller/order?status=CANCEL_REQUEST'
  if ((a?.rejected_orders ?? 0) > 0) return '/seller/order?status=REJECT'
  return '/seller/order'
})

const systemSettingStore = useSystemSettingStore()

const waLink = computed(() => {
  const number = systemSettingStore.systemSettings.find(s => s.key === 'WA_NUMBER')?.value
  if (!number) return null
  return `https://wa.me/${number.replace(/\D/g, '')}`
})


const items = computed<NavigationMenuItem[][]>(() => [[
  {
    label: 'Dashboard',
    icon: 'i-lucide-layout-dashboard',
    to: '/seller/dashboard',
  },
  {
    label: 'Chat',
    icon: 'mdi:chat',
    to: '/seller/chat',
    ...countBadge(alerts.value?.unread_chats),
  },
  {
    label: 'Products',
    icon: 'i-lucide-package',
    to: '/seller/product'
  },
  {
    label: 'Stok Produk',
    icon: 'i-lucide-file-check',
    to: '/seller/stock'
  },
  {
    label: 'Orders',
    icon: 'i-lucide-shopping-cart',
    to: ordersLink.value,
    ...pendingCountBadge(orderAlertCount.value, orderAlertTooltip.value),
  },
  {
    label: 'Saldo',
    icon: 'i-heroicons-banknotes',
    to: '/seller/balance'
  },
  // {
  //   label: 'Customers',
  //   icon: 'i-lucide-users',
  //   to: '/seller/customers'
  // },
  {
    label: 'Rekening Bank',
    icon: 'mdi:bank-outline',
    to: '/seller/bank-account'
  },
  {
    label: 'Verifikasi Akun',
    icon: 'mdi:card-account-details-outline',
    to: '/seller/verification'
  },
  {
    label: 'Garansi',
    icon: 'material-symbols:shield',
    to: '/seller/guarantee',
    ...pendingCountBadge(alerts.value?.guarantee_requests, `${alerts.value?.guarantee_requests} klaim garansi menunggu tindakan Anda`),
  },
  {
    label: 'Penalty',
    icon: 'i-heroicons-shield-exclamation',
    to: '/seller/penalty'
  },
  {
    label: 'Profil Toko',
    icon: 'material-symbols:store-outline',
    to: '/seller/profile'
  },
  {
    label: 'Notifikasi',
    icon: 'i-heroicons-bell',
    to: '/seller/notification',
    ...countBadge(alerts.value?.unread_notifications),
  },
  // {
  //   label: 'Settings',
  //   icon: 'i-lucide-settings',
  //   children: [
  //     { label: 'General', to: '/seller/settings/general' },
  //     { label: 'Members', to: '/seller/settings/members' },
  //     { label: 'Notifications', to: '/seller/settings/notifications' }
  //   ]
  // }
], [
  {
    label: 'Bantuan Admin',
    icon: 'i-simple-icons-whatsapp',
    to: waLink.value ?? undefined,
    target: '_blank',
    class: 'text-[#25D366] hover:text-[#1EBE5B]',
    ui: {
      linkLeadingIcon: 'text-[#25D366]',
      linkLabel: 'text-[#25D366]',
    },
  },
  {
    label: 'Menu Utama',
    icon: 'i-lucide-home',
    to: '/',
  },
  {
    label: 'Logout',
    icon: 'i-lucide-log-out',
    onSelect() {
      authStore.logout()
    },
  }
]])

</script>



<template>
  <div class="flex min-h-screen">
    <UDashboardGroup orientation="vertical" class="flex-1">
      
    <!-- Sidebar -->
    <UDashboardSidebar collapsible resizable :ui="{ footer: 'border-t border-default' }">
      <template #header="{ collapsed }">
        <ULink to="/seller/dashboard" class="flex w-fit">
          <AppLogo small :symbol-only="collapsed" subtitle="Seller Panel" class="text-navy-900" />
        </ULink>
      </template>

      <template #default="{ collapsed }">
        <UNavigationMenu
          :collapsed="collapsed"
          :items="withCollapsedChips(items[0]!, collapsed)"
          orientation="vertical"
          class="mt-4"
        />

        <UNavigationMenu
          :collapsed="collapsed"
          :items="items[1]"
          orientation="vertical"
          class="mt-auto"
        />
      </template>

      <template #footer="{ collapsed }">
        <UButton
          :avatar="{ src: accountImage, alt: accountName }"
          :label="collapsed ? undefined : accountName"
          color="neutral"
          variant="ghost"
          class="w-full"
          :block="collapsed"
          to="/seller/profile"
        />
      </template>
    </UDashboardSidebar>

    <!-- Main content -->
    <div class="flex-1 flex flex-col min-w-0">
      <!-- Navbar -->
      <UDashboardNavbar class="border-b border-default">
        <template #title>
          <h1 class="text-xl font-bold">{{ $route.meta.label }}</h1>
        </template>
        <template #right>
          <AppAlertSoundButton />
        </template>
        <template #actions>
          <UButton icon="i-lucide-bell" variant="ghost" color="neutral" to="/seller/notification" />
          <UButton icon="i-lucide-log-out" variant="ghost" color="error" @click="authStore.logout()" />
        </template>
      </UDashboardNavbar>

      <!-- Page content -->
      <main class="p-6 space-y-6 overflow-y-auto">
        <div>
          <slot/>
        </div>

      </main>
    </div>
    
    </UDashboardGroup>
  </div>
</template>
