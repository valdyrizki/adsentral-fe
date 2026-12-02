
export interface ReviewResponse {
  id: number;
  transaction_id: string;
  product_id: number;
  reviewed_user_id: number;
  reviewed_username: string;
  reviewer_id: number;
  reviewer_username: string;
  user_type: string; // enum dikirim sebagai string
  rating: number;
  comment: string;
  created_at: string; // ISO string dari LocalDateTime
  updated_at: string; // ISO string dari LocalDateTime
  editable_until?: string | null; // pemilik boleh mengubah sampai waktu ini (created_at + 30 hari)
  seller_reply?: ReviewResponse | null; // hanya di daftar ulasan produk: ulasan seller di transaksi yang sama (T-65)
}
