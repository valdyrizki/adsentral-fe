import type { PenaltyResponse } from '~/types/penalty/PenaltyResponse'

// BE mengisi cancelled_at saat admin membatalkan penalty; tanpa ini pembatalan tampil sebagai "Kedaluwarsa" (observasi UAT S4)
export const penaltyStatusLabel = (p: Pick<PenaltyResponse, 'is_expired' | 'cancelled_at'>): string =>
  p.cancelled_at ? 'Dibatalkan admin' : p.is_expired ? 'Kedaluwarsa' : 'Aktif'
