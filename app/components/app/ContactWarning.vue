<template>
  <div
    v-if="contacts.length"
    data-testid="contact-warning"
    class="flex items-start gap-1.5 rounded-lg border border-yellow-300 bg-yellow-50 px-2 py-1.5 text-xs text-yellow-900"
  >
    <UIcon name="mdi:alert" class="size-4 flex-none" />
    <span class="min-w-0 break-words">
      Terindikasi mencantumkan kontak pribadi:
      <template v-for="(c, i) in contacts" :key="c"><template v-if="i">, </template><mark class="rounded bg-yellow-200 px-0.5 text-gray-900 break-all">{{ c }}</mark></template>
    </span>
  </div>
</template>

<script setup lang="ts">
// Ringkasan nomor HP, WA, dan email yang ditemukan di teks produk (review produk admin). Hanya petunjuk bagi CS
const props = defineProps<{ found: string[] }>()
const contacts = computed(() => [...new Set(props.found)])
</script>
