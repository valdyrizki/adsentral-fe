<script setup lang="ts">
// Tombol speaker suara notifikasi untuk layout yang memasang useAlertSound. Saat browser masih menahan suara
// (halaman belum diklik sejak dibuka), tombol menjadi peringatan dan kliknya membuka izin suara, bukan mematikannya.
// compact: tanpa teks peringatan (header pembeli sempit; penjelasan tetap di title).
withDefaults(defineProps<{ variant?: 'ghost' | 'subtle', compact?: boolean }>(), { variant: 'ghost', compact: false })

const sound = useAlertSoundControls()
const warn = computed(() => !!sound && sound.enabled.value && sound.needsInteraction.value)
const label = computed(() => {
  if (warn.value) return 'Aktifkan suara notifikasi'
  return sound?.enabled.value ? 'Matikan suara notifikasi' : 'Nyalakan suara notifikasi'
})
</script>

<template>
  <UButton
    v-if="sound"
    :icon="warn ? 'i-lucide-volume-off' : sound.enabled.value ? 'i-lucide-volume-2' : 'i-lucide-volume-x'"
    :aria-label="label"
    :title="warn ? 'Browser menahan suara notifikasi sampai halaman ini diklik. Klik untuk mengaktifkan.' : label"
    :variant="warn ? 'soft' : variant"
    :color="warn ? 'warning' : 'neutral'"
    @click="sound.press"
  >
    <span v-if="warn && !compact" class="hidden sm:inline">Aktifkan suara</span>
  </UButton>
</template>
