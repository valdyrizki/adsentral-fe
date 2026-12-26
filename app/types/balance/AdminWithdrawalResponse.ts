import type { UserResponse } from '~/types/UserResponse'
import type { NameCheckStatus } from '~/types/bank-account/NameCheckStatus'

export interface AdminWithdrawalResponse {
  id: string
  user: UserResponse
  amount: number
  admin_fee: number
  amount_received: number
  bank_name: string
  account_number: string
  account_holder_name: string
  // PROCESSING: admin sudah klik Mulai Transfer, seller tidak bisa membatalkan lagi
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'REJECTED' | 'CANCELLED'
  notes: string | null
  admin_notes: string | null
  processed_by: string | null
  processed_at: string | null
  created_at: string
  // Snapshot status cross-check nama KTP vs rekening pada saat withdrawal diajukan. null = data lama sebelum fitur ini ada (treat sebagai NOT_APPLICABLE).
  name_check_status?: NameCheckStatus | null
}
