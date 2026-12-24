<template>
  <div class="bg-white">
    <div class="mx-auto max-w-2xl px-2 pb-4 lg:max-w-7xl lg:px-4">
      <UAlert
        class="mt-4"
        icon="mdi:eye"
        color="info"
        variant="subtle"
        title="Hanya baca"
        description="Untuk menangani laporan, sengketa, dan pelanggaran (mis. ajakan bertransaksi di luar Adsentral). Setiap percakapan yang dibuka tercatat di audit log. Teguran dikirim lewat Chat admin atau notifikasi, bukan di sini."
      />

      <div class="mt-4 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-8">
        <!-- Daftar percakapan -->
        <section class="lg:col-span-4 pb-4" aria-label="Daftar percakapan">
          <UCard class="rounded-2xl shadow-lg">
            <UInput
              v-model="keyword"
              placeholder="Cari nama pembeli atau toko..."
              icon="mdi:magnify"
              class="w-full mb-2"
            />

            <div v-if="loadingConversations && !conversations.length" class="py-4">
              <AppLoadingSkeleton />
            </div>
            <p v-else-if="conversationError" class="text-sm text-red-500 py-4" data-testid="chat-monitor-conversation-error">{{ conversationError }}</p>
            <p v-else-if="!conversations.length" class="text-sm text-gray-500 py-4">Belum ada percakapan.</p>

            <div v-else class="max-h-[600px] overflow-y-auto">
              <button
                v-for="c in conversations"
                :key="c.id"
                type="button"
                class="w-full text-left border-b border-gray-200 p-3 hover:bg-gray-50"
                :class="{ 'bg-primary-50': selected?.id === c.id }"
                :data-testid="`chat-monitor-conversation-${c.id}`"
                @click="openConversation(c)"
              >
                <div class="flex justify-between gap-2">
                  <p class="truncate text-sm font-medium text-gray-900">
                    {{ c.buyer_username }} <span class="text-gray-400">↔</span> {{ c.merchant?.name }}
                  </p>
                  <p class="shrink-0 text-xs text-gray-500">{{ formatTime(c.last_message_at) }}</p>
                </div>
                <!-- BE tidak mengirim isi pesan di daftar: isi hanya terlihat saat dibuka (tercatat audit) -->
                <p class="truncate text-sm text-gray-500">{{ c.last_sender_type === 'SELLER' ? 'Pesan terakhir dari penjual' : c.last_sender_type === 'BUYER' ? 'Pesan terakhir dari pembeli' : 'Belum ada pesan' }}</p>
              </button>
              <div v-if="hasMoreConversations" class="py-2 text-center">
                <UButton size="xs" variant="soft" :loading="loadingConversations" @click="loadConversations(false)">Muat lebih banyak</UButton>
              </div>
            </div>
          </UCard>
        </section>

        <!-- Isi percakapan -->
        <section class="lg:col-span-8" aria-label="Isi percakapan">
          <UCard class="rounded-2xl shadow-lg">
            <p v-if="!selected" class="text-sm text-gray-500 py-8 text-center">Pilih percakapan untuk membaca isinya.</p>

            <div v-else>
              <div class="flex items-center justify-between gap-2 border-b pb-3">
                <div class="min-w-0">
                  <p class="truncate font-medium text-gray-900" data-testid="chat-monitor-title">
                    Pembeli {{ selected.buyer_username }} · Toko {{ selected.merchant?.name }}
                  </p>
                  <p class="text-xs text-gray-500">Mulai {{ formatTime(selected.created_at) }}</p>
                </div>
                <UButton icon="mdi:refresh" color="neutral" variant="soft" size="sm" :loading="loadingMessages" @click="loadMessages(true)">Refresh</UButton>
              </div>

              <div v-if="loadingMessages && !messages.length" class="py-4"><AppLoadingSkeleton /></div>
              <p v-else-if="messageError" class="text-sm text-red-500 py-4" data-testid="chat-monitor-message-error">{{ messageError }}</p>

              <div v-else class="max-h-[600px] overflow-y-auto px-2 py-4 space-y-3">
                <div v-if="hasOlderMessages" class="text-center">
                  <UButton size="xs" variant="soft" :loading="loadingMessages" @click="loadMessages(false)">Muat pesan lama</UButton>
                </div>
                <p v-if="!messages.length" class="text-sm text-gray-500 text-center">Belum ada pesan.</p>

                <div
                  v-for="m in messages"
                  :key="m.id"
                  class="flex"
                  :class="m.sender_type === 'SELLER' ? 'justify-end' : 'justify-start'"
                  data-testid="chat-monitor-message"
                >
                  <div class="max-w-md">
                    <p class="text-xs text-gray-500 mb-1" :class="m.sender_type === 'SELLER' ? 'text-right' : ''">
                      {{ m.sender_type === 'SELLER' ? `Penjual · ${selected.merchant?.name}` : `Pembeli · ${selected.buyer_username}` }}
                    </p>
                    <NuxtLink v-if="m.product" :to="productPath(m.product.id, m.product.name)" class="flex items-center gap-3 mb-2 p-2 border rounded-lg border-primary-500 bg-gray-100">
                      <NuxtImg :src="getImageUrl(m.product.banner_url)" width="40" height="40" />
                      <p class="text-sm">{{ m.product.name }}</p>
                    </NuxtLink>
                    <NuxtLink v-if="m.transaction" :to="`/admin/order/${m.transaction.id}`" class="flex items-center gap-3 mb-2 p-2 border rounded-lg border-primary-500 bg-gray-100">
                      <UBadge>#{{ m.transaction.id }}</UBadge>
                      <p class="text-sm">{{ m.transaction.product?.name }}</p>
                    </NuxtLink>
                    <div
                      class="px-4 py-2 rounded-lg whitespace-pre-line break-words"
                      :class="m.status === 'DELETED' ? 'bg-gray-100 text-gray-500 italic' : m.sender_type === 'SELLER' ? 'bg-primary-500 text-white' : 'bg-gray-500 text-white'"
                    >
                      <p class="text-sm">{{ m.message }}</p>
                    </div>
                    <div v-if="m.file" class="mt-2">
                      <a :href="getImageUrl(m.file.url)" target="_blank" rel="noopener" class="text-sm text-primary-600 underline">
                        <UIcon name="mdi:paperclip" class="align-middle" /> {{ m.file.ori_name || 'Lampiran' }}
                      </a>
                    </div>
                    <p class="text-xs mt-1 text-gray-400" :class="m.sender_type === 'SELLER' ? 'text-right' : ''">{{ formatTime(m.created_at) }}</p>
                  </div>
                </div>
              </div>
            </div>
          </UCard>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'
