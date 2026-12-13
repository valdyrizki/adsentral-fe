<template>
  <UNavigationMenu orientation="vertical" :items="items" class="data-[orientation=vertical]:w-48" />
</template>

<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const authStore = useAuthStore()
const balanceStore = useBalanceStore()
const toast = useToast()
// Saklar suara notifikasi pembeli untuk HP (tombol speaker header hanya tampil di desktop)
const sound = useAlertSoundControls()

const items = computed<NavigationMenuItem[][]>(() => {
  const role = authStore.role

  const merchantItem: NavigationMenuItem =
    role === 'SELLER' ? { label: 'Kelola Toko', icon: 'material-symbols:store', to: '/seller/dashboard' }
    : authStore.isAnyAdmin ? { label: 'Dashboard Admin', icon: 'material-symbols:dashboard', to: '/admin/dashboard' }
    : { label: 'Buat Merchant', icon: 'material-symbols:store-outline', to: '/merchant/create' }

  return [
    [
      { label: 'Info Akun', icon: 'mdi:user', to: '/profile' },
      // pengunjung belum punya saldo, akun admin tidak top up / berbelanja (EP04-09) (F-86)
      ...(!authStore.isAuthenticated || authStore.isAnyAdmin ? [] : [{
        label: 'Saldo Belanja : ' + `Rp ${balanceStore.depositBalance.toLocaleString('id-ID')}`,
        icon: 'i-lucide-credit-card',
        to: '/balance',
      }]),
      { label: 'Riwayat Pesanan', icon: 'i-lucide-package', to: '/transaction' },
      { label: 'Klaim Garansi', icon: 'material-symbols:shield', to: '/guarantee' },
      { label: 'Riwayat Pembayaran', icon: 'i-heroicons-credit-card', to: '/payment' },
      { label: 'Riwayat Penalty', icon: 'i-heroicons-shield-exclamation', to: '/penalty' },
    ],
    // pengunjung belum login tidak perlu Buat Merchant dan Logout (F-86)
    ...(authStore.isAuthenticated ? [
      [merchantItem],
      [
        ...(sound && !authStore.isAnyAdmin ? [{
          label: sound.enabled.value ? 'Suara notifikasi: nyala' : 'Suara notifikasi: mati',
          icon: sound.enabled.value ? 'i-lucide-volume-2' : 'i-lucide-volume-x',
          onSelect: () => sound.toggle(),
        }] : []),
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
    ] : []),
  ]
})
</script>
