<template>
  <span><template v-for="(s, i) in segments" :key="i"><mark v-if="s.contact" class="rounded bg-yellow-200 px-0.5 text-gray-900">{{ s.text }}</mark><template v-else>{{ s.text }}</template></template></span>
</template>

<script setup lang="ts">
// Teks biasa dengan nomor HP, WA, dan email ditandai (review produk admin)
const props = defineProps<{ text?: string | null }>()
const segments = computed(() => contactSegments(props.text ?? ''))
</script>
