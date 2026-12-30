<template>
  <ul class="flex h-full gap-2 sm:gap-4" :aria-label="label" data-testid="monthly-bar-chart">
    <li v-for="b in bars" :key="b.month" class="flex-1 min-w-0 flex flex-col items-center" :title="`${b.month}: ${b.full}`">
      <span class="sr-only">{{ b.month }}: {{ b.full }}</span>
      <div class="flex-1 w-full flex flex-col items-center justify-end border-b border-gray-200" aria-hidden="true">
        <span class="text-xs text-gray-600 mb-1 whitespace-nowrap">{{ b.short }}</span>
        <!-- 85%: menyisakan ruang untuk angka di atas batang tertinggi -->
        <div class="w-full max-w-10 rounded-t bg-primary" data-testid="bar" :style="{ height: `${b.ratio * 85}%` }" />
      </div>
      <span class="text-xs text-gray-400 mt-2 text-center" aria-hidden="true">{{ b.month }}</span>
    </li>
  </ul>
</template>

<script lang="ts" setup>
/** Batang nilai rupiah per bulan, urut terlama ke terbaru. Satu seri saja, jadi tidak perlu library grafik. */
const props = defineProps<{ label: string, data: { month: string, value: number }[] }>()

const compact = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 })

const bars = computed(() => {
  const max = Math.max(...props.data.map(d => d.value), 0)
  return props.data.map(d => ({
    month: d.month,
    ratio: max > 0 ? d.value / max : 0,
    short: compact.format(d.value),
    full: 'Rp ' + d.value.toLocaleString('id-ID'),
  }))
})
</script>
