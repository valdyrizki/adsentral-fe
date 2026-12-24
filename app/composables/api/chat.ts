// composables/useChat.ts
import type { ChatResponse } from '~/types/chat/ChatResponse'
import type { ConversationResponse } from '~/types/chat/ConversationResponse'
import type { PageResponse } from '~/types/PageResponse'
import type { WebResponse } from '~/types/WebResponse'
import { useApi } from './useApi'

export const useChatApi = () => {
  const api = useApi()

  const fetchSendChat = async (formData: FormData) => {
    try {
      const res = await api<WebResponse<ChatResponse>>('/chat/send', {
        method: 'POST',
        body: formData,
      })
      if (!res || res.status !== 'success') {
        throw createError({ statusCode: 400, statusMessage: res?.message || 'Send chat failed' })
      }
      return res.data
    } catch (err: any) {
      // gangguan jaringan tidak punya `response`: ambil pesan lewat apiErrorMessage, jangan err.response._data
      return rethrowApiError('Gagal mengirim pesan')(err)
    }
  }

  const fetchBuyerConversation = async (page = 0, size = 10, keyword = ''): Promise<PageResponse<ConversationResponse>> => {
    
    try {
      const res = await api<WebResponse<PageResponse<ConversationResponse>>>('/chat/buyer/conversation', {
        query: { page, size, keyword },
      })
      if (res.status !== 'success' || !res.data) throw new Error(res.message)
      return res.data
    } catch (err: any) {
      console.error('Failed fetch conversation', err)
      throw createError({
        statusCode: err.statusCode || 500,
        statusMessage: err.message || 'Failed to fetch buyer conversation',
      })
    }
  }

  const fetchSellerConversation = async (page = 0, size = 10, keyword = ''): Promise<PageResponse<ConversationResponse>> => {
    try {
      const res = await api<WebResponse<PageResponse<ConversationResponse>>>('/chat/seller/conversation', {
        query: { page, size, keyword },
      })
      if (res.status !== 'success' || !res.data) throw new Error(res.message)
      return res.data
    } catch (err: any) {
      console.error('Failed fetch conversation', err)
      throw createError({
        statusCode: err.statusCode || 500,
        statusMessage: err.message || 'Failed to fetch seller conversation',
      })
    }
  }

  const fetchChatByConversation = async (id: number, page = 0, size = 10, keyword = ''): Promise<PageResponse<ChatResponse>> => {
    try {
      const res = await api<WebResponse<PageResponse<ChatResponse>>>(`/chat/conversation/${id}`, {
        query: { page, size, keyword },
      })
      if (res.status !== 'success' || !res.data) throw new Error(res.message)
      return res.data
    } catch (err: any) {
      console.error('Failed fetch chat by conversation', err)
      throw createError({
        statusCode: err.statusCode || 500,
        statusMessage: err.message || 'Failed to fetch chat by conversation',
      })
    }
  }

  // Pantau Chat (admin, hanya baca): semua percakapan pembeli–penjual; keyword = nama pembeli atau nama toko
  const fetchAdminConversations = async (page = 0, size = 20, keyword = ''): Promise<PageResponse<ConversationResponse>> => {
    const res = await api<WebResponse<PageResponse<ConversationResponse>>>('/admin/chat/conversation', {
      query: { page, size, keyword: keyword.trim() || undefined },
    }).catch(rethrowApiError('Gagal memuat percakapan'))
    if (res.status !== 'success' || !res.data) throw createError({ statusCode: 400, statusMessage: res.message || 'Gagal memuat percakapan' })
    return res.data
  }

  // Membuka halaman pertama tercatat di audit log BE (VIEW_CONVERSATION); halaman lama tidak dicatat ulang
  const fetchAdminChatByConversation = async (id: number, page = 0, size = 20): Promise<PageResponse<ChatResponse>> => {
    const res = await api<WebResponse<PageResponse<ChatResponse>>>(`/admin/chat/conversation/${id}`, {
      query: { page, size },
    }).catch(rethrowApiError('Gagal memuat isi percakapan'))
    if (res.status !== 'success' || !res.data) throw createError({ statusCode: 400, statusMessage: res.message || 'Gagal memuat isi percakapan' })
    return res.data
  }

  return { fetchBuyerConversation, fetchSellerConversation, fetchChatByConversation, fetchSendChat, fetchAdminConversations, fetchAdminChatByConversation }
}
