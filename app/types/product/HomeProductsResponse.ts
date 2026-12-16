import type { ProductResponse } from './ProductResponse'

/** Bagian produk di beranda (PL-04). Bagian kosong tidak ditampilkan. */
export interface HomeProductsResponse {
  best_sellers: ProductResponse[]
  recommended: ProductResponse[]
  newest: ProductResponse[]
}
