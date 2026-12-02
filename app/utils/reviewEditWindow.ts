import dayjs from 'dayjs'
import type { ReviewResponse } from '~/types/review/ReviewResponse'

/**
 * Pemilik hanya boleh mengubah penilaiannya sampai `editable_until` (BE: 30 hari sejak ditulis, termasuk ulasan otomatis).
 * BE tetap menolak sesudahnya (403 `REVIEW_WINDOW_CLOSED`); ini hanya agar form tidak ditawarkan. Tanpa field itu
 * (BE lama) form tetap tampil.
 */
export const isReviewEditable = (review: ReviewResponse | null | undefined, now: Date = new Date()): boolean =>
  !!review && (!review.editable_until || !dayjs(now).isAfter(dayjs(review.editable_until)))
