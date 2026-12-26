import { useApi } from './useApi'
import type { WebResponse } from '~/types/WebResponse'
import type { PageResponse } from '~/types/PageResponse'
import type { AdminWithdrawalResponse } from '~/types/balance/AdminWithdrawalResponse'
import type { SellerTransactionSumResponse } from '~/types/balance/SellerTransactionSumResponse'
import type { DepositSumResponse } from '~/types/balance/DepositSumResponse'
import type { WithdrawalSumResponse } from '~/types/balance/WithdrawalSumResponse'
import type { WithdrawalSummaryResponse } from '~/types/balance/WithdrawalSummaryResponse'
import type { WithdrawalProcessResponse } from '~/types/balance/WithdrawalProcessResponse'

export const useAdminWithdrawalApi = () => {
  const api = useApi()

  // Badge sidebar "Penarikan Dana" (pending_withdrawals) langsung turun setelah diproses
  const refreshAlerts = () => useAlertsStore().refresh()

  const fetchSellerTransactionSum = async (
    sellerId: number,
    status?: string
  ): Promise<SellerTransactionSumResponse> => {
    const params: Record<string, any> = {}
    if (status) params.status = status

    const res = await api<WebResponse<SellerTransactionSumResponse>>(
      `/tx/admin/seller/${sellerId}/sum`,
      { params }
    )

    if (res.status !== 'success' || !res.data) {
      throw createError({
        statusCode: 400,
        statusMessage: res.message || 'Gagal memuat total transaksi seller',
      })
    }

    return res.data
  }

  const fetchSellerDepositSum = async (
    userId: number,
    status?: string
  ): Promise<DepositSumResponse> => {
    const params: Record<string, any> = {}
    if (status) params.status = status

    const res = await api<WebResponse<DepositSumResponse>>(
      `/balance/admin/deposit/${userId}/sum`,
      { params }
    )

    if (res.status !== 'success' || !res.data) {
      throw createError({
        statusCode: 400,
        statusMessage: res.message || 'Gagal memuat total deposit seller',
      })
    }

    return res.data
  }

  const fetchSellerWithdrawalSum = async (userId: number, status?: string): Promise<WithdrawalSumResponse> => {
    const params: Record<string, any> = {}
    if (status) params.status = status

    const res = await api<WebResponse<WithdrawalSumResponse>>(`/admin/withdrawal/${userId}/sum`, { params })

    if (res.status !== 'success' || !res.data) {
      throw createError({
        statusCode: 400,
        statusMessage: res.message || 'Gagal memuat total penarikan seller',
      })
    }

    return res.data
  }

  const fetchWithdrawalDetail = async (id: string): Promise<AdminWithdrawalResponse> => {
    const res = await api<WebResponse<AdminWithdrawalResponse>>(`/admin/withdrawal/${id}`)

    if (res.status !== 'success' || !res.data) {
      throw createError({
        statusCode: 400,
        statusMessage: res.message || 'Gagal memuat detail penarikan',
      })
    }

    return res.data
  }

  const fetchAllWithdrawals = async (
    page: number = 0,
    size: number = 20,
    status: string = 'ALL',
    userId?: number
  ): Promise<PageResponse<AdminWithdrawalResponse>> => {
    const params: Record<string, any> = { page, size }
    if (status !== 'ALL') params.status = status
    if (userId) params.user_id = userId // withdrawal satu seller (EP06-08)

    const res = await api<WebResponse<PageResponse<AdminWithdrawalResponse>>>(
      '/admin/withdrawal',
      { params }
    )

    if (res.status !== 'success' || !res.data) {
      throw createError({
        statusCode: 400,
        statusMessage: res.message || 'Gagal memuat data penarikan',
      })
    }

    return res.data
  }

  // Ringkasan seluruh withdrawal untuk kartu statistik (F-23)
  const fetchWithdrawalSummary = async (): Promise<WithdrawalSummaryResponse> => {
    const res = await api<WebResponse<WithdrawalSummaryResponse>>('/admin/withdrawal/summary')
    if (res.status !== 'success' || !res.data) {
      throw createError({ statusCode: 400, statusMessage: res.message || 'Gagal memuat ringkasan penarikan' })
    }
    return res.data
  }

  // "Mulai Transfer" sebelum admin mentransfer: PENDING -> PROCESSING, seller tidak bisa membatalkan lagi.
  // Maks 100 id; yang tidak memenuhi syarat (sudah dibatalkan, toko ditangguhkan) dilaporkan di skipped, bukan error.
  const processWithdrawals = async (ids: string[]): Promise<WithdrawalProcessResponse> => {
    const res = await api<WebResponse<WithdrawalProcessResponse>>('/admin/withdrawal/process', {
      method: 'PATCH',
      body: { ids },
    })
    if (res.status !== 'success' || !res.data) {
      throw createError({ statusCode: 400, statusMessage: res.message || 'Gagal memulai transfer' })
    }
    refreshAlerts()
    return res.data
  }

  // Biaya admin ditetapkan BE saat withdrawal dibuat (WD_FEE saat itu); BE tidak membaca admin_fee dari request.
  // admin_notes = referensi transfer (SOP S4), tersimpan di withdrawal dan audit (F-78)
  const approveWithdrawal = async (id: string, transferRef: string): Promise<void> => {
    const res = await api<WebResponse>(`/admin/withdrawal/${id}/complete`, {
      method: 'PATCH',
      body: { admin_notes: transferRef },
    })

    if (res.status !== 'success') {
      throw createError({
        statusCode: 400,
        statusMessage: res.message || 'Gagal menyetujui penarikan',
      })
    }
    refreshAlerts()
  }

  const rejectWithdrawal = async (id: string, adminNotes: string): Promise<void> => {
    const res = await api<WebResponse>(`/admin/withdrawal/${id}/reject`, {
      method: 'PATCH',
      body: { admin_notes: adminNotes },
    })

    if (res.status !== 'success') {
      throw createError({
        statusCode: 400,
        statusMessage: res.message || 'Gagal menolak penarikan',
      })
    }
    refreshAlerts()
  }

  return { fetchSellerTransactionSum, fetchSellerDepositSum, fetchSellerWithdrawalSum, fetchWithdrawalDetail, fetchAllWithdrawals, fetchWithdrawalSummary, processWithdrawals, approveWithdrawal, rejectWithdrawal }
}
