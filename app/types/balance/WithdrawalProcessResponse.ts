import type { AdminWithdrawalResponse } from '~/types/balance/AdminWithdrawalResponse'

/** Hasil "Mulai Transfer" massal (PATCH /admin/withdrawal/process). */
export interface WithdrawalProcessResponse {
  processed: AdminWithdrawalResponse[]
  skipped: {
    id: string
    code: 'NOT_FOUND' | 'NOT_PENDING' | 'MERCHANT_SUSPENDED'
    message: string
  }[]
}