import { useDebounceFn } from '@vueuse/core'
import { useChatApi } from '~/composables/api/chat'
import type { ChatResponse } from '~/types/chat/ChatResponse'
import type { ConversationResponse } from '~/types/chat/ConversationResponse'

// Pantau Chat: CS & super admin membaca semua percakapan pembeli–penjual (keputusan pemilik 2026-12-24, SOP T7).
// Hanya baca: tidak ada kotak kirim, dan BE tidak menandai pesan dibaca. Membuka percakapan tercatat di audit log BE.
definePageMeta({ layout: 'admin', label: 'Pantau Chat' })

const PAGE_SIZE = 20
const { fetchAdminConversations, fetchAdminChatByConversation } = useChatApi()

const formatTime = (v?: string | null) => {
  if (!v) return ''
  const d = dayjs(v)
  return d.isSame(dayjs(), 'day') ? d.format('HH:mm') : d.format('DD MMM YYYY, HH:mm')
}

// ===== Daftar percakapan =====
const keyword = ref('')
const conversations = ref<ConversationResponse[]>([])
const conversationPage = ref(0)
const hasMoreConversations = ref(false)
const loadingConversations = ref(false)
const conversationError = ref('')

async function loadConversations(reset: boolean) {
  if (loadingConversations.value) return
  loadingConversations.value = true
  conversationError.value = ''
  const page = reset ? 0 : conversationPage.value + 1
  try {
    const res = await fetchAdminConversations(page, PAGE_SIZE, keyword.value)
    conversations.value = reset ? res.content : [...conversations.value, ...res.content]
    conversationPage.value = page
    hasMoreConversations.value = !res.last
  } catch (err) {
    conversationError.value = apiErrorMessage(err, 'Gagal memuat percakapan')
  } finally {
    loadingConversations.value = false
  }
}

watch(keyword, useDebounceFn(() => loadConversations(true), 500))
onMounted(() => loadConversations(true))

// ===== Isi percakapan =====
const selected = ref<ConversationResponse | null>(null)
const messages = ref<ChatResponse[]>([]) // urut lama → baru
const messagePage = ref(0)
const hasOlderMessages = ref(false)
const loadingMessages = ref(false)
const messageError = ref('')

function openConversation(c: ConversationResponse) {
  selected.value = c
  messages.value = []
  loadMessages(true)
}

async function loadMessages(reset: boolean) {
  if (!selected.value || loadingMessages.value) return
  loadingMessages.value = true
  messageError.value = ''
  const id = selected.value.id
  const page = reset ? 0 : messagePage.value + 1
  try {
    const res = await fetchAdminChatByConversation(id, page, PAGE_SIZE)
    if (selected.value?.id !== id) return // admin sudah pindah percakapan
    const older = [...res.content].reverse() // BE: terbaru dulu
    messages.value = reset ? older : [...older, ...messages.value]
    messagePage.value = page
    hasOlderMessages.value = !res.last
  } catch (err) {
    messageError.value = apiErrorMessage(err, 'Gagal memuat isi percakapan')
  } finally {
    loadingMessages.value = false
  }
}
</script>
